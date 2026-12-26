from pydantic import BaseModel, EmailStr
from uuid import UUID
from datetime import datetime
from app.models.user import UserRole
from typing import Optional, List
from app.schemas.delivery import DeliveryProfileResponse
from app.schemas.restaurant import RestaurantResponse

class UserCreate(BaseModel):
    email: EmailStr
    full_name: str
    phone: Optional[str] = None
    password: str
    role: UserRole
    dietary_preferences: Optional[str] = "All"
    allergies: Optional[str] = ""

    # Rider specific fields (optional during registration)
    vehicle_type: Optional[str] = None
    vehicle_number: Optional[str] = None
    driving_license_no: Optional[str] = None
    aadhaar_no: Optional[str] = None
    emergency_contact: Optional[str] = None
    city: Optional[str] = None

    # Restaurant specific fields (optional during registration)
    restaurant_name: Optional[str] = None
    restaurant_description: Optional[str] = None
    restaurant_address: Optional[str] = None
    restaurant_place: Optional[str] = None
    restaurant_cuisine: Optional[str] = None
    restaurant_phone: Optional[str] = None
    fssai_license: Optional[str] = None
    pan_number: Optional[str] = None
    gstin: Optional[str] = None
    bank_name: Optional[str] = None
    bank_account_no: Optional[str] = None
    bank_ifsc: Optional[str] = None
    bank_account_holder: Optional[str] = None
    local_trade_license: Optional[str] = None
    owner_name: Optional[str] = None
    owner_kyc_type: Optional[str] = None
    owner_kyc_number: Optional[str] = None

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    profile_picture_url: Optional[str] = None
    dietary_preferences: Optional[str] = None
    allergies: Optional[str] = None
    saved_address: Optional[str] = None
    wallet_balance: Optional[float] = None
    savings_amount: Optional[float] = None
    membership_plan: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: UUID
    email: EmailStr
    full_name: str
    phone: Optional[str]
    role: UserRole
    is_active: bool
    profile_picture_url: Optional[str] = None
    dietary_preferences: Optional[str] = "All"
    allergies: Optional[str] = ""
    membership_plan: Optional[str] = "Meridian One"
    savings_amount: Optional[float] = 165.0
    wallet_balance: Optional[float] = 250.0
    saved_address: Optional[str] = "Flat 402, Sunshine Heights, Jubilee Hills, Hyderabad"
    vouchers_count: Optional[int] = 4
    created_at: datetime
    delivery_profile: Optional[DeliveryProfileResponse] = None
    restaurants: Optional[List[RestaurantResponse]] = []

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    user_id: UUID
    role: UserRole
