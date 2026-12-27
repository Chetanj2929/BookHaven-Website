from django.db import transaction
from django.db.models import F

from books.models import Book
from .models import Order

RESTOCKED_STATUSES = {'cancelled', 'refunded'}


class InsufficientStockError(Exception):
    """Raised when reopening a cancelled/refunded order lacks physical stock."""


def transition_order_status(order_pk, next_status):
    """
    Atomically transition an Order's status while keeping physical inventory
    in sync (restocking once on active -> cancelled/refunded, and verifying +
    re-decrementing on cancelled/refunded -> active).

    Returns (order, prev_status) or (None, None) if the order does not exist.
    """
    normalized_next = (next_status or '').strip().lower()
    with transaction.atomic():
        order = Order.objects.select_for_update().prefetch_related('items').filter(pk=order_pk).first()
        if not order:
            return None, None

        prev_status = (order.status or '').lower()
        prev_restocked = prev_status in RESTOCKED_STATUSES
        next_restocked = normalized_next in RESTOCKED_STATUSES

        if not prev_restocked and next_restocked:
            for item in order.items.all():
                if item.format == 'physical' and item.book_id:
                    Book.objects.filter(id=item.book_id).update(stock=F('stock') + item.quantity)
        elif prev_restocked and not next_restocked:
            phys_items = [i for i in order.items.all() if i.format == 'physical' and i.book_id]
            book_ids = sorted({i.book_id for i in phys_items})
            locked = {b.id: b for b in Book.objects.select_for_update().filter(id__in=book_ids)}
            for item in phys_items:
                book = locked.get(item.book_id)
                if not book or book.stock < item.quantity:
                    avail = book.stock if book else 0
                    raise InsufficientStockError(
                        f'Insufficient stock to reopen order: "{item.title}" has {avail} available, needs {item.quantity}.'
                    )
            for item in phys_items:
                Book.objects.filter(id=item.book_id).update(stock=F('stock') - item.quantity)

        if order.status != normalized_next:
            order.status = normalized_next
            order.save(update_fields=['status'])

    return order, prev_status
