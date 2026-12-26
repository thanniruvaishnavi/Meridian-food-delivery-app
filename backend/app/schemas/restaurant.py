from pydantic import BaseModel
from uuid import UUID
from datetime import datetime
from typing import Optional, List


class MenuItemCreate(BaseModel):
    name: str
    description: str = ""
    price: float
    category: str = "Main Course"
    is_available: bool = True
    preparation_time_minutes: int = 15
    image_url: Optional[str] = None


class MenuItemUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    price: Optional[float] = None
    category: Optional[str] = None
    is_available: Optional[bool] = None
    image_url: Optional[str] = None
    preparation_time_minutes: Optional[int] = None


class MenuItemResponse(BaseModel):
    id: UUID
    restaurant_id: UUID
    name: str
    description: str
    price: float
    category: str
    is_available: bool
    image_url: Optional[str] = None
    preparation_time_minutes: int

    class Config:
        from_attributes = True


class RestaurantCreate(BaseModel):
    name: str
    description: str = ""
    address: str
    place: Optional[str] = None
    latitude: float = 17.4325
    longitude: float = 78.4071
    phone: str
    cuisine_type: str
    avg_prep_time_minutes: int = 20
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


class RestaurantUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    address: Optional[str] = None
    place: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    phone: Optional[str] = None
    cuisine_type: Optional[str] = None
    avg_prep_time_minutes: Optional[int] = None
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


class RestaurantResponse(BaseModel):
    id: UUID
    owner_id: UUID
    name: str
    description: str
    address: str
    place: Optional[str] = None
    latitude: float
    longitude: float
    phone: str
    cuisine_type: str
    is_open: bool
    avg_prep_time_minutes: int
    rating: float
    total_ratings: int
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
    is_verified: Optional[bool] = True
    verification_status: Optional[str] = "Verified"
    created_at: datetime
    menu_items: List[MenuItemResponse] = []

    class Config:
        from_attributes = True


class SafeBiteCheckRequest(BaseModel):
    dish_name: str
    dish_description: Optional[str] = ""
    allergies: List[str] = []
    dietary_preferences: Optional[str] = None


class SafeBiteCheckResponse(BaseModel):
    dish_name: str
    is_safe: bool
    safety_score: int
    allergen_warnings: List[str]
    dietary_compatibilities: List[str]
    safe_substitutions: List[str]
    chef_instruction: str
