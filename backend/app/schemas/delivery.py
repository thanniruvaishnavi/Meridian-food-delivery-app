from pydantic import BaseModel
from uuid import UUID
from datetime import datetime
from typing import Optional

class DeliveryProfileCreate(BaseModel):
    vehicle_type: str
    vehicle_number: Optional[str] = None
    driving_license_no: Optional[str] = None
    aadhaar_no: Optional[str] = None
    emergency_contact: Optional[str] = None
    city: Optional[str] = "Hyderabad"

class LocationUpdate(BaseModel):
    latitude: float
    longitude: float

class DeliveryProfileResponse(BaseModel):
    id: UUID
    user_id: UUID
    vehicle_type: str
    vehicle_number: Optional[str] = None
    driving_license_no: Optional[str] = None
    aadhaar_no: Optional[str] = None
    emergency_contact: Optional[str] = None
    city: Optional[str] = None
    current_latitude: Optional[float]
    current_longitude: Optional[float]
    is_available: bool
    current_order_id: Optional[UUID]
    total_deliveries: int
    rating: float
    workload_score: float
    created_at: datetime

    class Config:
        from_attributes = True
