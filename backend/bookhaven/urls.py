"""BookHaven URL Configuration"""

import os
from django.contrib import admin
from django.urls import path, include, re_path
from django.conf import settings
from django.conf.urls.static import static
from django.views.static import serve
from .health import health_check, root_index

frontend_dir = os.path.join(settings.BASE_DIR.parent, 'frontend')

urlpatterns = [
    # Root & Health checks
    path('', root_index, name='root-index'),
    path('api/health/', health_check, name='api-health'),
    path('health/', health_check, name='health'),

    # Admin
    path('admin/', admin.site.urls),

    # API Endpoints
    path('api/auth/', include('users.urls')),
    path('api/books/', include('books.urls')),
    path('api/orders/', include('orders.urls')),
    path('api/reviews/', include('reviews.urls')),
    path('api/admin/', include('bookhaven.admin_urls')),

    # Storefront Admin Console HTML entry points
    path('admin.html', serve, {'document_root': frontend_dir, 'path': 'admin.html'}),
    path('admin-login.html', serve, {'document_root': frontend_dir, 'path': 'admin-login.html'}),
    path('bookhaven-admin.html', serve, {'document_root': frontend_dir, 'path': 'bookhaven-admin.html'}),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
    urlpatterns += [
        re_path(r'^(?P<path>.*\.(html|js|css|mp4|jpg|jpeg|webp|png|svg|ico))$', serve, {'document_root': frontend_dir}),
    ]
