from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand

from products.models import Product
from .seed_demo import EXTRA_NAMES, ITEMS, PHOTO_BY_TITLE


class Command(BaseCommand):
    help = "Create the sample FitGear catalogue without development demo accounts."

    def add_arguments(self, parser):
        parser.add_argument(
            "--if-empty",
            action="store_true",
            help="Leave the catalogue untouched when products already exist.",
        )

    def handle(self, *args, **options):
        if options["if_empty"] and Product.objects.exists():
            self.stdout.write("Catalogue already contains products; leaving it unchanged.")
            return

        User = get_user_model()
        seller, created = User.objects.get_or_create(
            username="fitgear-catalog",
            defaults={"email": "catalogue@fitgear.local", "user_type": "seller"},
        )
        if created:
            seller.set_unusable_password()
            seller.save(update_fields=["password"])
        elif seller.user_type != "seller":
            seller.user_type = "seller"
            seller.save(update_fields=["user_type"])

        rows = list(ITEMS)
        rows.extend(
            (title, "IRONCORE", "Strength", "Strength Training", weight, price, False,
             f"Purpose-built {title.lower()} for strength training and gym sessions.")
            for title, weight, price in EXTRA_NAMES
        )

        for title, brand, category, sport, weight, price, pro_range, description in rows:
            Product.objects.update_or_create(
                title=title,
                defaults={
                    "brand": brand,
                    "category": category,
                    "sport": sport,
                    "weight": weight,
                    "price": price,
                    "image": PHOTO_BY_TITLE[title],
                    "pro_range": pro_range,
                    "description": description,
                    "stock": 12,
                    "rating": 4.8,
                    "seller": seller,
                },
            )

        self.stdout.write(self.style.SUCCESS(f"FitGear catalogue ready: {len(rows)} products."))
