import uuid
from datetime import datetime
from sqlalchemy import Column, String, Boolean, DateTime, Float, Integer, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.database import Base

class Restaurant(Base):
    __tablename__ = "restaurants"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    owner_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    name = Column(String, nullable=False)
    description = Column(String, nullable=False)
    address = Column(String, nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    phone = Column(String, nullable=False)
    cuisine_type = Column(String, nullable=False)
    place = Column(String, nullable=True)
    fssai_license = Column(String, nullable=True)
    pan_number = Column(String, nullable=True)
    gstin = Column(String, nullable=True)
    bank_name = Column(String, nullable=True)
    bank_account_no = Column(String, nullable=True)
    bank_ifsc = Column(String, nullable=True)
    bank_account_holder = Column(String, nullable=True)
    local_trade_license = Column(String, nullable=True)
    owner_name = Column(String, nullable=True)
    owner_kyc_type = Column(String, nullable=True)
    owner_kyc_number = Column(String, nullable=True)
    is_verified = Column(Boolean, default=True)
    verification_status = Column(String, default="Verified")
    is_open = Column(Boolean, default=True)
    avg_prep_time_minutes = Column(Integer, default=20)
    rating = Column(Float, default=0.0)
    total_ratings = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)

    owner = relationship("User", back_populates="restaurants")
    menu_items = relationship("MenuItem", back_populates="restaurant", lazy="selectin")
    orders = relationship("Order", back_populates="restaurant")
