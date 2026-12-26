from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from typing import List

from app.database import get_db
from app.models.user import User
from app.models.delivery import DeliveryPartnerProfile
from app.models.order import Order, OrderStatus
from app.schemas.delivery import DeliveryProfileCreate, LocationUpdate, DeliveryProfileResponse
from app.schemas.order import OrderResponse
from app.core.dependencies import get_current_delivery_partner

router = APIRouter()

@router.post("/profile", response_model=DeliveryProfileResponse)
async def create_profile(
    profile_in: DeliveryProfileCreate,
    current_user: User = Depends(get_current_delivery_partner),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(DeliveryPartnerProfile).where(DeliveryPartnerProfile.user_id == current_user.id))
    if result.scalars().first():
        raise HTTPException(status_code=400, detail="Profile already exists")
        
    profile = DeliveryPartnerProfile(
        user_id=current_user.id,
        vehicle_type=profile_in.vehicle_type,
        vehicle_number=profile_in.vehicle_number,
        driving_license_no=profile_in.driving_license_no,
        aadhaar_no=profile_in.aadhaar_no,
        emergency_contact=profile_in.emergency_contact,
        city=profile_in.city or "Hyderabad"
    )
    db.add(profile)
    await db.commit()
    await db.refresh(profile)
    return profile

@router.get("/profile", response_model=DeliveryProfileResponse)
async def get_profile(current_user: User = Depends(get_current_delivery_partner), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(DeliveryPartnerProfile).where(DeliveryPartnerProfile.user_id == current_user.id))
    profile = result.scalars().first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    return profile

@router.put("/location", response_model=DeliveryProfileResponse)
async def update_location(
    loc_in: LocationUpdate,
    current_user: User = Depends(get_current_delivery_partner),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(DeliveryPartnerProfile).where(DeliveryPartnerProfile.user_id == current_user.id))
    profile = result.scalars().first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
        
    profile.current_latitude = loc_in.latitude
    profile.current_longitude = loc_in.longitude
    await db.commit()
    await db.refresh(profile)

    # Publish location update to active order customer
    try:
        active_order_result = await db.execute(
            select(Order).where(
                Order.delivery_partner_id == current_user.id,
                Order.status.in_([OrderStatus.ASSIGNED, OrderStatus.READY_FOR_PICKUP, OrderStatus.PICKED_UP])
            )
        )
        active_order = active_order_result.scalars().first()
        if active_order:
            import redis.asyncio as aioredis
            from app.config import settings
            import json
            r = aioredis.from_url(settings.REDIS_URL, decode_responses=True)
            msg = {
                "event": "partner_location_updated",
                "order_id": str(active_order.id),
                "delivery_partner_id": str(current_user.id),
                "latitude": loc_in.latitude,
                "longitude": loc_in.longitude,
            }
            await r.publish(f"user:{active_order.customer_id}", json.dumps(msg))
            await r.close()
    except Exception as e:
        print(f"Failed to publish location update: {e}")

    return profile

@router.patch("/availability", response_model=DeliveryProfileResponse)
async def toggle_availability(current_user: User = Depends(get_current_delivery_partner), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(DeliveryPartnerProfile).where(DeliveryPartnerProfile.user_id == current_user.id))
    profile = result.scalars().first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
        
    profile.is_available = not profile.is_available
    await db.commit()
    await db.refresh(profile)
    return profile

@router.get("/assignments", response_model=List[OrderResponse])
async def get_assignments(current_user: User = Depends(get_current_delivery_partner), db: AsyncSession = Depends(get_db)):
    from sqlalchemy.orm import selectinload
    query = select(Order).where(
        (Order.delivery_partner_id == current_user.id) |
        ((Order.delivery_partner_id == None) & (Order.status == OrderStatus.READY_FOR_PICKUP))
    ).where(
        Order.status.in_([OrderStatus.ASSIGNED, OrderStatus.READY_FOR_PICKUP, OrderStatus.PICKED_UP])
    ).options(selectinload(Order.items)).order_by(Order.created_at.desc())
    result = await db.execute(query)
    return result.scalars().all()
