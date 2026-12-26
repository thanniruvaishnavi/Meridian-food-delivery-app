import enum
import uuid
from datetime import datetime
from sqlalchemy import Column, String, Boolean, DateTime, ForeignKey
from sqlalchemy.dialects.postgresql import UUID, ENUM
from sqlalchemy.orm import relationship
from app.database import Base

class TicketStatus(str, enum.Enum):
    OPEN = "open"
    AUTO_RESOLVED = "auto_resolved"
    ESCALATED = "escalated"
    RESOLVED = "resolved"
    CLOSED = "closed"

class IssueCategory(str, enum.Enum):
    MISSING_ITEM = "missing_item"
    WRONG_ORDER = "wrong_order"
    LATE_DELIVERY = "late_delivery"
    REFUND_REQUEST = "refund_request"
    ORDER_CANCELLED = "order_cancelled"
    QUALITY_ISSUE = "quality_issue"
    DELIVERY_PARTNER_ISSUE = "delivery_partner_issue"
    OTHER = "other"

class SupportTicket(Base):
    __tablename__ = "support_tickets"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    customer_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    order_id = Column(UUID(as_uuid=True), ForeignKey("orders.id"), nullable=True)
    
    category = Column(ENUM(IssueCategory, name="issue_category_enum", create_type=True), nullable=False)
    status = Column(ENUM(TicketStatus, name="ticket_status_enum", create_type=True), default=TicketStatus.OPEN)
    
    issue_description = Column(String, nullable=False)
    rag_response = Column(String, nullable=True)
    resolution_notes = Column(String, nullable=True)
    auto_resolved = Column(Boolean, default=False)
    escalated_to = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    customer = relationship("User", foreign_keys=[customer_id], back_populates="support_tickets")
    order = relationship("Order", back_populates="support_tickets")
    messages = relationship("SupportMessage", back_populates="ticket")
    escalated_admin = relationship("User", foreign_keys=[escalated_to])

class SupportMessage(Base):
    __tablename__ = "support_messages"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    ticket_id = Column(UUID(as_uuid=True), ForeignKey("support_tickets.id"), nullable=False)
    sender_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    is_bot = Column(Boolean, default=False)
    message = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    ticket = relationship("SupportTicket", back_populates="messages")
    sender = relationship("User", foreign_keys=[sender_id], back_populates="support_messages")
