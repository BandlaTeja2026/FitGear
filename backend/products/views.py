from rest_framework import generics, permissions
from rest_framework.exceptions import NotAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from .models import Product
from .serializers import ProductSerializer
class ProductListView(generics.ListAPIView):
    serializer_class = ProductSerializer
    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    def get_queryset(self):
        # Put the newest listings first so customers can discover products as
        # sellers add them, while still allowing an explicit sort selection.
        qs = Product.objects.select_related("seller").all().order_by("-created_at", "-id")
        p = self.request.query_params
        if p.get("search"): qs = qs.filter(title__icontains=p["search"]) | qs.filter(brand__icontains=p["search"])
        if p.get("category"): qs = qs.filter(category__iexact=p["category"])
        if p.get("sport"): qs = qs.filter(sport__iexact=p["sport"])
        ordering = p.get("ordering")
        if ordering in ["price", "-price", "title", "-title"]: qs = qs.order_by(ordering)
        return qs.distinct()
class ProductDetailView(generics.RetrieveAPIView):
    queryset = Product.objects.select_related("seller")
    serializer_class = ProductSerializer
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

class ProRangeView(generics.ListAPIView):
    serializer_class = ProductSerializer
    permission_classes = [permissions.IsAuthenticated]
    def get_queryset(self): return Product.objects.select_related("seller").filter(pro_range=True).order_by("title")
