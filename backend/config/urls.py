from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path


def api_root(request):
    return JsonResponse({
        "service": "FitGear API",
        "status": "ok",
        "products": "/api/products/",
    })


urlpatterns = [
    path("", api_root),
    path("admin/", admin.site.urls),
    path("api/users/", include("users.urls")),
    path("api/products/", include("products.urls")),
    path("api/cart/", include("cart.urls")),
    path("api/orders/", include("orders.urls")),
    path("api/seller/", include("seller.urls")),
]
