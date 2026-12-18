from django.conf import settings
from django.db import models
class Product(models.Model):
    title = models.CharField(max_length=180)
    brand = models.CharField(max_length=100, blank=True)
    sport = models.CharField(max_length=80, default="Training")
    category = models.CharField(max_length=80, default="Strength")
    weight = models.CharField(max_length=40, blank=True)
    description = models.TextField(blank=True)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    image = models.CharField(max_length=500, blank=True)
    rating = models.DecimalField(max_digits=2, decimal_places=1, default=4.5)
    stock = models.PositiveIntegerField(default=10)
    pro_range = models.BooleanField(default=False)
    seller = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="products")
    created_at = models.DateTimeField(auto_now_add=True)
    def __str__(self): return self.title
