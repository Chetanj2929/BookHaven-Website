from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.views import TokenRefreshView

from .serializers import (
    UserRegistrationSerializer,
    UserLoginSerializer,
    UserProfileSerializer,
    UserUpdateSerializer,
)
from .clerk_auth import ClerkJWTAuthentication, ClerkJWKSUnavailableError


def get_tokens_for_user(user):
    """Generate JWT access + refresh tokens for a user."""
    refresh = RefreshToken.for_user(user)
    return {
        'refresh': str(refresh),
        'access': str(refresh.access_token),
    }


class RegisterView(APIView):
    """POST /api/auth/register/ — Create new user account."""
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = UserRegistrationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        tokens = get_tokens_for_user(user)
        profile = UserProfileSerializer(user).data
        return Response({
            'message': f'Welcome to BookHaven, {user.get_display_name()}!',
            'user': profile,
            **tokens,
        }, status=status.HTTP_201_CREATED)


class LoginView(APIView):
    """POST /api/auth/login/ — Authenticate and return JWT tokens (stateless API)."""
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = UserLoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data['user']
        tokens = get_tokens_for_user(user)
        profile = UserProfileSerializer(user).data
        return Response({
            'message': f'Welcome back, {user.get_display_name()}!',
            'user': profile,
            **tokens,
        })


class LogoutView(APIView):
    """POST /api/auth/logout/ — Blacklist refresh token.

    Uses AllowAny so expired access tokens do not block logout.
    """
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        refresh_token = request.data.get('refresh') if isinstance(request.data, dict) else None
        if isinstance(refresh_token, str) and refresh_token.strip():
            try:
                token = RefreshToken(refresh_token.strip())
                token.blacklist()
            except TokenError:
                return Response({'message': 'Logged out.'})
        return Response({'message': 'Logged out successfully!'})


class ProfileView(APIView):
    """GET/PUT /api/auth/me/ — Get or update current user profile."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserProfileSerializer(request.user).data)

    def put(self, request):
        serializer = UserUpdateSerializer(request.user, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(UserProfileSerializer(request.user).data)
        return Response(
            {'success': False, 'error': {'code': 'VALIDATION_ERROR', 'message': 'Invalid profile data.', 'details': serializer.errors}},
            status=status.HTTP_400_BAD_REQUEST,
        )


class SafeTokenRefreshView(TokenRefreshView):
    """POST /api/auth/token/refresh/ — Return clean 401 instead of 500 if user was deleted."""
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request, *args, **kwargs):
        UserModel = get_user_model()
        try:
            return super().post(request, *args, **kwargs)
        except UserModel.DoesNotExist:
            return Response(
                {
                    'success': False,
                    'error': {
                        'code': 'AUTHENTICATION_REQUIRED',
                        'message': 'Token is invalid or user no longer exists.',
                        'details': None,
                    },
                },
                status=status.HTTP_401_UNAUTHORIZED,
            )


class ClerkSyncView(APIView):
    """
    POST /api/auth/clerk-sync/
    Accepts a Clerk session JWT, verifies it via Clerk JWKS, and returns
    the matching Django profile plus a simplejwt access/refresh pair.
    """
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        raw_token = request.data.get('clerk_token', '') if isinstance(request.data, dict) else ''
        clerk_token = raw_token.strip() if isinstance(raw_token, str) else ''
        if not clerk_token:
            return Response(
                {'success': False, 'error': {'code': 'VALIDATION_ERROR', 'message': 'clerk_token is required.', 'details': None}},
                status=status.HTTP_400_BAD_REQUEST,
            )

        class _FakeRequest:
            def __init__(self, token):
                self.META = {'HTTP_AUTHORIZATION': f'Bearer {token}'}

        authenticator = ClerkJWTAuthentication()
        try:
            result = authenticator.authenticate(_FakeRequest(clerk_token))
        except ClerkJWKSUnavailableError as exc:
            return Response(
                {'success': False, 'error': {'code': 'SERVICE_UNAVAILABLE', 'message': str(exc.detail), 'details': None}},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        except Exception as exc:
            return Response(
                {'success': False, 'error': {'code': 'AUTHENTICATION_REQUIRED', 'message': str(exc), 'details': None}},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        if result is None:
            return Response(
                {'success': False, 'error': {'code': 'AUTHENTICATION_REQUIRED', 'message': 'Invalid or non-Clerk token.', 'details': None}},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        user, _ = result
        tokens = get_tokens_for_user(user)
        profile = UserProfileSerializer(user).data
        return Response({
            'message': f'Welcome, {user.get_display_name()}!',
            'user': profile,
            **tokens,
        })
