from django.db.models import Avg, Count, Q
from rest_framework.views import APIView
from rest_framework.generics import ListAPIView, RetrieveAPIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny

from .models import Book, TrendingBook, Offer
from .serializers import BookSerializer, TrendingBookSerializer, OfferSerializer, annotate_book_reviews

# ─── SINGLE SOURCE OF TRUTH ───────────────────────────────────────────────
# These views query the active Django database directly with no response cache
# so storefront reads always reflect real-time admin updates (stock, price, title).
# ─────────────────────────────────────────────────────────────────────────


class BookListView(ListAPIView):
    """GET /api/books/ — List all active books with optional filters."""
    serializer_class = BookSerializer
    authentication_classes = []
    permission_classes = [AllowAny]

    def get_queryset(self):
        qs = annotate_book_reviews(Book.objects.filter(is_active=True)).order_by('id')
        category = self.request.query_params.get('category')
        is_ebook = self.request.query_params.get('ebook')
        search = (self.request.query_params.get('search') or '').strip()

        if category and category != 'all':
            if category == 'eBook':
                qs = qs.filter(is_ebook=True)
            else:
                qs = qs.filter(category__iexact=category)
        if is_ebook is not None:
            flag = is_ebook.strip().lower()
            if flag in ('true', '1', 'yes'):
                qs = qs.filter(is_ebook=True)
            elif flag in ('false', '0', 'no'):
                qs = qs.filter(is_ebook=False)
        if search:
            qs = qs.filter(
                Q(title__icontains=search)
                | Q(author__icontains=search)
                | Q(category__icontains=search)
                | Q(description__icontains=search)
            )
        return qs


class BookDetailView(RetrieveAPIView):
    """GET /api/books/<id>/ — Single active book detail."""
    serializer_class = BookSerializer
    authentication_classes = []
    permission_classes = [AllowAny]

    def get_queryset(self):
        return annotate_book_reviews(Book.objects.filter(is_active=True))


class TrendingBooksView(APIView):
    """GET /api/books/trending/ — Top active trending books."""
    authentication_classes = []
    permission_classes = [AllowAny]

    def get(self, request):
        trending = (
            TrendingBook.objects
            .select_related('book')
            .filter(book__is_active=True)
            .annotate(
                _review_count=Count('book__user_reviews', filter=Q(book__user_reviews__status='approved')),
                _review_avg=Avg('book__user_reviews__rating', filter=Q(book__user_reviews__status='approved')),
            )
            .order_by('rank')
        )
        # Attach review annotations directly onto each nested Book instance
        items = list(trending)
        for entry in items:
            entry.book._review_count = entry._review_count
            entry.book._review_avg = entry._review_avg
        serializer = TrendingBookSerializer(items, many=True)
        return Response(serializer.data)


class EbookListView(ListAPIView):
    """GET /api/books/ebooks/ — Active eBook-only listing."""
    serializer_class = BookSerializer
    authentication_classes = []
    permission_classes = [AllowAny]

    def get_queryset(self):
        return annotate_book_reviews(Book.objects.filter(is_active=True, is_ebook=True)).order_by('id')


class OfferListView(ListAPIView):
    """GET /api/books/offers/ — All active promotional offers."""
    queryset = Offer.objects.filter(is_active=True).order_by('id')
    serializer_class = OfferSerializer
    authentication_classes = []
    permission_classes = [AllowAny]
