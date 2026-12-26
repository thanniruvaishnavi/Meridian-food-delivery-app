from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload

from app.database import get_db
from app.models.user import User, UserRole
from app.models.delivery import DeliveryPartnerProfile
from app.models.restaurant import Restaurant
from app.schemas.user import UserCreate, UserLogin, UserResponse, UserUpdate, Token
from app.core.auth import get_password_hash, verify_password, create_access_token
from app.core.dependencies import get_current_active_user

router = APIRouter()

@router.post("/register", response_model=Token)
async def register(user_in: UserCreate, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.email == user_in.email))
    if result.scalars().first():
        raise HTTPException(status_code=400, detail="Email already registered")
        
    hashed_pwd = get_password_hash(user_in.password)
    user = User(
        email=user_in.email,
        full_name=user_in.full_name,
        phone=user_in.phone,
        hashed_password=hashed_pwd,
        role=user_in.role,
        dietary_preferences=user_in.dietary_preferences or "All",
        allergies=user_in.allergies or ""
    )
    db.add(user)
    await db.flush()  # populate user.id for foreign keys

    if user_in.role == UserRole.DELIVERY_PARTNER:
        profile = DeliveryPartnerProfile(
            user_id=user.id,
            vehicle_type=user_in.vehicle_type or "Bike",
            vehicle_number=user_in.vehicle_number,
            driving_license_no=user_in.driving_license_no,
            aadhaar_no=user_in.aadhaar_no,
            emergency_contact=user_in.emergency_contact,
            city=user_in.city or "Hyderabad",
            current_latitude=17.4325,
            current_longitude=78.4071,
            is_available=True
        )
        db.add(profile)
    elif user_in.role == UserRole.RESTAURANT_OWNER:
        restaurant = Restaurant(
            owner_id=user.id,
            name=user_in.restaurant_name or f"{user_in.full_name}'s Kitchen",
            description=user_in.restaurant_description or "Premium culinary creations freshly prepared and delivered with care.",
            address=user_in.restaurant_address or "Plot 12, Road 36, Jubilee Hills, Hyderabad",
            place=user_in.restaurant_place or "Jubilee Hills",
            latitude=17.4325,
            longitude=78.4071,
            phone=user_in.restaurant_phone or user_in.phone or "+91 9876543210",
            cuisine_type=user_in.restaurant_cuisine or "Multi-Cuisine",
            fssai_license=user_in.fssai_license,
            pan_number=user_in.pan_number,
            gstin=user_in.gstin,
            bank_name=user_in.bank_name,
            bank_account_no=user_in.bank_account_no,
            bank_ifsc=user_in.bank_ifsc,
            bank_account_holder=user_in.bank_account_holder or user_in.full_name,
            local_trade_license=user_in.local_trade_license,
            owner_name=user_in.owner_name or user_in.full_name,
            owner_kyc_type=user_in.owner_kyc_type or "Aadhaar Card",
            owner_kyc_number=user_in.owner_kyc_number,
            is_verified=True,
            verification_status="Verified",
            is_open=True
        )
        db.add(restaurant)

    await db.commit()
    await db.refresh(user)
    
    access_token = create_access_token(data={"sub": str(user.id), "role": user.role})
    return {"access_token": access_token, "token_type": "bearer"}

@router.post("/login", response_model=Token)
async def login(user_in: UserLogin, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.email == user_in.email))
    user = result.scalars().first()
    if not user or not verify_password(user_in.password, user.hashed_password):
        raise HTTPException(status_code=400, detail="Incorrect email or password")
        
    access_token = create_access_token(data={"sub": str(user.id), "role": user.role})
    return {"access_token": access_token, "token_type": "bearer"}

@router.get("/me", response_model=UserResponse)
async def read_users_me(current_user: User = Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(User)
        .options(
            selectinload(User.delivery_profile),
            selectinload(User.restaurants).selectinload(Restaurant.menu_items)
        )
        .where(User.id == current_user.id)
    )
    full_user = result.scalars().first()
    return full_user or current_user

@router.put("/me", response_model=UserResponse)
async def update_users_me(
    user_update: UserUpdate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(User)
        .options(
            selectinload(User.delivery_profile),
            selectinload(User.restaurants).selectinload(Restaurant.menu_items)
        )
        .where(User.id == current_user.id)
    )
    user = result.scalars().first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    update_dict = user_update.model_dump(exclude_unset=True)
    for key, value in update_dict.items():
        if value is not None:
            setattr(user, key, value)

    await db.commit()
    
    # Re-fetch with all relationships loaded to avoid MissingGreenlet on serialization
    refreshed_result = await db.execute(
        select(User)
        .options(
            selectinload(User.delivery_profile),
            selectinload(User.restaurants).selectinload(Restaurant.menu_items)
        )
        .where(User.id == current_user.id)
    )
    return refreshed_result.scalars().first()
