import uuid
from datetime import datetime
from sqlalchemy import Column, String, Boolean, DateTime, Float, Integer, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.database import Base

class DeliveryPartnerProfile(Base):
    __tablename__ = "delivery_partner_profiles"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), unique=True, nullable=False)
    vehicle_type = Column(String, nullable=False)
    vehicle_number = Column(String, nullable=True)
    driving_license_no = Column(String, nullable=True)
    aadhaar_no = Column(String, nullable=True)
    emergency_contact = Column(String, nullable=True)
    city = Column(String, nullable=True, default="Hyderabad")
    current_latitude = Column(Float, nullable=True)
    current_longitude = Column(Float, nullable=True)
    is_available = Column(Boolean, default=True)
    current_order_id = Column(UUID(as_uuid=True), nullable=True)
    total_deliveries = Column(Integer, default=0)
    rating = Column(Float, default=0.0)
    workload_score = Column(Float, default=0.0)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="delivery_profile")
