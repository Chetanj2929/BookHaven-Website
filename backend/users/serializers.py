from rest_framework import serializers
from django.contrib.auth import authenticate
from .models import User


class UserRegistrationSerializer(serializers.ModelSerializer):
    name = serializers.CharField(min_length=2, max_length=150, trim_whitespace=True)
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, min_length=8)
    confirm_password = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ('id', 'name', 'email', 'password', 'confirm_password')

    def validate_name(self, value):
        cleaned = (value or '').strip()
        if len(cleaned) < 2:
            raise serializers.ValidationError('Please enter your name (at least 2 characters).')
        return cleaned

    def validate_email(self, value):
        normalized = (value or '').strip().lower()
        if User.objects.filter(email__iexact=normalized).exists():
            raise serializers.ValidationError('An account with this email already exists.')
        return normalized

    def validate(self, data):
        if data['password'] != data['confirm_password']:
            raise serializers.ValidationError({'confirm_password': 'Passwords do not match.'})
        return data

    def create(self, validated_data):
        validated_data.pop('confirm_password')
        name = validated_data['name'].strip()
        email = validated_data['email'].strip().lower()
        base = email.split('@')[0] or 'reader'
        username = base
        counter = 1
        while User.objects.filter(username=username).exists():
            username = f"{base}{counter}"
            counter += 1
        return User.objects.create_user(
            username=username,
            email=email,
            password=validated_data['password'],
            name=name,
        )


class UserLoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

    def validate(self, data):
        email = (data['email'] or '').strip().lower()
        password = data['password']

        existing = User.objects.filter(email__iexact=email).first()
        if existing and not existing.has_usable_password():
            raise serializers.ValidationError(
                'This account uses Clerk sign-in. Please continue with Clerk instead of a password.'
            )

        lookup_email = existing.email if existing else email
        user = authenticate(username=lookup_email, password=password)
        if not user:
            raise serializers.ValidationError('Invalid email or password.')
        if not user.is_active:
            raise serializers.ValidationError('Account is disabled.')
        data['user'] = user
        return data


class UserProfileSerializer(serializers.ModelSerializer):
    display_name = serializers.SerializerMethodField()
    reviews_count = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = (
            'id', 'name', 'email', 'phone', 'address', 'avatar',
            'display_name', 'reviews_count', 'date_joined', 'created_at', 'is_staff', 'is_superuser',
        )
        read_only_fields = ('id', 'email', 'reviews_count', 'date_joined', 'created_at', 'is_staff', 'is_superuser')

    def get_display_name(self, obj):
        return obj.get_display_name()

    def get_reviews_count(self, obj):
        return obj.reviews.count()


class UserUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ('name', 'phone', 'address', 'avatar')

    def validate_name(self, value):
        cleaned = (value or '').strip()
        if len(cleaned) < 2:
            raise serializers.ValidationError('Please enter your name (at least 2 characters).')
        return cleaned

    def validate_address(self, value):
        cleaned = (value or '').strip()
        if len(cleaned) > 1000:
            raise serializers.ValidationError('Shipping address cannot exceed 1000 characters.')
        return cleaned
