import enum
import uuid
from datetime import datetime
from sqlalchemy import Column, String, Boolean, DateTime, Float, Integer
from sqlalchemy.dialects.postgresql import UUID, ENUM
from sqlalchemy.orm import relationship
from app.database import Base

class UserRole(str, enum.Enum):
    CUSTOMER = "customer"
    RESTAURANT_OWNER = "restaurant_owner"
    DELIVERY_PARTNER = "delivery_partner"
    ADMIN = "admin"

class User(Base):
    __tablename__ = "users"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email = Column(String, unique=True, index=True, nullable=False)
    full_name = Column(String, nullable=False)
    phone = Column(String, nullable=True)
    hashed_password = Column(String, nullable=False)
    role = Column(ENUM(UserRole, name="user_role_enum", create_type=True), nullable=False)
    is_active = Column(Boolean, default=True)
    profile_picture_url = Column(String, nullable=True)
    dietary_preferences = Column(String, nullable=True, default="All")
    allergies = Column(String, nullable=True, default="")
    membership_plan = Column(String, default="Meridian One")
    savings_amount = Column(Float, default=165.0)
    wallet_balance = Column(Float, default=250.0)
    saved_address = Column(String, nullable=True, default="Flat 402, Sunshine Heights, Jubilee Hills, Hyderabad")
    vouchers_count = Column(Integer, default=4)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    restaurants = relationship("Restaurant", back_populates="owner", lazy="selectin")
    orders_as_customer = relationship("Order", foreign_keys="[Order.customer_id]", back_populates="customer")
    orders_as_partner = relationship("Order", foreign_keys="[Order.delivery_partner_id]", back_populates="delivery_partner")
    delivery_profile = relationship("DeliveryPartnerProfile", back_populates="user", uselist=False, lazy="selectin")
    support_tickets = relationship("SupportTicket", foreign_keys="[SupportTicket.customer_id]", back_populates="customer")
    support_messages = relationship("SupportMessage", back_populates="sender")
