from django.urls import path
from .views import ProductListView, ProductDetailView, ProRangeView
urlpatterns = [path("pro/", ProRangeView.as_view()), path("", ProductListView.as_view()), path("<int:pk>/", ProductDetailView.as_view())]
