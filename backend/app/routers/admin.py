from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import func
from typing import List
from uuid import UUID

from app.database import get_db
from app.models.user import User
from app.models.order import Order, OrderItem, OrderStatus
from app.models.support import SupportTicket, TicketStatus
from app.schemas.user import UserResponse
from app.schemas.order import OrderResponse
from app.schemas.support import TicketResponse
from app.core.dependencies import get_current_admin

router = APIRouter()

@router.get("/dashboard")
async def get_dashboard(current_user: User = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    total_users = (await db.execute(select(func.count(User.id)))).scalar()
    total_orders = (await db.execute(select(func.count(Order.id)))).scalar()
    total_tickets = (await db.execute(select(func.count(SupportTicket.id)))).scalar()
    open_tickets = (await db.execute(
        select(func.count(SupportTicket.id)).where(
            SupportTicket.status.in_([TicketStatus.OPEN, TicketStatus.ESCALATED])
        )
    )).scalar()
    auto_resolved = (await db.execute(
        select(func.count(SupportTicket.id)).where(SupportTicket.auto_resolved == True)
    )).scalar()
    # Revenue from delivered orders
    revenue_result = await db.execute(
        select(func.coalesce(func.sum(Order.total_amount), 0))
        .where(Order.status == OrderStatus.DELIVERED)
    )
    total_revenue = float(revenue_result.scalar() or 0)
    
    return {
        "total_users": total_users,
        "total_orders": total_orders,
        "total_tickets": total_tickets,
        "open_tickets": open_tickets,
        "auto_resolved_tickets": auto_resolved,
        "total_revenue": total_revenue
    }

@router.get("/orders", response_model=List[OrderResponse])
async def get_all_orders(current_user: User = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    from sqlalchemy.orm import selectinload
    result = await db.execute(
        select(Order)
        .options(selectinload(Order.items).selectinload(OrderItem.menu_item), selectinload(Order.restaurant))
        .order_by(Order.created_at.desc())
        .limit(100)
    )
    return result.scalars().all()

@router.get("/users", response_model=List[UserResponse])
async def get_all_users(current_user: User = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).order_by(User.created_at.desc()))
    return result.scalars().all()

@router.get("/support/tickets", response_model=List[TicketResponse])
async def get_all_tickets(current_user: User = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(SupportTicket)
        .order_by(SupportTicket.status == TicketStatus.ESCALATED, SupportTicket.created_at.desc())
        .limit(200)
    )
    return result.scalars().all()

@router.patch("/support/tickets/{id}/resolve")
async def resolve_ticket_admin(id: UUID, current_user: User = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(SupportTicket).where(SupportTicket.id == id))
    ticket = result.scalars().first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    ticket.status = TicketStatus.RESOLVED
    await db.commit()
    return {"status": "resolved"}

@router.post("/seed-images")
async def seed_images(db: AsyncSession = Depends(get_db)):
    """Seed high-definition food photography for all menu items and ensure delivery partner GPS coordinates"""
    from app.models.menu import MenuItem
    from app.models.delivery import DeliveryPartnerProfile

    MENU_ITEM_IMAGES = {
        "Margherita Pizza": "https://images.unsplash.com/photo-1604382355076-af4b0eb60143?auto=format&fit=crop&w=800&q=80",
        "Pepperoni Pizza": "https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=800&q=80",
        "BBQ Chicken Pizza": "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=800&q=80",
        "Veggie Supreme": "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=800&q=80",
        "Garlic Bread": "https://images.unsplash.com/photo-1619535860434-ba1d8fa12536?auto=format&fit=crop&w=800&q=80",
        "Caesar Salad": "https://images.unsplash.com/photo-1550304943-4f24f54ddde9?auto=format&fit=crop&w=800&q=80",
        "Tiramisu": "https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?auto=format&fit=crop&w=800&q=80",
        "Pasta Arrabiata": "https://images.unsplash.com/photo-1621996346565-e3d5d6281691?auto=format&fit=crop&w=800&q=80",
        "Lasagna": "https://images.unsplash.com/photo-1574894709920-11b28e7367e3?auto=format&fit=crop&w=800&q=80",
        "Soft Drink": "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=800&q=80",
        "Classic Burger": "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80",
        "Double Smash Burger": "https://images.unsplash.com/photo-1586190848861-99aa4a171e90?auto=format&fit=crop&w=800&q=80",
        "Crispy Chicken Burger": "https://images.unsplash.com/photo-1525059696034-4967a8e1dca2?auto=format&fit=crop&w=800&q=80",
        "Veggie Burger": "https://images.unsplash.com/photo-1520072959219-c595dc870360?auto=format&fit=crop&w=800&q=80",
        "Loaded Fries": "https://images.unsplash.com/photo-1585109649139-366815a0d713?auto=format&fit=crop&w=800&q=80",
        "Onion Rings": "https://images.unsplash.com/photo-1639024471287-032f66071276?auto=format&fit=crop&w=800&q=80",
        "Milkshake": "https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=800&q=80",
        "Brownie": "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=800&q=80",
        "Buffalo Wings": "https://images.unsplash.com/photo-1567620832903-9fc6debc209f?auto=format&fit=crop&w=800&q=80",
        "Coleslaw": "https://images.unsplash.com/photo-1625944525533-473f1a3d54e7?auto=format&fit=crop&w=800&q=80",
        "Salmon Nigiri (6pc)": "https://images.unsplash.com/photo-1611143669185-af224c5e3252?auto=format&fit=crop&w=800&q=80",
        "Tuna Maki (8pc)": "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=800&q=80",
        "Dragon Roll": "https://images.unsplash.com/photo-1617196034796-73dfa7b1fd56?auto=format&fit=crop&w=800&q=80",
        "Ramen": "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=800&q=80",
        "Gyoza (6pc)": "https://images.unsplash.com/photo-1498654896293-37aacf113fd9?auto=format&fit=crop&w=800&q=80",
        "Edamame": "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80",
        "Miso Soup": "https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=800&q=80",
        "Tempura Udon": "https://images.unsplash.com/photo-1618841557871-b4664fbf0cb3?auto=format&fit=crop&w=800&q=80",
        "Matcha Ice Cream": "https://images.unsplash.com/photo-1505394033641-40c6ad1178d7?auto=format&fit=crop&w=800&q=80",
        "Green Tea": "https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=800&q=80",
    }

    result = await db.execute(select(MenuItem))
    menu_items = result.scalars().all()
    count = 0
    for item in menu_items:
        img = MENU_ITEM_IMAGES.get(item.name)
        if img:
            item.image_url = img
            count += 1
        elif not item.image_url:
            if "Pizza" in item.name or item.category == "Pizzas":
                item.image_url = "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=800&q=80"
            elif "Burger" in item.name or item.category == "Burgers":
                item.image_url = "https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=800&q=80"
            elif "Sushi" in item.name or item.category in ["Sushi", "Rolls"]:
                item.image_url = "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=800&q=80"
            else:
                item.image_url = "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80"
            count += 1

    # Ensure partner coordinates
    partner_res = await db.execute(select(DeliveryPartnerProfile))
    partners = partner_res.scalars().all()
    for idx, p in enumerate(partners):
        if not p.current_latitude or not p.current_longitude:
            p.current_latitude = 17.3900 + (idx * 0.04)
            p.current_longitude = 78.4900 - (idx * 0.06)
            p.is_available = True

    await db.commit()
    return {"status": "success", "updated_menu_items": count, "partners_checked": len(partners)}

