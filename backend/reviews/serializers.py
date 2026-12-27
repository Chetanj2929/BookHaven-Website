from rest_framework import serializers
from .models import Review


class ReviewSerializer(serializers.ModelSerializer):
    user_name = serializers.SerializerMethodField()
    user_avatar = serializers.SerializerMethodField()

    class Meta:
        model = Review
        fields = ('id', 'book', 'user_name', 'user_avatar', 'rating', 'text', 'status', 'created_at')
        read_only_fields = ('id', 'user_name', 'user_avatar', 'status', 'created_at')

    def get_user_name(self, obj):
        return obj.user.get_display_name() if obj.user else 'Anonymous'

    def get_user_avatar(self, obj):
        name = (obj.user.get_display_name() if obj.user else '') or 'A'
        return name.strip()[:1].upper() or 'A'


class ReviewCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Review
        fields = ('book', 'rating', 'text')

    def validate_book(self, value):
        if not value or not value.is_active:
            raise serializers.ValidationError('This book is not available for review.')
        return value

    def validate_text(self, value):
        cleaned = (value or '').strip()
        if len(cleaned) > 500:
            raise serializers.ValidationError('Review text cannot exceed 500 characters.')
        return cleaned

    def validate(self, data):
        request = self.context.get('request')
        if request and Review.objects.filter(book=data['book'], user=request.user).exists():
            raise serializers.ValidationError('You have already reviewed this book.')
        return data
