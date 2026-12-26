import asyncio
import os
import sys

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy.future import select
from app.database import AsyncSessionLocal, init_db
from app.models.user import User, UserRole
from app.models.restaurant import Restaurant
from app.models.menu import MenuItem
from app.models.delivery import DeliveryPartnerProfile
from app.core.auth import get_password_hash

# ─── Import all models so SQLAlchemy registers them ───────────────────────────
import app.models  # noqa: F401


async def get_or_create_user(db, email: str, full_name: str, password: str, role: UserRole) -> User:
    result = await db.execute(select(User).where(User.email == email))
    user = result.scalars().first()
    if user:
        print(f"  [skip] User already exists: {email}")
        return user
    user = User(
        email=email,
        full_name=full_name,
        hashed_password=get_password_hash(password),
        role=role,
    )
    db.add(user)
    await db.flush()  # get the id without committing yet
    print(f"  [create] User: {email}")
    return user


async def seed():
    print("Initializing database tables...")
    await init_db()

    async with AsyncSessionLocal() as db:
        print("\nSeeding users...")
        admin = await get_or_create_user(db, "admin@meridian.com",    "Admin User",       "admin123", UserRole.ADMIN)
        customer = await get_or_create_user(db, "customer1@test.com", "Customer One",     "test123",  UserRole.CUSTOMER)
        customer2 = await get_or_create_user(db, "customer2@test.com","Customer Two",     "test123",  UserRole.CUSTOMER)
        owner1 = await get_or_create_user(db, "restaurant1@test.com", "Pizza Palace Owner","test123", UserRole.RESTAURANT_OWNER)
        owner2 = await get_or_create_user(db, "restaurant2@test.com", "Burger Hub Owner", "test123",  UserRole.RESTAURANT_OWNER)
        owner3 = await get_or_create_user(db, "restaurant3@test.com", "Sushi Garden Owner","test123", UserRole.RESTAURANT_OWNER)
        partner1 = await get_or_create_user(db, "partner1@test.com",  "Rahul Kumar",      "test123",  UserRole.DELIVERY_PARTNER)
        partner2 = await get_or_create_user(db, "partner2@test.com",  "Priya Singh",      "test123",  UserRole.DELIVERY_PARTNER)
        await db.commit()

        print("\nSeeding restaurants...")
        restaurants_data = [
            (owner1, "Pizza Palace",   "Authentic wood-fired pizzas",    "12, MG Road, Hyderabad",      17.3850, 78.4867, "9000000001", "Italian"),
            (owner2, "Burger Hub",     "Juicy gourmet burgers",          "45, Jubilee Hills, Hyderabad",17.4321, 78.4077, "9000000002", "American"),
            (owner3, "Sushi Garden",   "Fresh Japanese sushi & ramen",   "78, Banjara Hills, Hyderabad",17.4156, 78.4347, "9000000003", "Japanese"),
        ]

        restaurant_objs = []
        for owner, name, desc, addr, lat, lng, phone, cuisine in restaurants_data:
            result = await db.execute(select(Restaurant).where(Restaurant.name == name))
            restaurant = result.scalars().first()
            if restaurant:
                print(f"  [skip] Restaurant already exists: {name}")
            else:
                restaurant = Restaurant(
                    owner_id=owner.id, name=name, description=desc,
                    address=addr, latitude=lat, longitude=lng,
                    phone=phone, cuisine_type=cuisine,
                    avg_prep_time_minutes=20, is_open=True, rating=4.5
                )
                db.add(restaurant)
                await db.flush()
                print(f"  [create] Restaurant: {name}")
            restaurant_objs.append(restaurant)
        await db.commit()

        print("\nSeeding menu items...")
        menus = {
            "Pizza Palace": [
                ("Margherita Pizza",      "Classic tomato & mozzarella",   12.99, "Pizzas",    15),
                ("Pepperoni Pizza",       "Loaded with pepperoni",          14.99, "Pizzas",    15),
                ("BBQ Chicken Pizza",     "Smoky BBQ base with chicken",    15.99, "Pizzas",    18),
                ("Veggie Supreme",        "Garden fresh vegetables",        13.99, "Pizzas",    15),
                ("Garlic Bread",          "Crispy garlic butter bread",      4.99, "Sides",      8),
                ("Caesar Salad",          "Romaine, croutons, parmesan",     6.99, "Salads",     5),
                ("Tiramisu",              "Classic Italian dessert",          5.99, "Desserts",   3),
                ("Pasta Arrabiata",       "Penne in spicy tomato sauce",    11.99, "Pasta",     12),
                ("Lasagna",              "Layers of meat & cheese",         13.99, "Pasta",     20),
                ("Soft Drink",           "Coke / Sprite / Fanta",           2.49, "Drinks",     1),
            ],
            "Burger Hub": [
                ("Classic Burger",        "Beef patty, lettuce, tomato",    9.99,  "Burgers",   10),
                ("Double Smash Burger",   "Two smashed beef patties",       13.99, "Burgers",   12),
                ("Crispy Chicken Burger", "Fried chicken fillet",           11.99, "Burgers",   10),
                ("Veggie Burger",         "Black bean patty",                9.99, "Burgers",   10),
                ("Loaded Fries",          "Cheese, jalapeños, sour cream",   5.99, "Sides",      8),
                ("Onion Rings",           "Crispy golden rings",              4.49, "Sides",      7),
                ("Milkshake",            "Chocolate / Vanilla / Strawberry", 4.99, "Drinks",     5),
                ("Brownie",              "Warm chocolate brownie",            3.99, "Desserts",   5),
                ("Buffalo Wings",        "Spicy buffalo sauce wings",        8.99, "Starters",  15),
                ("Coleslaw",             "Creamy coleslaw",                   2.49, "Sides",      3),
            ],
            "Sushi Garden": [
                ("Salmon Nigiri (6pc)",   "Fresh Atlantic salmon",          12.99, "Sushi",     10),
                ("Tuna Maki (8pc)",       "Classic tuna roll",              10.99, "Sushi",     10),
                ("Dragon Roll",          "Prawn tempura, avocado top",      16.99, "Rolls",     12),
                ("Ramen",               "Rich tonkotsu pork broth",         13.99, "Noodles",   15),
                ("Gyoza (6pc)",          "Pan-fried pork dumplings",         7.99, "Starters",  10),
                ("Edamame",             "Salted steamed soybeans",           3.99, "Starters",   3),
                ("Miso Soup",           "Traditional Japanese soup",          2.99, "Soups",      5),
                ("Tempura Udon",        "Crispy tempura with udon noodles", 14.99, "Noodles",   15),
                ("Matcha Ice Cream",    "Three scoops, green tea flavour",   5.99, "Desserts",   2),
                ("Green Tea",           "Hot / Iced Japanese green tea",      2.49, "Drinks",    1),
            ],
        }

        for restaurant in restaurant_objs:
            items = menus.get(restaurant.name, [])
            result = await db.execute(select(MenuItem).where(MenuItem.restaurant_id == restaurant.id))
            existing_items = result.scalars().all()
            if existing_items:
                print(f"  [skip] Menu items already exist for: {restaurant.name}")
                continue
            for name, desc, price, category, prep_time in items:
                db.add(MenuItem(
                    restaurant_id=restaurant.id,
                    name=name, description=desc,
                    price=price, category=category,
                    preparation_time_minutes=prep_time,
                    is_available=True,
                ))
            print(f"  [create] {len(items)} menu items for {restaurant.name}")
        await db.commit()

        print("\nSeeding delivery partner profiles...")
        for partner, lat, lng in [(partner1, 17.3900, 78.4900), (partner2, 17.4400, 78.4100)]:
            result = await db.execute(select(DeliveryPartnerProfile).where(DeliveryPartnerProfile.user_id == partner.id))
            if result.scalars().first():
                print(f"  [skip] Profile exists for: {partner.email}")
                continue
            db.add(DeliveryPartnerProfile(
                user_id=partner.id,
                vehicle_type="bike",
                current_latitude=lat,
                current_longitude=lng,
                is_available=True,
                rating=4.7,
            ))
            print(f"  [create] Delivery profile for: {partner.email}")
        await db.commit()

    print("\n✅  Database seeded successfully!")
    print("\n📋  Demo credentials:")
    print("    Admin     → admin@meridian.com   / admin123")
    print("    Customer  → customer1@test.com   / test123")
    print("    Customer  → customer2@test.com   / test123")
    print("    Restaurant→ restaurant1@test.com / test123  (Pizza Palace)")
    print("    Restaurant→ restaurant2@test.com / test123  (Burger Hub)")
    print("    Restaurant→ restaurant3@test.com / test123  (Sushi Garden)")
    print("    Partner   → partner1@test.com    / test123")
    print("    Partner   → partner2@test.com    / test123")


if __name__ == "__main__":
    asyncio.run(seed())
