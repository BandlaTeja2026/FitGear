from django.contrib.auth.models import AbstractUser
from django.db import models
class User(AbstractUser):
    user_type = models.CharField(max_length=12, choices=[("customer", "Customer"), ("seller", "Seller")], default="customer")
