"""
BookHaven — Clerk JWT Authentication Backend
=============================================
Verifies JWTs issued by Clerk using Clerk's JWKS public keys and falls
through gracefully so simplejwt tokens continue to work uninterrupted.
"""

import json
import time
import threading
import logging
import urllib.request

from django.conf import settings
from rest_framework import status
from rest_framework.authentication import BaseAuthentication
from rest_framework.exceptions import APIException, AuthenticationFailed

logger = logging.getLogger(__name__)

_jwks_lock = threading.Lock()
_jwks_cache: dict = {'keys': None, 'fetched_at': 0.0}
JWKS_CACHE_TTL = 3600  # seconds


class ClerkJWKSUnavailableError(APIException):
    status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    default_detail = 'Clerk authentication keys are temporarily unavailable. Please try again shortly.'
    default_code = 'clerk_jwks_unavailable'


def _get_clerk_jwks() -> list:
    """Thread-safely fetch (or return cached) Clerk JWKS public keys."""
    now = time.time()
    with _jwks_lock:
        if _jwks_cache['keys'] and (now - _jwks_cache['fetched_at']) < JWKS_CACHE_TTL:
            return _jwks_cache['keys']

        frontend_api = getattr(settings, 'CLERK_FRONTEND_API_URL', '').rstrip('/')
        if not frontend_api:
            logger.warning('[ClerkAuth] CLERK_FRONTEND_API_URL not configured in settings.')
            return _jwks_cache['keys'] or []

        jwks_url = f'{frontend_api}/.well-known/jwks.json'
        try:
            with urllib.request.urlopen(jwks_url, timeout=5) as resp:
                data = json.loads(resp.read().decode('utf-8'))
                keys = data.get('keys', [])
                _jwks_cache['keys'] = keys
                _jwks_cache['fetched_at'] = now
                logger.debug('[ClerkAuth] JWKS refreshed — %d key(s) loaded.', len(keys))
                return keys
        except Exception as exc:
            logger.warning('[ClerkAuth] Failed to fetch JWKS from %s: %s', jwks_url, exc)
            return _jwks_cache['keys'] or []


class ClerkJWTAuthentication(BaseAuthentication):
    """DRF authentication backend for Clerk-issued RS256 JWTs."""

    def authenticate_header(self, request):
        return 'Bearer realm="api"'

    def authenticate(self, request):
        auth_header = request.META.get('HTTP_AUTHORIZATION', '')
        if not auth_header.startswith('Bearer '):
            return None

        token = auth_header.split(' ', 1)[1].strip()
        if not token:
            return None

        try:
            import jwt as pyjwt
            unverified_payload = pyjwt.decode(
                token,
                options={"verify_signature": False},
                algorithms=["RS256"],
            )
        except Exception:
            return None

        if 'azp' not in unverified_payload and 'sid' not in unverified_payload:
            return None

        import jwt as pyjwt

        keys = _get_clerk_jwks()
        if not keys:
            raise ClerkJWKSUnavailableError()

        expected_issuer = getattr(settings, 'CLERK_FRONTEND_API_URL', '').rstrip('/')
        allowed_azp = {
            o.rstrip('/') for o in getattr(settings, 'CORS_ALLOWED_ORIGINS', []) if o
        }
        decode_kwargs = {
            'algorithms': ['RS256'],
            'options': {'verify_exp': True, 'verify_aud': False},
        }
        if expected_issuer:
            decode_kwargs['issuer'] = expected_issuer

        last_error = None
        for key_data in keys:
            try:
                public_key = pyjwt.algorithms.RSAAlgorithm.from_jwk(json.dumps(key_data))
                payload = pyjwt.decode(token, public_key, **decode_kwargs)
                azp = (payload.get('azp') or '').rstrip('/')
                if azp and allowed_azp and azp not in allowed_azp:
                    raise AuthenticationFailed('Clerk token authorized party (azp) is not allowed.')
                user = self._resolve_user(payload)
                return (user, None)
            except pyjwt.ExpiredSignatureError:
                raise AuthenticationFailed('Clerk session token has expired. Please sign in again.')
            except AuthenticationFailed:
                raise
            except pyjwt.InvalidTokenError as exc:
                last_error = exc
                continue

        raise AuthenticationFailed(f'Clerk token verification failed: {last_error}')

    def _resolve_user(self, payload: dict):
        from users.models import User

        clerk_user_id = (payload.get('sub') or '').strip()
        if not clerk_user_id:
            raise AuthenticationFailed('Clerk token missing subject (sub) claim.')

        email = self._extract_email(payload)
        name = self._extract_name(payload)

        user = User.objects.filter(clerk_user_id=clerk_user_id).first()

        if not user and email:
            if payload.get('email_verified') is False:
                raise AuthenticationFailed('Please verify your email address with Clerk before signing in.')
            matched = User.objects.filter(email__iexact=email).first()
            if matched:
                if matched.clerk_user_id and matched.clerk_user_id != clerk_user_id:
                    raise AuthenticationFailed('This email is already linked to a different Clerk account.')
                if not matched.clerk_user_id:
                    matched.clerk_user_id = clerk_user_id
                    matched.save(update_fields=['clerk_user_id'])
                user = matched

        if not user:
            user = self._create_user(clerk_user_id, email, name)

        if not user.is_active:
            raise AuthenticationFailed('This account has been disabled.')

        return user

    def _create_user(self, clerk_user_id: str, email: str, name: str):
        from users.models import User

        normalized_email = (email or '').strip().lower()
        base_username = (normalized_email.split('@')[0] if normalized_email else clerk_user_id[:20]).lower() or 'reader'
        username = base_username
        counter = 1
        while User.objects.filter(username=username).exists():
            username = f'{base_username}{counter}'
            counter += 1

        user = User(
            clerk_user_id=clerk_user_id,
            email=normalized_email or f'{clerk_user_id}@clerk-placeholder.dev',
            username=username,
            name=name or username,
        )
        user.set_unusable_password()
        user.save()
        logger.info('[ClerkAuth] Created new user %s (Clerk ID: %s)', user.email, clerk_user_id)
        return user

    @staticmethod
    def _extract_email(payload: dict) -> str:
        raw = payload.get('email') or payload.get('primary_email_address') or ''
        return raw.strip().lower() if isinstance(raw, str) else ''

    @staticmethod
    def _extract_name(payload: dict) -> str:
        first = (payload.get('first_name') or '').strip()
        last = (payload.get('last_name') or '').strip()
        full = (first + ' ' + last).strip()
        return full or (payload.get('name') or '').strip()
