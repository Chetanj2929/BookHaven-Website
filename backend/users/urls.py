from django.urls import path
from . import views

urlpatterns = [
    path('register/', views.RegisterView.as_view(), name='auth-register'),
    path('login/', views.LoginView.as_view(), name='auth-login'),
    path('logout/', views.LogoutView.as_view(), name='auth-logout'),
    path('me/', views.ProfileView.as_view(), name='auth-profile'),
    path('clerk-sync/', views.ClerkSyncView.as_view(), name='auth-clerk-sync'),
    path('token/refresh/', views.SafeTokenRefreshView.as_view(), name='token-refresh'),
]
