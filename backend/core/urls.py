from django.urls import path

from . import views

urlpatterns = [
    # auth
    path("auth/register/", views.register),
    path("auth/login/", views.login),
    path("auth/logout/", views.logout),
    path("auth/me/", views.me),

    # users
    path("users/<int:pk>/", views.user_detail),
    path("users/<int:pk>/rate/", views.rate_user),

    # spaces
    path("spaces/", views.space_list),
    path("spaces/<int:pk>/", views.space_detail),
    path("spaces/<int:pk>/lease/", views.request_lease),
    path("spaces/<int:pk>/rate/", views.rate_space),

    # leases
    path("leases/", views.my_leases),
    path("leases/<int:pk>/", views.update_lease),

    # social
    path("friends/", views.friends),
    path("recommendations/", views.recommendations),
]
