from decimal import Decimal, ROUND_HALF_UP
from django.db import transaction
from django.db.models import F
from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from books.models import Book
from .models import Cart, CartItem, Order, OrderItem, Wishlist, WishlistItem
from .serializers import (
    CartSerializer, CartItemSerializer,
    OrderSerializer, CheckoutSerializer,
    WishlistSerializer,
)

FREE_SHIPPING_THRESHOLD = 999
SHIPPING_FEE = 80
MAX_EBOOK_QTY = 99


def _round_percent(amount, percent):
    """Round percentage discount half-up so totals match JavaScript Math.round()."""
    return int(
        (Decimal(int(amount)) * Decimal(int(percent)) / Decimal('100')).quantize(
            Decimal('1'), rounding=ROUND_HALF_UP
        )
    )


def _err(code, message, http_status=status.HTTP_400_BAD_REQUEST, details=None):
    return Response(
        {
            'success': False,
            'error': {
                'code': code,
                'message': message,
                'details': details,
            }
        },
        status=http_status,
    )


def _resolve_order(order_id, user):
    """Resolve an Order by integer PK or case-insensitive tracking_id."""
    qs = Order.objects.prefetch_related('items__book')
    if not user.is_staff:
        qs = qs.filter(user=user)
    raw = str(order_id).strip()
    if raw.isdigit():
        num = int(raw)
        if num <= 0 or num > 2147483647:
            return None
        return qs.filter(id=num).first()
    return qs.filter(tracking_id__iexact=raw).first()


def _evaluate_coupon(coupon_code, items, user):
    """
    Validate and compute coupon discount matching the storefront rules.
    Returns (normalized_code, discount_amount, error_message).
    """
    code = (coupon_code or '').strip().upper()
    if not code or code == 'AUTO APPLIED':
        return '', 0, None

    subtotal = sum(i.unit_price * i.quantity for i in items)

    if code == 'CLASSIC30':
        eligible = sum(i.unit_price * i.quantity for i in items if i.book.category == 'Classics')
        if eligible <= 0:
            return code, 0, 'CLASSIC30 applies only to Classics books.'
        return code, _round_percent(eligible, 30), None

    if code == 'SELFHELP150':
        sh_qty = sum(i.quantity for i in items if i.book.category == 'Self-Help')
        if sh_qty < 2:
            return code, 0, 'SELFHELP150 requires at least 2 Self-Help books in your cart.'
        return code, min(150, subtotal), None

    if code == 'EBOOK25':
        eligible = sum(i.unit_price * i.quantity for i in items if i.format == 'ebook')
        if eligible <= 0:
            return code, 0, 'EBOOK25 applies only to eBooks in your cart.'
        return code, _round_percent(eligible, 25), None

    if code == 'NEWREADER40':
        has_prior = Order.objects.filter(user=user).exclude(status__in=('cancelled', 'refunded')).exists()
        if has_prior:
            return code, 0, 'NEWREADER40 is valid only for first-time buyers.'
        highest = max((i.unit_price for i in items), default=0)
        if highest <= 0:
            return code, 0, 'Cart is empty.'
        return code, _round_percent(highest, 40), None

    if code == 'WEEKEND200':
        if subtotal < 800:
            return code, 0, 'WEEKEND200 requires a cart subtotal of at least ₹800.'
        return code, min(200, subtotal), None

    return code, 0, f'Invalid coupon code "{code}".'


# ─────────────────────────────────────────────
#  Cart
# ─────────────────────────────────────────────

class CartView(APIView):
    """GET /api/orders/cart/ — Return user's cart."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        cart, _ = Cart.objects.get_or_create(user=request.user)
        return Response(CartSerializer(cart).data)


class CartAddView(APIView):
    """POST /api/orders/cart/add/ — Add or increment an active book in cart."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        cart, _ = Cart.objects.get_or_create(user=request.user)
        serializer = CartItemSerializer(data=request.data)
        if not serializer.is_valid():
            return _err('VALIDATION_ERROR', 'Invalid cart item.', status.HTTP_400_BAD_REQUEST, serializer.errors)

        with transaction.atomic():
            book = Book.objects.select_for_update().filter(id=serializer.validated_data['book_id'], is_active=True).first()
            if not book:
                return _err('NOT_FOUND', 'Book not found.', status.HTTP_404_NOT_FOUND)

            fmt = serializer.validated_data.get('format', 'physical')
            qty = serializer.validated_data.get('quantity', 1)

            existing = CartItem.objects.select_for_update().filter(cart=cart, book=book, format=fmt).first()
            new_qty = (existing.quantity + qty) if existing else qty

            if fmt == 'ebook':
                if not book.is_ebook:
                    return _err('VALIDATION_ERROR', 'This book is not available as an eBook.')
                if new_qty > MAX_EBOOK_QTY:
                    return _err('VALIDATION_ERROR', f'Maximum {MAX_EBOOK_QTY} copies of an eBook per order.')
            else:
                if book.stock <= 0:
                    return _err('OUT_OF_STOCK', f'"{book.title}" is currently out of stock.')
                if new_qty > book.stock:
                    return _err(
                        'INSUFFICIENT_STOCK',
                        f'Only {book.stock} cop{"y" if book.stock == 1 else "ies"} of "{book.title}" available in stock.'
                    )

            if existing:
                existing.quantity = new_qty
                existing.save(update_fields=['quantity'])
            else:
                CartItem.objects.create(cart=cart, book=book, format=fmt, quantity=qty)

        cart = Cart.objects.prefetch_related('items__book').get(id=cart.id)
        return Response(CartSerializer(cart).data, status=status.HTTP_200_OK)


class CartUpdateView(APIView):
    """PUT /api/orders/cart/update/<id>/ — Update quantity of cart item."""
    permission_classes = [IsAuthenticated]

    def put(self, request, item_id):
        try:
            cart = request.user.cart
            item = cart.items.select_related('book').get(id=item_id)
        except (Cart.DoesNotExist, CartItem.DoesNotExist):
            return _err('NOT_FOUND', 'Cart item not found.', status.HTTP_404_NOT_FOUND)

        if not isinstance(request.data, dict):
            return _err('VALIDATION_ERROR', 'Request body must be a JSON object.')
        raw_qty = request.data.get('quantity', 1)
        if isinstance(raw_qty, (bool, float)):
            return _err('VALIDATION_ERROR', 'Quantity must be a valid integer.')
        try:
            qty = int(raw_qty)
        except (TypeError, ValueError):
            return _err('VALIDATION_ERROR', 'Quantity must be a valid integer.')

        if qty <= 0:
            item.delete()
        else:
            book = item.book
            if not book.is_active:
                return _err('BOOK_UNAVAILABLE', f'"{book.title}" is no longer available.')
            if item.format == 'ebook':
                if not book.is_ebook:
                    return _err('BOOK_UNAVAILABLE', f'"{book.title}" is no longer available as an eBook.')
                if qty > MAX_EBOOK_QTY:
                    return _err('VALIDATION_ERROR', f'Maximum {MAX_EBOOK_QTY} copies of an eBook per order.')
            else:
                if book.stock <= 0:
                    return _err('OUT_OF_STOCK', f'"{book.title}" is currently out of stock.')
                if qty > book.stock:
                    return _err(
                        'INSUFFICIENT_STOCK',
                        f'Only {book.stock} cop{"y" if book.stock == 1 else "ies"} of "{book.title}" available in stock.'
                    )
            item.quantity = qty
            item.save(update_fields=['quantity'])

        cart = Cart.objects.prefetch_related('items__book').get(id=cart.id)
        return Response(CartSerializer(cart).data)


class CartRemoveView(APIView):
    """DELETE /api/orders/cart/remove/<id>/ — Remove item from cart."""
    permission_classes = [IsAuthenticated]

    def delete(self, request, item_id):
        try:
            cart = request.user.cart
            item = cart.items.get(id=item_id)
            item.delete()
        except (Cart.DoesNotExist, CartItem.DoesNotExist):
            return _err('NOT_FOUND', 'Cart item not found.', status.HTTP_404_NOT_FOUND)
        cart = Cart.objects.prefetch_related('items__book').get(id=cart.id)
        return Response(CartSerializer(cart).data)


class CartClearView(APIView):
    """DELETE /api/orders/cart/clear/ — Clear entire cart."""
    permission_classes = [IsAuthenticated]

    def delete(self, request):
        try:
            request.user.cart.items.all().delete()
        except Cart.DoesNotExist:
            pass
        return Response({'message': 'Cart cleared.'})


# ─────────────────────────────────────────────
#  Orders / Checkout
# ─────────────────────────────────────────────

class CheckoutView(APIView):
    """POST /api/orders/checkout/ — Atomically validate stock/coupons and create order."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        try:
            cart = request.user.cart
        except Cart.DoesNotExist:
            return _err('EMPTY_CART', 'Cart is empty.')

        serializer = CheckoutSerializer(data=request.data)
        if not serializer.is_valid():
            return _err('VALIDATION_ERROR', 'Invalid checkout data.', status.HTTP_400_BAD_REQUEST, serializer.errors)

        with transaction.atomic():
            items = list(cart.items.select_related('book').all())
            if not items:
                return _err('EMPTY_CART', 'Cart is empty.')

            # Lock all referenced books in deterministic ID order to avoid deadlocks
            book_ids = sorted({i.book_id for i in items})
            locked_books = {b.id: b for b in Book.objects.select_for_update().filter(id__in=book_ids)}

            # Verify availability & stock before applying coupons or creating order
            for item in items:
                book = locked_books.get(item.book_id)
                if not book or not book.is_active:
                    return _err('BOOK_UNAVAILABLE', f'"{item.book.title}" is no longer available.')
                if item.format == 'ebook':
                    if not book.is_ebook:
                        return _err('BOOK_UNAVAILABLE', f'"{book.title}" is no longer available as an eBook.')
                else:
                    if book.stock < item.quantity:
                        return _err(
                            'INSUFFICIENT_STOCK',
                            f'Only {book.stock} cop{"y" if book.stock == 1 else "ies"} of "{book.title}" left in stock.'
                        )
                item.book = book

            coupon_code, discount, coupon_error = _evaluate_coupon(
                serializer.validated_data.get('coupon_code', ''), items, request.user
            )
            if coupon_error:
                return _err('VALIDATION_ERROR', coupon_error, status.HTTP_400_BAD_REQUEST, {'coupon_code': [coupon_error]})

            raw_subtotal = sum(i.unit_price * i.quantity for i in items)
            discounted_subtotal = max(raw_subtotal - discount, 0)
            shipping_cost = 0 if discounted_subtotal >= FREE_SHIPPING_THRESHOLD else SHIPPING_FEE
            final_total = discounted_subtotal + shipping_cost

            # Decrement stock for physical copies only
            for item in items:
                if item.format == 'physical':
                    Book.objects.filter(id=item.book_id).update(stock=F('stock') - item.quantity)

            order = Order.objects.create(
                user=request.user,
                total=final_total,
                delivery_address=serializer.validated_data.get('delivery_address', ''),
                coupon_code=coupon_code,
                discount_amount=discount,
                payment_method=serializer.validated_data.get('payment_method', 'UPI'),
            )

            for item in items:
                OrderItem.objects.create(
                    order=order,
                    book=item.book,
                    title=item.book.title,
                    author=item.book.author,
                    quantity=item.quantity,
                    format=item.format,
                    unit_price=item.unit_price,
                )

            cart.items.all().delete()

        order = Order.objects.prefetch_related('items__book').get(id=order.id)
        return Response({
            'message': 'Order placed successfully!',
            'order': OrderSerializer(order).data,
        }, status=status.HTTP_201_CREATED)


class OrderListView(APIView):
    """GET /api/orders/ — List user's order history."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        orders = Order.objects.filter(user=request.user).prefetch_related('items__book')
        return Response(OrderSerializer(orders, many=True).data)


class OrderDetailView(APIView):
    """GET /api/orders/<order_id>/ — Single order detail by ID or tracking_id."""
    permission_classes = [IsAuthenticated]

    def get(self, request, order_id):
        order = _resolve_order(order_id, request.user)
        if not order:
            return _err('NOT_FOUND', 'Order not found.', status.HTTP_404_NOT_FOUND)
        return Response(OrderSerializer(order).data)


class OrderCancelView(APIView):
    """POST /api/orders/<order_id>/cancel/ — Cancel a pending/confirmed order and restock physical items."""
    permission_classes = [IsAuthenticated]

    def post(self, request, order_id):
        with transaction.atomic():
            order = _resolve_order(order_id, request.user)
            if not order:
                return _err('NOT_FOUND', 'Order not found.', status.HTTP_404_NOT_FOUND)

            order = Order.objects.select_for_update().prefetch_related('items').filter(pk=order.pk).first()
            if not order:
                return _err('NOT_FOUND', 'Order not found.', status.HTTP_404_NOT_FOUND)
            if order.status not in ('pending', 'confirmed'):
                return _err(
                    'VALIDATION_ERROR',
                    f'Cannot cancel an order with status "{order.status}".'
                )

            for item in order.items.all():
                if item.format == 'physical' and item.book_id:
                    Book.objects.filter(id=item.book_id).update(stock=F('stock') + item.quantity)

            order.status = 'cancelled'
            order.save(update_fields=['status'])

        order = Order.objects.prefetch_related('items__book').get(pk=order.pk)
        return Response({'message': 'Order cancelled.', 'order': OrderSerializer(order).data})


# ─────────────────────────────────────────────
#  Wishlist
# ─────────────────────────────────────────────

class WishlistView(APIView):
    """GET /api/orders/wishlist/ — Return user's wishlist."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        wishlist, _ = Wishlist.objects.prefetch_related('items__book').get_or_create(user=request.user)
        return Response(WishlistSerializer(wishlist).data)


class WishlistToggleView(APIView):
    """POST /api/orders/wishlist/toggle/ — Add/Remove a book from wishlist."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        if not isinstance(request.data, dict):
            return _err('VALIDATION_ERROR', 'Request body must be a JSON object.')
        raw_book_id = request.data.get('book_id')
        if isinstance(raw_book_id, (bool, float)) or raw_book_id is None or str(raw_book_id).strip() == '':
            return _err('VALIDATION_ERROR', 'book_id must be a valid integer.')
        try:
            book_id = int(raw_book_id)
        except (TypeError, ValueError):
            return _err('VALIDATION_ERROR', 'book_id must be a valid integer.')

        if book_id <= 0:
            return _err('VALIDATION_ERROR', 'book_id must be a positive integer.')
        if book_id > 2147483647:
            return _err('NOT_FOUND', 'Book not found.', status.HTTP_404_NOT_FOUND)

        wishlist, _ = Wishlist.objects.get_or_create(user=request.user)
        existing_item = WishlistItem.objects.filter(wishlist=wishlist, book_id=book_id).first()
        if existing_item:
            # Allow removing a previously wishlisted book even if an admin later hid it.
            existing_item.delete()
            action = 'removed'
        else:
            book = Book.objects.filter(id=book_id, is_active=True).first()
            if not book:
                return _err('NOT_FOUND', 'Book not found.', status.HTTP_404_NOT_FOUND)
            WishlistItem.objects.get_or_create(wishlist=wishlist, book=book)
            action = 'added'

        wishlist = Wishlist.objects.prefetch_related('items__book').get(id=wishlist.id)
        return Response({
            'message': f'Book {action} {"to" if action == "added" else "from"} wishlist.',
            'action': action,
            'wishlist': WishlistSerializer(wishlist).data
        }, status=status.HTTP_200_OK)
