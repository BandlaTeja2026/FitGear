from django.urls import path
from .views import SellerProducts, SellerProductDetail, SellerOrders, SellerOrderUpdate, Dashboard
urlpatterns = [path("products/", SellerProducts.as_view()), path("products/<int:pk>/", SellerProductDetail.as_view()), path("orders/", SellerOrders.as_view()), path("orders/<int:pk>/", SellerOrderUpdate.as_view()), path("dashboard/", Dashboard.as_view())]
