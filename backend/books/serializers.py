from decimal import Decimal
from django.db.models import Avg, Count, Q
from rest_framework import serializers
from .models import Book, TrendingBook, Offer


def annotate_book_reviews(qs):
    """Attach approved review aggregates to eliminate per-row N+1 queries."""
    return qs.annotate(
        _review_count=Count('user_reviews', filter=Q(user_reviews__status='approved')),
        _review_avg=Avg('user_reviews__rating', filter=Q(user_reviews__status='approved')),
    )


class BookSerializer(serializers.ModelSerializer):
    ebook_price = serializers.ReadOnlyField()
    user_rating = serializers.SerializerMethodField()
    total_reviews = serializers.SerializerMethodField()
    # Explicit CharField: image_url stores relative asset paths ("assets/book-N.jpg")
    # as well as full URLs. Letting DRF auto-derive from URLField would reject them.
    image_url = serializers.CharField(max_length=500, allow_blank=True, required=False)
    price = serializers.IntegerField(min_value=0, max_value=1000000)
    stock = serializers.IntegerField(min_value=0, max_value=1000000, required=False)

    class Meta:
        model = Book
        fields = (
            'id', 'title', 'author', 'price', 'ebook_price',
            'category', 'image_url', 'rating', 'reviews_count',
            'is_ebook', 'badge', 'description', 'isbn',
            'stock', 'is_active',
            'user_rating', 'total_reviews',
        )

    def validate_image_url(self, value):
        v = (value or '').strip()
        if not v:
            return ''
        lower = v.lower()
        if lower.startswith(('javascript:', 'data:', 'vbscript:')):
            raise serializers.ValidationError('Unsafe URL scheme is not allowed.')
        return v

    def validate_rating(self, value):
        if value is not None and (value < Decimal('0') or value > Decimal('5')):
            raise serializers.ValidationError('Rating must be between 0 and 5.')
        return value

    def get_user_rating(self, obj):
        """Aggregate rating including approved user-submitted reviews."""
        if hasattr(obj, '_review_count'):
            if obj._review_count and obj._review_avg is not None:
                return round((float(obj.rating) + float(obj._review_avg)) / 2, 1)
            return float(obj.rating)
        try:
            agg = obj.user_reviews.filter(status='approved').aggregate(
                cnt=Count('id'), avg=Avg('rating')
            )
            if agg['cnt'] and agg['avg'] is not None:
                return round((float(obj.rating) + float(agg['avg'])) / 2, 1)
        except Exception:
            pass
        return float(obj.rating)

    def get_total_reviews(self, obj):
        if hasattr(obj, '_review_count'):
            return obj.reviews_count + int(obj._review_count or 0)
        try:
            return obj.reviews_count + obj.user_reviews.filter(status='approved').count()
        except Exception:
            return obj.reviews_count


class TrendingBookSerializer(serializers.ModelSerializer):
    book = BookSerializer(read_only=True)

    class Meta:
        model = TrendingBook
        fields = ('rank', 'book', 'weekly_change', 'is_hot')


class OfferSerializer(serializers.ModelSerializer):
    class Meta:
        model = Offer
        fields = (
            'id', 'gradient_class', 'discount', 'title',
            'description', 'code', 'expiry_label', 'hours_remaining',
        )
