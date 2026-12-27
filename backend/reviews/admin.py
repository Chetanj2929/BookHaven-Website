from django.contrib import admin
from .models import Review


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ('book', 'user', 'rating', 'status', 'created_at')
    list_filter = ('status', 'rating')
    list_editable = ('status',)
    search_fields = ('book__title', 'user__email', 'text')
    ordering = ('-created_at',)
