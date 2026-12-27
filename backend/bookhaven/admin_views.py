from django.db.models import Q, Sum
from rest_framework import generics, serializers, status
from rest_framework.views import APIView
from rest_framework.response import Response
from books.models import Book
from orders.models import Order
from orders.services import RESTOCKED_STATUSES, InsufficientStockError, transition_order_status
from reviews.models import Review
from users.models import User
from .permissions import IsStoreAdmin

VALID_ORDER_STATUSES = {'Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled', 'Refunded'}


# ─── Dashboard Stats ──────────────────────────────────────────────────────────

class AdminStatsView(APIView):
    """GET /api/admin/stats/ — Aggregate store KPIs and recent orders."""
    permission_classes = [IsStoreAdmin]

    def get(self, request):
        books_qs = Book.objects.all()
        orders_qs = Order.objects.select_related('user').prefetch_related('items')
        reviews_qs = Review.objects.all()
        users_qs = User.objects.all()

        revenue = (
            orders_qs.exclude(status__in=RESTOCKED_STATUSES)
            .aggregate(total=Sum('total'))['total'] or 0
        )
        recent = AdminOrderSerializer(orders_qs.order_by('-created_at')[:5], many=True).data

        return Response({
            'books_total': books_qs.count(),
            'books_active': books_qs.filter(is_active=True).count(),
            'books_hidden': books_qs.filter(is_active=False).count(),
            'low_stock': books_qs.filter(stock__gt=0, stock__lte=5).count(),
            'out_of_stock': books_qs.filter(stock=0).count(),
            'orders_total': orders_qs.count(),
            'orders_pending': orders_qs.filter(status='pending').count(),
            'orders_confirmed': orders_qs.filter(status='confirmed').count(),
            'orders_processing': orders_qs.filter(status='processing').count(),
            'orders_shipped': orders_qs.filter(status='shipped').count(),
            'orders_delivered': orders_qs.filter(status='delivered').count(),
            'orders_cancelled': orders_qs.filter(status='cancelled').count(),
            'orders_refunded': orders_qs.filter(status='refunded').count(),
            'revenue': int(revenue),
            'reviews_total': reviews_qs.count(),
            'reviews_pending': reviews_qs.filter(status='pending').count(),
            'reviews_approved': reviews_qs.filter(status='approved').count(),
            'users_total': users_qs.count(),
            'users_active': users_qs.filter(is_active=True).count(),
            'users_banned': users_qs.filter(is_active=False).count(),
            'recent_orders': recent,
        })


# ─── Orders Admin ─────────────────────────────────────────────────────────────

class AdminOrderSerializer(serializers.ModelSerializer):
    customer = serializers.SerializerMethodField()
    date = serializers.DateTimeField(source='created_at', read_only=True)
    items = serializers.SerializerMethodField()
    status = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = ('id', 'tracking_id', 'customer', 'date', 'items', 'total', 'status', 'payment_method')

    def get_customer(self, obj):
        if obj.user:
            return obj.user.get_display_name()
        return 'Deleted User'

    def get_items(self, obj):
        return sum(i.quantity for i in obj.items.all())

    def get_status(self, obj):
        s = obj.status or 'pending'
        return s.capitalize()


class AdminOrderListView(generics.ListAPIView):
    serializer_class = AdminOrderSerializer
    permission_classes = [IsStoreAdmin]

    def get_queryset(self):
        qs = Order.objects.select_related('user').prefetch_related('items').order_by('-created_at')
        status_param = (self.request.query_params.get('status') or '').strip().lower()
        if status_param and status_param != 'all':
            qs = qs.filter(status=status_param)
        search = (self.request.query_params.get('search') or '').strip()
        if search:
            cond = (
                Q(tracking_id__icontains=search)
                | Q(user__name__icontains=search)
                | Q(user__email__icontains=search)
            )
            if search.isdigit() and int(search) <= 2147483647:
                cond |= Q(id=int(search))
            qs = qs.filter(cond)
        return qs


class AdminOrderStatusView(APIView):
    permission_classes = [IsStoreAdmin]

    def patch(self, request, pk):
        if not isinstance(request.data, dict):
            return Response(
                {'success': False, 'error': {'code': 'VALIDATION_ERROR', 'message': 'Request body must be a JSON object.', 'details': None}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        raw_val = request.data.get('status')
        if not isinstance(raw_val, str):
            return Response(
                {'success': False, 'error': {'code': 'VALIDATION_ERROR', 'message': 'Invalid status.', 'details': None}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        raw_status = raw_val.strip()
        next_cap = raw_status.capitalize()
        if not raw_status or next_cap not in VALID_ORDER_STATUSES:
            return Response(
                {'success': False, 'error': {'code': 'VALIDATION_ERROR', 'message': 'Invalid status.', 'details': None}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        next_status = next_cap.lower()
        try:
            order, _ = transition_order_status(pk, next_status)
        except InsufficientStockError as exc:
            return Response(
                {
                    'success': False,
                    'error': {
                        'code': 'INSUFFICIENT_STOCK',
                        'message': str(exc),
                        'details': None,
                    },
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not order:
            return Response(
                {'success': False, 'error': {'code': 'NOT_FOUND', 'message': 'Order not found.', 'details': None}},
                status=status.HTTP_404_NOT_FOUND,
            )

        return Response({'id': order.id, 'status': next_cap})


# ─── Reviews Admin ────────────────────────────────────────────────────────────

class AdminReviewSerializer(serializers.ModelSerializer):
    book = serializers.SerializerMethodField()
    reviewer = serializers.SerializerMethodField()

    class Meta:
        model = Review
        fields = ('id', 'book', 'reviewer', 'rating', 'text', 'status', 'created_at')

    def get_book(self, obj):
        return obj.book.title if obj.book else 'Unknown Title'

    def get_reviewer(self, obj):
        return obj.user.get_display_name() if obj.user else 'Anonymous'


class AdminReviewListView(generics.ListAPIView):
    serializer_class = AdminReviewSerializer
    permission_classes = [IsStoreAdmin]

    def get_queryset(self):
        qs = Review.objects.select_related('book', 'user').order_by('-created_at')
        status_param = (self.request.query_params.get('status') or '').strip().lower()
        if status_param and status_param != 'all':
            qs = qs.filter(status=status_param)
        search = (self.request.query_params.get('search') or '').strip()
        if search:
            qs = qs.filter(
                Q(book__title__icontains=search)
                | Q(user__name__icontains=search)
                | Q(user__email__icontains=search)
                | Q(text__icontains=search)
            )
        return qs


class AdminReviewApproveView(APIView):
    permission_classes = [IsStoreAdmin]

    def patch(self, request, pk):
        review = Review.objects.filter(pk=pk).first()
        if not review:
            return Response(
                {'success': False, 'error': {'code': 'NOT_FOUND', 'message': 'Review not found.', 'details': None}},
                status=status.HTTP_404_NOT_FOUND,
            )
        review.status = 'approved'
        review.save(update_fields=['status'])
        return Response({'id': review.id, 'status': 'approved'})


# ─── Accounts Admin ───────────────────────────────────────────────────────────

class AdminUserSerializer(serializers.ModelSerializer):
    joined = serializers.DateTimeField(source='date_joined', read_only=True)
    role = serializers.SerializerMethodField()
    status = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ('id', 'name', 'email', 'joined', 'role', 'status', 'is_superuser')

    def get_role(self, obj):
        if obj.is_superuser:
            return 'Superuser'
        return 'Admin' if obj.is_staff else 'Customer'

    def get_status(self, obj):
        return 'banned' if not obj.is_active else 'active'


class AdminUserListView(generics.ListAPIView):
    serializer_class = AdminUserSerializer
    permission_classes = [IsStoreAdmin]

    def get_queryset(self):
        qs = User.objects.all().order_by('-date_joined')
        status_param = (self.request.query_params.get('status') or '').strip().lower()
        if status_param == 'active':
            qs = qs.filter(is_active=True)
        elif status_param == 'banned':
            qs = qs.filter(is_active=False)
        search = (self.request.query_params.get('search') or '').strip()
        if search:
            qs = qs.filter(Q(name__icontains=search) | Q(email__icontains=search))
        return qs


class AdminUserDetailView(APIView):
    permission_classes = [IsStoreAdmin]

    def patch(self, request, pk):
        if not isinstance(request.data, dict):
            return Response(
                {'success': False, 'error': {'code': 'VALIDATION_ERROR', 'message': 'Request body must be a JSON object.', 'details': None}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        user = User.objects.filter(pk=pk).first()
        if not user:
            return Response(
                {'success': False, 'error': {'code': 'NOT_FOUND', 'message': 'User not found.', 'details': None}},
                status=status.HTTP_404_NOT_FOUND,
            )
        if 'is_active' in request.data:
            raw_active = request.data['is_active']
            if not isinstance(raw_active, bool):
                return Response(
                    {'success': False, 'error': {'code': 'VALIDATION_ERROR', 'message': 'is_active must be a boolean.', 'details': None}},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if not raw_active and user.id == request.user.id:
                return Response(
                    {'success': False, 'error': {'code': 'VALIDATION_ERROR', 'message': 'You cannot ban your own account.', 'details': None}},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if not raw_active and user.is_superuser:
                return Response(
                    {'success': False, 'error': {'code': 'VALIDATION_ERROR', 'message': 'Superuser accounts cannot be banned here.', 'details': None}},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            user.is_active = raw_active
            user.save(update_fields=['is_active'])
        return Response(AdminUserSerializer(user).data)
