from decimal import Decimal
from django.db import transaction
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from cart.models import CartItem
from .models import Order, OrderItem
from .serializers import OrderSerializer
from users.permissions import IsCustomer
class OrderList(generics.ListAPIView):
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated, IsCustomer]
    pagination_class = None
    def get_queryset(self): return Order.objects.filter(user=self.request.user).prefetch_related("items").order_by("-created_at")
class CheckoutView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsCustomer]
    @transaction.atomic
    def post(self, request):
        items = list(CartItem.objects.filter(user=request.user).select_related("product", "product__seller"))
        if not items: return Response({"detail": "Your cart is empty."}, status=400)
        address = request.data.get("address", "").strip()
        if not address: return Response({"address": "Delivery address is required."}, status=400)
        for item in items:
            if item.quantity > item.product.stock:
                return Response({"detail": f"Not enough stock for {item.product.title}."}, status=400)
        total = sum((i.product.price * i.quantity for i in items), Decimal("0"))
        order = Order.objects.create(user=request.user, total=total, address=address, payment_method=request.data.get("payment_method", "Cash on delivery"), delivery_window=request.data.get("delivery_window", "Standard delivery"))
        for item in items:
            OrderItem.objects.create(order=order, product=item.product, seller=item.product.seller, title=item.product.title, price=item.product.price, quantity=item.quantity)
            item.product.stock -= item.quantity; item.product.save(update_fields=["stock"])
        CartItem.objects.filter(user=request.user).delete()
        return Response(OrderSerializer(order).data, status=201)
class OrderDetail(generics.RetrieveAPIView):
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated, IsCustomer]
    def get_queryset(self): return Order.objects.filter(user=self.request.user).prefetch_related("items")
class CancelOrder(APIView):
    permission_classes = [permissions.IsAuthenticated, IsCustomer]
    def post(self, request, pk):
        try: order = Order.objects.get(pk=pk, user=request.user)
        except Order.DoesNotExist: return Response(status=404)
        if order.status != "Processing": return Response({"detail": "This order can no longer be cancelled."}, status=400)
        order.status = "Cancelled"; order.save(update_fields=["status"])
        for item in order.items.all():
            item.status = "Cancelled"; item.save(update_fields=["status"])
            if item.product_id:
                item.product.stock += item.quantity; item.product.save(update_fields=["stock"])
        return Response(OrderSerializer(order).data)
