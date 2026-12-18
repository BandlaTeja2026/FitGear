from datetime import timedelta
from django.db.models import Sum, F, DecimalField, ExpressionWrapper
from django.utils import timezone
from rest_framework import generics, permissions
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView
from products.models import Product
from products.serializers import ProductSerializer
from orders.models import OrderItem
from orders.serializers import OrderItemSerializer
class IsSeller(permissions.IsAuthenticated):
    def has_permission(self, request, view):
        return super().has_permission(request, view) and request.user.user_type == "seller"
class OwnProduct(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        return obj.seller_id == request.user.id
class SellerProducts(generics.ListCreateAPIView):
    serializer_class = ProductSerializer
    permission_classes = [IsSeller]
    # Seller Studio needs the complete owned catalogue; the public product
    # catalogue remains paginated for browsing.
    pagination_class = None
    def get_queryset(self): return Product.objects.filter(seller=self.request.user)
    def perform_create(self, serializer): serializer.save(seller=self.request.user)
class SellerProductDetail(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ProductSerializer
    permission_classes = [IsSeller, OwnProduct]
    def get_queryset(self): return Product.objects.all()
class SellerOrders(generics.ListAPIView):
    serializer_class = OrderItemSerializer
    permission_classes = [IsSeller]
    pagination_class = None
    def get_queryset(self): return OrderItem.objects.filter(seller=self.request.user).select_related("order").order_by("-order__created_at")
class SellerOrderUpdate(generics.UpdateAPIView):
    serializer_class = OrderItemSerializer
    permission_classes = [IsSeller]
    http_method_names = ["patch", "head", "options"]
    def get_queryset(self): return OrderItem.objects.filter(seller=self.request.user)
    def patch(self, request, *args, **kwargs):
        item = self.get_object()
        status_value = request.data.get("status")
        if status_value not in ["Processing", "Accepted", "Shipped", "Delivered", "Cancelled"]:
            return Response({"status": "Choose a valid order status."}, status=400)
        if status_value == "Accepted":
            # One seller accepts all of their line items within this customer order.
            OrderItem.objects.filter(order=item.order, seller=request.user, status="Processing").update(status="Accepted")
            item.refresh_from_db()
        else:
            item.status = status_value; item.save(update_fields=["status"])
        rows = list(item.order.items.values_list("status", flat=True))
        if rows and all(value == "Delivered" for value in rows):
            item.order.status = "Delivered"
            item.order.save(update_fields=["status"])
        elif any(value == "Shipped" for value in rows):
            item.order.status = "Shipped"
            item.order.save(update_fields=["status"])
        elif rows and all(value in ["Accepted", "Delivered", "Cancelled"] for value in rows):
            item.order.status = "Cancelled" if all(value == "Cancelled" for value in rows) else "Accepted"
            item.order.save(update_fields=["status"])
        elif any(value == "Processing" for value in rows):
            item.order.status = "Processing"
            item.order.save(update_fields=["status"])
        return Response(self.get_serializer(item).data)
class Dashboard(APIView):
    permission_classes = [IsSeller]
    def get(self, request):
        products = Product.objects.filter(seller=request.user)
        items = OrderItem.objects.filter(seller=request.user)
        revenue = items.exclude(status="Cancelled").aggregate(total=Sum(ExpressionWrapper(F("price") * F("quantity"), output_field=DecimalField())))['total'] or 0
        today = timezone.localdate()
        start = today - timedelta(days=6)
        daily = items.exclude(status="Cancelled").filter(order__created_at__date__gte=start).values("order__created_at__date").annotate(total=Sum(ExpressionWrapper(F("price") * F("quantity"), output_field=DecimalField())))
        values = {row["order__created_at__date"].isoformat(): row["total"] for row in daily}
        sales = [{"date": (start + timedelta(days=i)).isoformat(), "label": (start + timedelta(days=i)).strftime("%a"), "revenue": values.get((start + timedelta(days=i)).isoformat(), 0)} for i in range(7)]
        return Response({"product_count": products.count(), "units_sold": items.exclude(status="Cancelled").aggregate(total=Sum("quantity"))["total"] or 0, "revenue": revenue, "orders": items.values("order_id").distinct().count(), "weekly_sales": sales})
