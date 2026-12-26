from pydantic import BaseModel
from uuid import UUID
from datetime import datetime
from typing import Optional
from app.models.support import TicketStatus, IssueCategory

class TicketCreate(BaseModel):
    order_id: Optional[UUID] = None
    category: IssueCategory = IssueCategory.OTHER
    issue_description: str

class RAGQuery(BaseModel):
    """Lightweight schema for quick RAG queries without creating a ticket."""
    issue_description: str
    order_id: Optional[UUID] = None

class SupportMessageCreate(BaseModel):
    message: str

class SupportMessageResponse(BaseModel):
    id: UUID
    ticket_id: UUID
    sender_id: UUID
    is_bot: bool
    message: str
    created_at: datetime

    class Config:
        from_attributes = True

class TicketResponse(BaseModel):
    id: UUID
    customer_id: UUID
    order_id: Optional[UUID] = None
    category: IssueCategory
    status: TicketStatus
    issue_description: str
    rag_response: Optional[str] = None
    resolution_notes: Optional[str] = None
    auto_resolved: bool
    escalated_to: Optional[UUID] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class RAGResponse(BaseModel):
    category: str
    rag_response: str
    auto_resolved: bool
    escalation_required: bool
