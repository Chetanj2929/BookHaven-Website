from rest_framework import viewsets, filters
from .models import Book
from .serializers import BookSerializer, annotate_book_reviews
from bookhaven.permissions import IsStoreAdmin


class AdminBookViewSet(viewsets.ModelViewSet):
    """
    Admin CRUD ViewSet for Book catalog management.
    Requires IsStoreAdmin (is_staff=True).
    """
    serializer_class = BookSerializer
    permission_classes = [IsStoreAdmin]
    filter_backends = [filters.SearchFilter]
    search_fields = ['title', 'author', 'category']
    http_method_names = ['get', 'post', 'patch', 'delete', 'head', 'options']

    def get_queryset(self):
        qs = annotate_book_reviews(Book.objects.all()).order_by('-id')
        stock = (self.request.query_params.get('stock') or '').strip().lower()
        if stock == 'out':
            qs = qs.filter(stock=0)
        elif stock == 'low':
            qs = qs.filter(stock__gt=0, stock__lte=5)
        elif stock == 'in':
            qs = qs.filter(stock__gt=5)
        active = (self.request.query_params.get('active') or '').strip().lower()
        if active in ('true', '1', 'yes'):
            qs = qs.filter(is_active=True)
        elif active in ('false', '0', 'no'):
            qs = qs.filter(is_active=False)
        return qs
