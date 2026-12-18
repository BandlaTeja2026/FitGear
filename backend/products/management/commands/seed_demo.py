from django.core.management.base import BaseCommand
from users.models import User
from products.models import Product
from orders.models import OrderItem

ITEMS = [
    ("Velocity Training Shoe", "NOVA ATHLETICS", "Footwear", "Running", "320 g", 6499, True, "A light, responsive trainer built to turn everyday miles into your best ones."),
    ("Studio Grip Mat", "GROUNDWORK", "Accessories", "Yoga", "1.8 kg", 2499, False, "A stable, grippy base with just enough cushion for your daily practice."),
    ("Hex Dumbbell Pair", "IRONCORE", "Strength", "Gym", "10 kg", 4999, True, "Rubber-coated steel and a knurled handle for confident home training."),
    ("Olympic Barbell", "IRONCORE", "Strength", "Gym", "20 kg", 12999, True, "A balanced 20 kg bar built for heavy compound lifts and consistent training."),
    ("Competition Kettlebell", "FORGE ATHLETICS", "Strength", "Gym", "12 kg", 3499, False, "A durable cast iron kettlebell with a smooth handle for swings, carries, and presses."),
    ("Pro Lifting Gloves", "GRIP / CO.", "Accessories", "Strength Training", "0.48 kg", 1199, False, "Padded palms and a secure wrist fit help keep your grip steady through every set."),
    ("Adjustable Bench", "IRONCORE", "Strength", "Gym", "18 kg", 8999, True, "A stable, multi-angle bench for presses, rows, and focused home workouts."),
    ("Resistance Band Set", "FORM / FUNCTION", "Accessories", "Gym", "5 bands", 999, False, "Five resistance levels for warmups, accessory work, and travel-friendly training."),
    ("Training Tank", "NOVA ATHLETICS", "Apparel", "Gym", "160 g", 1299, False, "A lightweight, sweat-wicking tank with room to move through every workout."),
    ("Rubber Weight Plate Set", "IRONCORE", "Strength", "Gym", "20 kg set", 5999, False, "Durable rubber-coated plates for progressive barbell strength training."),
    ("Speed Jump Rope", "PACE PROJECT", "Accessories", "Gym", "Adjustable", 799, False, "An adjustable, smooth-spinning rope for warmups and conditioning intervals."),
    ("Core Ab Roller", "FORGE ATHLETICS", "Strength", "Gym", "1.2 kg", 1299, False, "A stable dual-wheel roller for controlled core training at home or in the gym."),
    ("High Density Foam Roller", "GROUNDWORK", "Accessories", "Gym", "45 cm", 1599, False, "A firm recovery roller for warmups, mobility work, and post-session recovery."),
]

EXTRA_NAMES = [
    ("Squat Rack", "2.4 m", 28999), ("Adjustable Dumbbell Set", "24 kg set", 11999), ("EZ Curl Bar", "7 kg", 4999),
    ("Olympic Collar Locks", "0.5 kg pair", 899), ("Olympic Bumper Plates", "20 kg pair", 8999), ("Cast Iron Weight Plates", "10 kg pair", 3499),
    ("Barbell Clip Collars", "0.3 kg pair", 699), ("Leather Lifting Belt", "0.7 kg", 2299), ("Wrist Wraps", "0.2 kg pair", 899),
    ("Knee Sleeves", "0.4 kg pair", 1799), ("Lifting Straps", "0.15 kg pair", 599), ("Gym Chalk Block", "0.1 kg", 299),
    ("Chalk Bag", "0.2 kg", 799), ("Doorway Pull-Up Bar", "3 kg", 2499), ("Dip Station", "8 kg", 6999),
    ("Cable Lat Bar", "2.2 kg", 1899), ("Triceps Rope Attachment", "1 kg", 1299), ("Ankle Cable Straps", "0.3 kg pair", 799),
    ("Plyometric Box", "15 kg", 7999), ("Slam Ball", "6 kg", 2499), ("Medicine Ball", "4 kg", 2199),
    ("Wall Ball", "6 kg", 2999), ("Battle Rope", "12 m", 5999), ("Push-Up Bars", "1.1 kg pair", 999),
    ("Gym Parallettes", "3.5 kg pair", 2999), ("Gymnastic Rings", "1.2 kg pair", 1999), ("Balance Board", "2 kg", 1699),
    ("Landmine Barbell Attachment", "2 kg", 1499), ("Lifting Platform", "30 kg", 24999), ("Squat Wedge Blocks", "1.5 kg pair", 1499),
    ("Calf Raise Block", "4 kg", 1799), ("Deadlift Jack", "5 kg", 2499), ("Barbell Storage Rack", "9 kg", 8999),
    ("Weight Plate Tree", "7 kg", 4999), ("Foam Yoga Blocks", "0.6 kg pair", 699), ("Recovery Massage Ball", "0.2 kg", 499),
    ("Hand Grip Trainer", "0.25 kg", 599), ("Abdominal Bench", "12 kg", 7999), ("Preacher Curl Bench", "18 kg", 12999),
    ("Glute Ham Roller", "2.5 kg", 1399), ("Weightlifting Chains", "10 kg pair", 6999),
]

# Distinct product-only photographs for the full development catalogue.
PHOTO_BY_TITLE = {
    "Velocity Training Shoe": "https://imagescdn.reebok.in/img/app/product/3/39933014-18912999.jpg",
    "Studio Grip Mat": "https://images.pexels.com/photos/4028197/pexels-photo-4028197.jpeg?auto=compress&dpr=1&h=750&w=1260",
    "Hex Dumbbell Pair": "https://images.pexels.com/photos/37887283/pexels-photo-37887283/free-photo-of-5kg-dumbbell-weights-on-dark-surface.jpeg?auto=compress&dpr=1&h=750&w=1260",
    "Olympic Barbell": "https://www.360fitnesssuperstore.com/cdn/shop/products/Olympic_Bar_and_Plates_390_lbs._Heavy_Set_2_1024x1024%402x.jpg?v=1629814255",
    "Competition Kettlebell": "https://rigidiron.com/images/stories/virtuemart/product/RI-KB-20.png",
    "Pro Lifting Gloves": "https://cdn.media.amplience.net/i/scheelspoc/09650616280",
    "Adjustable Bench": "https://www.i-fitness.co.za/cdn/shop/files/PhotoRoom-20230817_132615_1.png?v=1699357997&width=1646",
    "Resistance Band Set": "https://images.fyndiq.se/images/f_auto/t_600x600/prod/fdf2e18e548941b2/30bd544ac87b/5-pack-traningsband-gummiband-motstandsband-traningsband-multicolor-multifarg",
    "Training Tank": "https://www.athletegy.com/cdn/shop/files/ATH-TNK-FLX-CHA_001.jpg?v=1717813179&width=1080",
    "Rubber Weight Plate Set": "https://media.bunnings.com.au/api/public/content/b96990b703b940b7bf9133f5244a1750?t=w700dpr1&v=33a7c55d",
    "Speed Jump Rope": "https://elitejumps.co/cdn/shop/products/bullet-comp-speed-rope-elite-jumps-602140.jpg?v=1709931175&width=1080",
    "Core Ab Roller": "https://originfitness.com/cdn/shop/files/ABWheel_3.jpg?v=1755089548&width=1920",
    "High Density Foam Roller": "https://us.dfyne.com/cdn/shop/files/BlackRoller_f06f7af2-7c19-418f-9a76-c5b689523136.jpg?v=1782059677&width=1080",
    "Squat Rack": "https://www.littleblokefitness.com.au/cdn/shop/files/Squat-75-PCL-UL_0932bdfa-7d1b-4f3b-8607-34560ac16c60.jpg?v=1756117073",
    "Adjustable Dumbbell Set": "https://i5.walmartimages.com/seo/Renwick-4-90Lbs-Quick-Adjust-Dumbbell-Set-for-Home-Gym-Set-of-2-Black-Red_f37b1674-c1c0-4f66-9d87-2735838fef91.ca490a01096f38020186bda27648817f.jpeg?odnBg=FFFFFF&odnHeight=768&odnWidth=768",
    "EZ Curl Bar": "https://americanbarbell.com/cdn/shop/files/ez-curl-gym-bar-obz-2-8589314.jpg?v=1779315619&width=2048",
    "Olympic Collar Locks": "https://media.4rgos.it/s/Argos/9280182_R_SET",
    "Olympic Bumper Plates": "https://fit-floor.nl/wp-content/uploads/2020/06/20kg_front-1-scaled-1.jpg",
    "Cast Iron Weight Plates": "https://cdn02.plentymarkets.com/5rubvkuloybx/item/images/16523/full/Hantelscheiben-Gusseisen-2-x-5-kg-16523_5.jpg",
    "Barbell Clip Collars": "https://yorkfitness.com/cdn/shop/files/BLK_7155copy.jpg?v=1717577083",
    "Leather Lifting Belt": "https://cdn.webshopapp.com/shops/311540/files/477947108/barbelts-barbelts-lifting-belt-premium-black-volle.jpg",
    "Wrist Wraps": "https://assets.roguefitness.com/f_auto%2Cq_auto%2Cc_limit%2Cw_1600%2Cb_rgb%3Affffff/catalog/Straps%20Wraps%20and%20Support%20/Straps%20and%20Wraps/Wrist%20Wraps/SCK0010/SCK0010-TH_jdmmer.png",
    "Knee Sleeves": "https://sbdapparel.ca/cdn/shop/products/Knee-Sleeve_1_2_1800x1800.jpg?v=1723747103",
    "Lifting Straps": "https://www.bodypower.se/pub_images/original/wearelifters_lifting_straps_black_red.jpg",
    "Gym Chalk Block": "https://www.insportline.eu/upload/product/640x640/DSCF3874.jpg.webp",
    "Chalk Bag": "https://climbonequipment.com/cdn/shop/products/Mammut_GymBasicChalkBag_Black_1512x_7f005ee5-ac51-4f11-8242-24b754e556c0_1800x1800.jpg?v=1677177721",
    "Doorway Pull-Up Bar": "https://www.fksports.co.uk/cdn/shop/files/aMAZON_9b0bc5f6-ee66-4a9a-9e31-9c0810350ee6.jpg?v=1748333238&width=1500",
    "Dip Station": "https://m.media-amazon.com/images/I/61YaNNeuEmL.jpg",
    "Cable Lat Bar": "https://sportscorner.qa/media/catalog/product/cache/79d48e83850b5fb72f5e01b7ff7455ae/M/B/MB148_1_5782.png",
    "Triceps Rope Attachment": "https://i5.walmartimages.com/asr/0ac0a10c-a9e1-4227-857a-061e3d3c0bc2.6adef492d876c81dbccf7e0c47339173.jpeg",
    "Ankle Cable Straps": "https://i.ebayimg.com/images/g/EKMAAOSwFV9Xyo5l/s-l1200.jpg",
    "Plyometric Box": "https://contents.mediadecathlon.com/p2720246/fd078d6a07e198409b8a8f80d1092ea2/p2720246.jpg",
    "Slam Ball": "https://titan.fitness/cdn/shop/files/424340_01.jpg?v=1741214513",
    "Medicine Ball": "https://contents.mediadecathlon.com/m23334639/k%24cdea52c6d07dc632a6913614d549e76a/picture.jpg",
    "Wall Ball": "https://rubberfit.pe/images/medballs/wall-balls-crossfit.jpg",
    "Battle Rope": "https://www.lifelinefitness.com/cdn/shop/files/batch-1-30-ft-training-rope__lltrb-30_1_grande.png?v=1747147548",
    "Push-Up Bars": "https://bluemojo.com.au/cdn/shop/products/V63-766625-61762c5f96aab.1000x1000-00.png?v=1674281438&width=1024",
    "Gym Parallettes": "https://beyond-balance.net/cdn/shop/products/Small_side_copy.jpg?v=1770922809&width=1080",
    "Gymnastic Rings": "https://i5.walmartimages.com/seo/DAWOT-Adjustable-Gymnastic-Rings-1100lbs-Capacity-with-14-76ft-Adjustable-Buckle-Straps-Exercise-Rings_bfd25e01-5e9c-4cb8-aa0a-50fe921c8d0f.ce636823e72f4012365bce0c5ef2868c.jpeg",
    "Balance Board": "https://i5.walmartimages.com/seo/Bintiva-Adjustable-Balance-Board-Extra-Wide-Diameter-For-Fitness-Balance-and-Stability-Training-Blue-Center_07edb91c-568d-4570-b2fb-7a79fa3b80e5_1.7f943691b85a042f9963f0669db6f92d.jpeg",
    "Landmine Barbell Attachment": "https://www.primalstrength.com/cdn/shop/files/PSAC0314-Pro-Landmine-Barbell-Accessories-Hero-Image.jpg?v=1751034509",
    "Lifting Platform": "https://resources.cdn-kaspi.kz/img/m/p/p98/pda/19353339.jpg?format=gallery-large",
    "Squat Wedge Blocks": "https://courageequipment.com/cdn/shop/files/CSW001-2.png?v=1721405178",
    "Calf Raise Block": "https://www.gymandfitness.com.au/cdn/shop/products/0002_2_87ed0b41-1186-47fc-83d7-74f1912a3b7d.jpg?v=1628572346&width=1000",
    "Deadlift Jack": "https://livefit.com/cdn/shop/files/8_1080x_56b76d36-fe38-431c-abc6-f89a33863423.jpg?v=1743774663&width=1500",
    "Barbell Storage Rack": "https://silverbackgymsupplies.com/cdn/shop/products/JTBR-07_3_1200x1200.webp?v=1659553069",
    "Weight Plate Tree": "https://www.blkboxfitness.com/cdn/shop/products/VerticalOlympicWeightTree-4.png?v=1679916924&width=1080",
    "Foam Yoga Blocks": "https://mobileimages.lowes.com/productimages/8c444651-86f2-456c-b8ec-c58d3e0522e5/42123043.jpg",
    "Recovery Massage Ball": "https://www.prosportskw.com/cdn/shop/files/8_7640c15f-b292-495a-9ca3-c56c2fa54e1f.webp?v=1739866599",
    "Hand Grip Trainer": "https://gripgenie.com/cdn/shop/products/Grip-Genie_Gripper-Level-2_Product-Image-1_1200x1200.jpg?v=1621184172",
    "Abdominal Bench": "https://www.wildfit.com/img/impulse/if/ifac.jpg",
    "Preacher Curl Bench": "https://halt3rfitness.com/cdn/shop/files/Preacher_Curl1.png?v=1752451616&width=1445",
    "Glute Ham Roller": "https://cdn.myikas.com/images/ea1e8b88-0acd-474d-9942-0b030606495a/74d4b07b-8232-4dbc-8c6b-c156b32f0cb0/image_3840.webp",
    "Weightlifting Chains": "https://bellsofsteel.com/cdn/shop/files/58-5FT-CHN-PAIR-carousel-primary_kqy0yz.jpg?v=1764590836&width=2048",
}

class Command(BaseCommand):
    help = "Create the Teja seller account and sample FitGear products for local development."
    def handle(self, *args, **options):
        seller, created = User.objects.get_or_create(username="fitgear-demo", defaults={"email": "demo@fitgear.local", "user_type": "seller"})
        seller.user_type = "customer"; seller.set_password("fitgear-demo-123"); seller.save()
        priya, _ = User.objects.get_or_create(username="Priya", defaults={"email": "priya@fitgear.local", "user_type": "customer"})
        priya.user_type = "customer"; priya.set_password("secret123"); priya.save()
        arjun, _ = User.objects.get_or_create(username="Arjun", defaults={"email": "arjun@fitgear.local", "user_type": "customer"})
        arjun.user_type = "customer"; arjun.set_password("secret123"); arjun.save()
        teja, teja_created = User.objects.get_or_create(username="Teja", defaults={"email": "teja@fitgear.local", "user_type": "seller"})
        teja.user_type = "seller"
        if teja_created: teja.set_password("secret123")
        teja.save()
        Product.objects.filter(seller=seller, title__in=["Trail Ready Hydration", "Everyday Training Tee", "Performance Knit Set"]).delete()
        rows = list(ITEMS)
        rows.extend((title, "IRONCORE", "Strength", "Strength Training", weight, price, False, f"Purpose-built {title.lower()} for strength training and gym sessions.") for title, weight, price in EXTRA_NAMES)
        for title, brand, category, sport, weight, price, pro_range, description in rows:
            product = Product.objects.filter(title=title).first()
            owner = teja
            values = {"brand": brand, "category": category, "sport": sport, "weight": weight, "price": price, "image": PHOTO_BY_TITLE[title], "pro_range": pro_range, "description": description, "stock": 12, "rating": 4.8, "seller": owner}
            if product is None: Product.objects.create(title=title, **values)
            else:
                for field, value in values.items(): setattr(product, field, value)
                product.save()
            # Keep historical demo order lines with the product when the seed
            # command assigns the demo catalogue to its intended seller.
            OrderItem.objects.filter(product=product).update(seller=owner)
        self.stdout.write(self.style.SUCCESS(f"Demo catalogue ready: {len(rows)} products. Priya / secret123; Arjun / secret123; Teja / secret123 for a newly created account."))
