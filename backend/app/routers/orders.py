from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from typing import List
from uuid import UUID

from app.database import get_db
from app.models.user import User
from app.models.order import Order, OrderItem, OrderStatus
from app.models.menu import MenuItem
from app.schemas.order import OrderCreate, OrderResponse
from app.core.dependencies import get_current_active_user, get_current_customer, get_current_delivery_partner
from app.services.order_orchestrator import OrderOrchestrator

router = APIRouter()

@router.post("", response_model=OrderResponse)
async def create_order(
    order_in: OrderCreate,
    current_user: User = Depends(get_current_customer),
    db: AsyncSession = Depends(get_db)
):
    try:
        total_amount = 0.0
        items = []
        
        for item_in in order_in.items:
            result = await db.execute(select(MenuItem).where(MenuItem.id == item_in.menu_item_id))
            menu_item = result.scalars().first()
            if not menu_item or menu_item.restaurant_id != order_in.restaurant_id:
                raise HTTPException(status_code=400, detail=f"Invalid menu item {item_in.menu_item_id}")
                
            subtotal = float(menu_item.price) * item_in.quantity
            total_amount += subtotal
            items.append(
                OrderItem(
                    menu_item_id=menu_item.id,
                    quantity=item_in.quantity,
                    unit_price=menu_item.price,
                    subtotal=subtotal
                )
            )
            
        order = Order(
            customer_id=current_user.id,
            restaurant_id=order_in.restaurant_id,
            delivery_address=order_in.delivery_address,
            delivery_latitude=order_in.delivery_latitude,
            delivery_longitude=order_in.delivery_longitude,
            special_instructions=order_in.special_instructions,
            priority=order_in.priority,
            total_amount=total_amount
        )
        db.add(order)
        await db.flush()
        
        for item in items:
            item.order_id = order.id
            db.add(item)
            
        orchestrator = OrderOrchestrator(db)
        order = await orchestrator.process_new_order(order)
        
        # Reload with items, menu_items, and restaurant
        result = await db.execute(
            select(Order)
            .options(selectinload(Order.items).selectinload(OrderItem.menu_item), selectinload(Order.restaurant))
            .where(Order.id == order.id)
        )
        return result.scalars().first()
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=400, detail=f"Order creation error: {str(e)}")

@router.get("", response_model=List[OrderResponse])
async def get_orders(current_user: User = Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    try:
        if current_user.role == "customer":
            query = select(Order).where(Order.customer_id == current_user.id)
        elif current_user.role == "delivery_partner":
            query = select(Order).where(
                (Order.delivery_partner_id == current_user.id) |
                ((Order.delivery_partner_id == None) & (Order.status.in_([OrderStatus.READY_FOR_PICKUP, OrderStatus.ASSIGNED])))
            )
        elif current_user.role == "restaurant_owner":
            from app.models.restaurant import Restaurant
            user_restaurants = await db.execute(select(Restaurant.id).where(Restaurant.owner_id == current_user.id))
            rest_ids = user_restaurants.scalars().all()
            query = select(Order).where(Order.restaurant_id.in_(rest_ids))
        else:
            query = select(Order)
            
        query = query.options(
            selectinload(Order.items).selectinload(OrderItem.menu_item),
            selectinload(Order.restaurant)
        ).order_by(Order.created_at.desc())
        result = await db.execute(query)
        return result.scalars().all()
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"get_orders error: {str(e)}")

@router.get("/{id}", response_model=OrderResponse)
async def get_order(id: UUID, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Order)
        .options(selectinload(Order.items).selectinload(OrderItem.menu_item), selectinload(Order.restaurant))
        .where(Order.id == id)
    )
    order = result.scalars().first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order

@router.get("/{id}/tracking")
async def get_order_tracking(id: UUID, current_user: User = Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    """Get full GPS tracking telemetry for an order including restaurant, partner, and delivery coordinates"""
    result = await db.execute(select(Order).options(selectinload(Order.items)).where(Order.id == id))
    order = result.scalars().first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
        
    from app.models.restaurant import Restaurant
    from app.models.delivery import DeliveryPartnerProfile
    
    rest_result = await db.execute(select(Restaurant).where(Restaurant.id == order.restaurant_id))
    restaurant = rest_result.scalars().first()
    
    partner_info = None
    if order.delivery_partner_id:
        partner_user_res = await db.execute(select(User).where(User.id == order.delivery_partner_id))
        partner_user = partner_user_res.scalars().first()
        
        partner_profile_res = await db.execute(select(DeliveryPartnerProfile).where(DeliveryPartnerProfile.user_id == order.delivery_partner_id))
        partner_profile = partner_profile_res.scalars().first()
        
        if partner_user and partner_profile:
            partner_info = {
                "id": str(partner_user.id),
                "name": partner_user.full_name,
                "phone": partner_user.phone or "+91 98765 43210",
                "vehicle_type": partner_profile.vehicle_type,
                "rating": float(partner_profile.rating or 4.8),
                "total_deliveries": partner_profile.total_deliveries,
                "current_latitude": float(partner_profile.current_latitude or (restaurant.latitude - 0.005 if restaurant else 17.3850)),
                "current_longitude": float(partner_profile.current_longitude or (restaurant.longitude + 0.005 if restaurant else 78.4867)),
            }
            
    # Deterministic OTP code from order ID for delivery confirmation
    otp = str(abs(hash(str(order.id))) % 9000 + 1000)
    
    return {
        "order_id": str(order.id),
        "status": order.status.value if hasattr(order.status, 'value') else str(order.status),
        "priority": order.priority.value if hasattr(order.priority, 'value') else str(order.priority),
        "total_amount": float(order.total_amount),
        "estimated_delivery_time": order.estimated_delivery_time.isoformat() if order.estimated_delivery_time else None,
        "delivery": {
            "address": order.delivery_address,
            "latitude": float(order.delivery_latitude),
            "longitude": float(order.delivery_longitude),
        },
        "restaurant": {
            "id": str(restaurant.id) if restaurant else None,
            "name": restaurant.name if restaurant else "Restaurant",
            "address": restaurant.address if restaurant else "",
            "latitude": float(restaurant.latitude) if restaurant else 17.3850,
            "longitude": float(restaurant.longitude) if restaurant else 78.4867,
            "cuisine_type": restaurant.cuisine_type if restaurant else "",
        } if restaurant else None,
        "partner": partner_info,
        "delivery_pin": otp
    }


@router.post("/{id}/confirm")
async def confirm_order(id: UUID, db: AsyncSession = Depends(get_db)):
    orchestrator = OrderOrchestrator(db)
    return await orchestrator.confirm_order(id)

@router.post("/{id}/preparing")
async def start_preparing(id: UUID, db: AsyncSession = Depends(get_db)):
    orchestrator = OrderOrchestrator(db)
    return await orchestrator.start_preparing(id)

@router.post("/{id}/ready")
async def ready_for_pickup(id: UUID, db: AsyncSession = Depends(get_db)):
    orchestrator = OrderOrchestrator(db)
    return await orchestrator.mark_ready_for_pickup(id)

@router.post("/{id}/accept")
async def accept_order(id: UUID, current_user: User = Depends(get_current_delivery_partner), db: AsyncSession = Depends(get_db)):
    orchestrator = OrderOrchestrator(db)
    return await orchestrator.assign_delivery_partner(id, current_user.id)

@router.post("/{id}/reject")
async def reject_order(id: UUID, current_user: User = Depends(get_current_delivery_partner), db: AsyncSession = Depends(get_db)):
    orchestrator = OrderOrchestrator(db)
    return await orchestrator.partner_rejected(id, current_user.id)

@router.post("/{id}/pickup")
async def pickup_order(id: UUID, current_user: User = Depends(get_current_delivery_partner), db: AsyncSession = Depends(get_db)):
    orchestrator = OrderOrchestrator(db)
    return await orchestrator.pickup_order(id, current_user.id)

@router.post("/{id}/deliver")
async def deliver_order(id: UUID, current_user: User = Depends(get_current_delivery_partner), db: AsyncSession = Depends(get_db)):
    orchestrator = OrderOrchestrator(db)
    return await orchestrator.deliver_order(id, current_user.id)

@router.post("/{id}/cancel")
async def cancel_order(id: UUID, reason: str = "User cancelled", db: AsyncSession = Depends(get_db)):
    orchestrator = OrderOrchestrator(db)
    return await orchestrator.cancel_order(id, reason)
