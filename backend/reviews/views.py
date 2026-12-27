from django.db import IntegrityError
from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny

from .models import Review
from .serializers import ReviewSerializer, ReviewCreateSerializer


class ReviewListView(APIView):
    """GET /api/reviews/?book=<id> — List approved reviews for a book."""
    authentication_classes = []
    permission_classes = [AllowAny]

    def get(self, request):
        raw_book_id = request.query_params.get('book')
        if not raw_book_id:
            return Response(
                {'success': False, 'error': {'code': 'VALIDATION_ERROR', 'message': 'book query parameter is required.', 'details': None}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            book_id = int(raw_book_id)
        except (TypeError, ValueError):
            return Response(
                {'success': False, 'error': {'code': 'VALIDATION_ERROR', 'message': 'book query parameter must be an integer.', 'details': None}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if book_id <= 0:
            return Response(
                {'success': False, 'error': {'code': 'VALIDATION_ERROR', 'message': 'book query parameter must be a positive integer.', 'details': None}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if book_id > 2147483647:
            return Response([])
        reviews = Review.objects.filter(book_id=book_id, status='approved').select_related('user')
        return Response(ReviewSerializer(reviews, many=True).data)


class ReviewCreateView(APIView):
    """POST /api/reviews/ — Submit a review (auth required, starts pending)."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = ReviewCreateSerializer(data=request.data, context={'request': request})
        if serializer.is_valid():
            try:
                review = serializer.save(user=request.user)
            except IntegrityError:
                return Response(
                    {'success': False, 'error': {'code': 'VALIDATION_ERROR', 'message': 'You have already reviewed this book.', 'details': None}},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            return Response(ReviewSerializer(review).data, status=status.HTTP_201_CREATED)
        return Response(
            {'success': False, 'error': {'code': 'VALIDATION_ERROR', 'message': 'Invalid review submission.', 'details': serializer.errors}},
            status=status.HTTP_400_BAD_REQUEST,
        )


class ReviewDeleteView(APIView):
    """DELETE /api/reviews/<id>/ — Delete own review (or any review if staff)."""
    permission_classes = [IsAuthenticated]

    def delete(self, request, review_id):
        qs = Review.objects.all() if request.user.is_staff else Review.objects.filter(user=request.user)
        review = qs.filter(id=review_id).first()
        if not review:
            return Response(
                {'success': False, 'error': {'code': 'NOT_FOUND', 'message': 'Review not found.', 'details': None}},
                status=status.HTTP_404_NOT_FOUND,
            )
        review.delete()
        return Response({'message': 'Review deleted.'})
