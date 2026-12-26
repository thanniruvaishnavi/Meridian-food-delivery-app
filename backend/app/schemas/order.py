from pydantic import BaseModel
from uuid import UUID
from datetime import datetime
from typing import List, Optional
from app.models.order import OrderStatus, OrderPriority

class RestaurantBrief(BaseModel):
    id: UUID
    name: str
    address: str
    phone: str
    cuisine_type: str
    is_open: bool
    avg_prep_time_minutes: int
    rating: float

    class Config:
        from_attributes = True

class MenuItemBrief(BaseModel):
    id: UUID
    name: str
    price: float
    category: str
    image_url: Optional[str] = None

    class Config:
        from_attributes = True

class OrderItemCreate(BaseModel):
    menu_item_id: UUID
    quantity: int

class OrderItemResponse(BaseModel):
    id: UUID
    menu_item_id: UUID
    quantity: int
    unit_price: float
    subtotal: float
    menu_item: Optional[MenuItemBrief] = None

    class Config:
        from_attributes = True

class OrderCreate(BaseModel):
    restaurant_id: UUID
    items: List[OrderItemCreate]
    delivery_address: str
    delivery_latitude: float = 17.3850
    delivery_longitude: float = 78.4867
    special_instructions: Optional[str] = None
    priority: OrderPriority = OrderPriority.NORMAL

class OrderStatusUpdate(BaseModel):
    status: OrderStatus

class OrderResponse(BaseModel):
    id: UUID
    customer_id: UUID
    restaurant_id: UUID
    delivery_partner_id: Optional[UUID] = None
    status: OrderStatus
    priority: OrderPriority
    total_amount: float
    delivery_address: str
    delivery_latitude: float
    delivery_longitude: float
    special_instructions: Optional[str]
    estimated_delivery_time: Optional[datetime]
    actual_delivery_time: Optional[datetime]
    retry_count: int
    max_retries: int
    created_at: datetime
    updated_at: datetime
    items: List[OrderItemResponse]
    restaurant: Optional[RestaurantBrief] = None

    class Config:
        from_attributes = True
