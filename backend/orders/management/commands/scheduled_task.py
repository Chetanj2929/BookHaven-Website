"""
BookHaven — Lightweight Idempotent Scheduled Maintenance Task
============================================================
Designed to run periodically (e.g. every 5 minutes via Render Cron or external scheduler).

Usage:
    python manage.py scheduled_task
    python manage.py scheduled_task --stale-order-hours 24
"""

import logging
from datetime import timedelta
from django.core.management.base import BaseCommand
from django.utils import timezone
from django.db import transaction
from django.db.models import F

from orders.models import Order, Cart
from books.models import Book, Offer

logger = logging.getLogger(__name__)


class Command(BaseCommand):
    help = 'Executes periodic maintenance (cancels stale orders and restocks, deactivates expired offers, cleans abandoned carts).'

    def add_arguments(self, parser):
        parser.add_argument(
            '--stale-order-hours',
            type=int,
            default=24,
            help='Hours after which an unpaid pending order is considered stale and cancelled (default: 24).',
        )
        parser.add_argument(
            '--cart-retention-days',
            type=int,
            default=30,
            help='Days after which inactive empty carts are purged (default: 30).',
        )

    def handle(self, *args, **options):
        now = timezone.now()
        self.stdout.write(f"[{now.isoformat()}] Starting BookHaven scheduled maintenance task...")

        stale_order_hours = options['stale_order_hours']
        cart_retention_days = options['cart_retention_days']

        summary = {
            'orders_cancelled': 0,
            'offers_deactivated': 0,
            'empty_carts_purged': 0,
            'errors': 0,
        }

        # ── 1. Cancel Stale Pending Orders & Restock Physical Inventory ─────
        try:
            with transaction.atomic():
                cutoff = now - timedelta(hours=stale_order_hours)
                stale_orders = list(
                    Order.objects.select_for_update()
                    .filter(status='pending', created_at__lt=cutoff)
                    .prefetch_related('items')
                )
                for order in stale_orders:
                    for item in order.items.all():
                        if item.format == 'physical' and item.book_id:
                            Book.objects.filter(id=item.book_id).update(stock=F('stock') + item.quantity)
                    order.status = 'cancelled'
                    order.save(update_fields=['status'])
                count = len(stale_orders)
                summary['orders_cancelled'] = count
                if count > 0:
                    self.stdout.write(self.style.SUCCESS(f"  Cancelled {count} stale pending order(s) and restocked physical copies."))
        except Exception as exc:
            summary['errors'] += 1
            logger.exception("Error while cancelling stale orders: %s", exc)
            self.stdout.write(self.style.ERROR(f"  Failed to cancel stale orders: {exc}"))

        # ── 2. Deactivate Expired Promotional Offers ────────────────────────
        try:
            with transaction.atomic():
                expired_offers = Offer.objects.filter(
                    is_active=True,
                    hours_remaining__isnull=False,
                    hours_remaining__lte=0
                )
                deactivated = expired_offers.update(is_active=False)
                summary['offers_deactivated'] = deactivated
                if deactivated > 0:
                    self.stdout.write(self.style.SUCCESS(f"  Deactivated {deactivated} expired promotional offer(s)."))
        except Exception as exc:
            summary['errors'] += 1
            logger.exception("Error while deactivating expired offers: %s", exc)
            self.stdout.write(self.style.ERROR(f"  Failed to deactivate expired offers: {exc}"))

        # ── 3. Purge Inactive Empty Carts ───────────────────────────────────
        try:
            with transaction.atomic():
                cart_cutoff = now - timedelta(days=cart_retention_days)
                empty_old_carts = Cart.objects.filter(
                    items__isnull=True,
                    updated_at__lt=cart_cutoff
                )
                deleted_carts, _ = empty_old_carts.delete()
                summary['empty_carts_purged'] = deleted_carts
                if deleted_carts > 0:
                    self.stdout.write(self.style.SUCCESS(f"  Purged {deleted_carts} abandoned empty cart(s)."))
        except Exception as exc:
            summary['errors'] += 1
            logger.exception("Error while purging abandoned carts: %s", exc)
            self.stdout.write(self.style.ERROR(f"  Failed to purge carts: {exc}"))

        self.stdout.write(self.style.SUCCESS(
            f"Scheduled task finished cleanly: "
            f"Orders cancelled={summary['orders_cancelled']}, "
            f"Offers deactivated={summary['offers_deactivated']}, "
            f"Carts purged={summary['empty_carts_purged']}, "
            f"Errors={summary['errors']}."
        ))
