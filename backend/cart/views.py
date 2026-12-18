from rest_framework import generics, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from .models import CartItem
from .serializers import CartItemSerializer
from products.models import Product
from users.permissions import IsCustomer
class CartView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsCustomer]
    def get(self, request): return Response(CartItemSerializer(CartItem.objects.filter(user=request.user).select_related("product"), many=True).data)
class CartAddView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsCustomer]
    def post(self, request):
        try: product = Product.objects.get(pk=request.data.get("product_id"), stock__gt=0)
        except Product.DoesNotExist: return Response({"detail": "Product unavailable."}, status=404)
        item, created = CartItem.objects.get_or_create(user=request.user, product=product)
        if not created: item.quantity += 1
        item.save()
        return Response(CartItemSerializer(item).data, status=201)
class CartItemView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = CartItemSerializer
    permission_classes = [permissions.IsAuthenticated, IsCustomer]
    def get_queryset(self): return CartItem.objects.filter(user=self.request.user)
    def patch(self, request, *args, **kwargs):
        item = self.get_object()
        try: quantity = int(request.data.get("quantity", item.quantity))
        except (TypeError, ValueError): return Response({"detail": "Quantity must be a number."}, status=400)
        if quantity < 1: item.delete(); return Response(status=204)
        item.quantity = min(quantity, item.product.stock); item.save()
        return Response(self.get_serializer(item).data)
