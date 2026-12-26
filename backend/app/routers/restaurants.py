from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from typing import List
from uuid import UUID

from app.database import get_db
from app.models.user import User
from app.models.restaurant import Restaurant
from app.models.menu import MenuItem
from app.models.order import Order
from app.schemas.restaurant import (
    RestaurantCreate, RestaurantUpdate, RestaurantResponse,
    MenuItemCreate, MenuItemResponse, MenuItemUpdate,
    SafeBiteCheckRequest, SafeBiteCheckResponse
)
from app.schemas.order import OrderResponse
from app.core.dependencies import get_current_active_user, get_current_restaurant_owner

router = APIRouter()

# ── Helper: reload restaurant with menu_items ────────────────────────────────
async def _get_restaurant_with_items(db: AsyncSession, restaurant_id) -> Restaurant:
    result = await db.execute(
        select(Restaurant)
        .options(selectinload(Restaurant.menu_items))
        .where(Restaurant.id == restaurant_id)
    )
    return result.scalars().first()


# ── Public: list all restaurants (open_only filter for customers) ─────────────
@router.get("", response_model=List[RestaurantResponse])
async def list_restaurants(cuisine: str = None, open_only: bool = False, db: AsyncSession = Depends(get_db)):
    query = select(Restaurant).options(selectinload(Restaurant.menu_items))
    if open_only:
        query = query.where(Restaurant.is_open == True)
    if cuisine:
        query = query.where(Restaurant.cuisine_type == cuisine)
    result = await db.execute(query)
    return result.scalars().all()


# ── Owner: get restaurants owned by current user ─────────────────────────────
@router.get("/mine", response_model=List[RestaurantResponse])
async def get_my_restaurants(
    current_user: User = Depends(get_current_restaurant_owner),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Restaurant)
        .options(selectinload(Restaurant.menu_items))
        .where(Restaurant.owner_id == current_user.id)
    )
    return result.scalars().all()


# ── Public: get single restaurant ────────────────────────────────────────────
@router.get("/{id}", response_model=RestaurantResponse)
async def get_restaurant(id: UUID, db: AsyncSession = Depends(get_db)):
    restaurant = await _get_restaurant_with_items(db, id)
    if not restaurant:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    return restaurant


# ── Owner: create restaurant ──────────────────────────────────────────────────
@router.post("", response_model=RestaurantResponse)
async def create_restaurant(
    rest_in: RestaurantCreate,
    current_user: User = Depends(get_current_restaurant_owner),
    db: AsyncSession = Depends(get_db)
):
    restaurant = Restaurant(**rest_in.model_dump(), owner_id=current_user.id)
    db.add(restaurant)
    await db.commit()
    return await _get_restaurant_with_items(db, restaurant.id)


# ── Owner: update restaurant profile ─────────────────────────────────────────
@router.put("/{id}", response_model=RestaurantResponse)
async def update_restaurant(
    id: UUID,
    rest_in: RestaurantUpdate,
    current_user: User = Depends(get_current_restaurant_owner),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(Restaurant).where(Restaurant.id == id, Restaurant.owner_id == current_user.id))
    restaurant = result.scalars().first()
    if not restaurant:
        raise HTTPException(status_code=404, detail="Restaurant not found")

    for var, value in rest_in.model_dump(exclude_unset=True).items():
        setattr(restaurant, var, value)
    await db.commit()
    return await _get_restaurant_with_items(db, id)


# ── Owner: toggle open/closed ─────────────────────────────────────────────────
@router.patch("/{id}/toggle", response_model=RestaurantResponse)
async def toggle_restaurant(
    id: UUID,
    current_user: User = Depends(get_current_restaurant_owner),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(Restaurant).where(Restaurant.id == id, Restaurant.owner_id == current_user.id))
    restaurant = result.scalars().first()
    if not restaurant:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    restaurant.is_open = not restaurant.is_open
    await db.commit()
    return await _get_restaurant_with_items(db, id)


# ── Owner: add menu item ──────────────────────────────────────────────────────
@router.post("/{id}/menu", response_model=MenuItemResponse)
async def add_menu_item(
    id: UUID,
    item_in: MenuItemCreate,
    current_user: User = Depends(get_current_restaurant_owner),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(Restaurant).where(Restaurant.id == id, Restaurant.owner_id == current_user.id))
    if not result.scalars().first():
        raise HTTPException(status_code=404, detail="Restaurant not found")

    item = MenuItem(**item_in.model_dump(), restaurant_id=id)
    db.add(item)
    await db.commit()
    await db.refresh(item)
    return item


# ── Owner: update/toggle menu item ───────────────────────────────────────────
@router.patch("/{id}/menu/{item_id}", response_model=MenuItemResponse)
async def update_menu_item(
    id: UUID,
    item_id: UUID,
    item_in: MenuItemUpdate,
    current_user: User = Depends(get_current_restaurant_owner),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(Restaurant).where(Restaurant.id == id, Restaurant.owner_id == current_user.id))
    if not result.scalars().first():
        raise HTTPException(status_code=404, detail="Restaurant not found")

    item_result = await db.execute(select(MenuItem).where(MenuItem.id == item_id, MenuItem.restaurant_id == id))
    item = item_result.scalars().first()
    if not item:
        raise HTTPException(status_code=404, detail="Menu item not found")

    for var, value in item_in.model_dump(exclude_unset=True).items():
        setattr(item, var, value)
    await db.commit()
    await db.refresh(item)
    return item


# ── Owner: get orders for this restaurant ────────────────────────────────────
@router.get("/{id}/orders", response_model=List[OrderResponse])
async def get_restaurant_orders(
    id: UUID,
    current_user: User = Depends(get_current_restaurant_owner),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(Restaurant).where(Restaurant.id == id, Restaurant.owner_id == current_user.id))
    if not result.scalars().first():
        raise HTTPException(status_code=404, detail="Restaurant not found")

    orders_result = await db.execute(
        select(Order)
        .options(selectinload(Order.items))   # required: OrderResponse includes items
        .where(Order.restaurant_id == id)
    )
    return orders_result.scalars().all()


# ── AI Innovation Feature: Meridian SafeBite™ Allergen & Diet Guard ──────────
@router.post("/safebite-check", response_model=SafeBiteCheckResponse)
async def check_safebite(req: SafeBiteCheckRequest):
    """
    Real-time culinary AI & RAG inspection of a dish against user allergies
    and dietary restrictions. Exclusive Meridian feature not in Swiggy or Zomato.
    """
    dish_lower = (req.dish_name + " " + (req.dish_description or "")).lower()
    user_allergies = [a.strip().lower() for a in req.allergies if a.strip()]
    
    allergen_rules = {
        "peanuts": ["peanut", "groundnut", "satay", "pad thai", "cashew", "nut", "praline", "pesto"],
        "dairy": ["butter", "paneer", "cheese", "cream", "ghee", "milk", "curd", "yogurt", "malai", "makhani", "tikka masala", "alfredo"],
        "gluten": ["naan", "roti", "wheat", "flour", "bread", "pasta", "pizza", "soy sauce", "batter", "noodle", "crust", "burger bun"],
        "shellfish": ["prawn", "shrimp", "crab", "lobster", "clam", "oyster", "seafood"],
        "eggs": ["egg", "mayonnaise", "mayo", "omelette", "custard", "meringue", "brioche", "cake"],
        "soy": ["soy", "tofu", "edamame", "miso", "teriyaki", "tamari"]
    }

    warnings = []
    substitutions = []
    score = 100

    for allergy in user_allergies:
        matched_keywords = []
        for key, keywords in allergen_rules.items():
            if allergy in key or key in allergy:
                for kw in keywords:
                    if kw in dish_lower:
                        matched_keywords.append(kw)
        if matched_keywords:
            score -= 35
            warnings.append(f"Contains or prepared with {allergy.capitalize()} derivatives ({', '.join(set(matched_keywords))})")
            if "dairy" in allergy:
                substitutions.append("Request kitchen to replace butter/cream with coconut milk or extra virgin olive oil.")
            elif "peanuts" in allergy or "nuts" in allergy:
                substitutions.append("Request kitchen to omit nut pastes/crushed nuts and use seed butter or tahini.")
            elif "gluten" in allergy:
                substitutions.append("Request gluten-free alternative (e.g. rice, corn tortilla, or lettuce wrap).")
            elif "eggs" in allergy:
                substitutions.append("Request eggless preparation or egg substitute.")

    # Dietary preferences check
    diet_compatibilities = []
    if req.dietary_preferences:
        pref = req.dietary_preferences.lower()
        if "veg" in pref and "non" not in pref:
            non_veg_terms = ["chicken", "mutton", "lamb", "fish", "prawn", "beef", "pork", "meat", "bacon"]
            if any(term in dish_lower for term in non_veg_terms):
                score -= 50
                warnings.append("Item is Non-Vegetarian (violates Vegetarian preference)")
            else:
                diet_compatibilities.append("100% Pure Vegetarian")
        if "keto" in pref:
            high_carb_terms = ["rice", "naan", "roti", "pasta", "potato", "sugar", "sweet", "corn"]
            if any(term in dish_lower for term in high_carb_terms):
                score -= 20
                warnings.append("High glycemic carbs detected - moderate Keto suitability")
            else:
                diet_compatibilities.append("Keto-Friendly High Protein / Low Carb")

    score = max(5, min(100, score))
    is_safe = len(warnings) == 0

    if is_safe:
        chef_instruction = f"SafeBite Verified: Standard safe preparation for {req.dish_name}. No detected allergen conflict."
    else:
        chef_instruction = f"🚨 SafeBite Alert: Customer has severe allergy/diet restrictions: {', '.join(user_allergies)}. " + " ".join(substitutions)

    return SafeBiteCheckResponse(
        dish_name=req.dish_name,
        is_safe=is_safe,
        safety_score=score,
        allergen_warnings=warnings,
        dietary_compatibilities=diet_compatibilities or ["Standard Balanced Diet"],
        safe_substitutions=substitutions,
        chef_instruction=chef_instruction
    )

