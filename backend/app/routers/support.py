from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from typing import List
from uuid import UUID

from app.database import get_db
from app.models.user import User
from app.models.support import SupportTicket, SupportMessage, TicketStatus
from app.models.order import Order
from app.schemas.support import TicketCreate, RAGQuery, SupportMessageCreate, TicketResponse, SupportMessageResponse, RAGResponse
from app.core.dependencies import get_current_active_user, get_current_admin
from app.services.rag_service import rag_service

router = APIRouter()

@router.post("/rag-query", response_model=RAGResponse)
async def quick_rag_query(
    query_in: RAGQuery,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    """Quick RAG query without persisting a ticket — for instant support chat responses."""
    order_info = None
    if query_in.order_id:
        result = await db.execute(select(Order).where(Order.id == query_in.order_id))
        order = result.scalars().first()
        if order:
            order_info = {"status": order.status, "total_amount": float(order.total_amount)}

    rag_result = await rag_service.process_support_ticket(query_in.issue_description, order_info)
    return RAGResponse(**rag_result)

@router.post("/tickets", response_model=TicketResponse)
async def create_ticket(
    ticket_in: TicketCreate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    order_info = None
    if ticket_in.order_id:
        result = await db.execute(select(Order).where(Order.id == ticket_in.order_id))
        order = result.scalars().first()
        if order:
            order_info = {"status": order.status, "total_amount": float(order.total_amount)}
            
    rag_result = await rag_service.process_support_ticket(ticket_in.issue_description, order_info)
    
    ticket = SupportTicket(
        customer_id=current_user.id,
        order_id=ticket_in.order_id,
        category=rag_result["category"],
        issue_description=ticket_in.issue_description,
        rag_response=rag_result["rag_response"],
        auto_resolved=rag_result["auto_resolved"],
        status=TicketStatus.AUTO_RESOLVED if rag_result["auto_resolved"] else TicketStatus.OPEN
    )
    
    db.add(ticket)
    await db.commit()
    await db.refresh(ticket)
    return ticket

@router.get("/tickets", response_model=List[TicketResponse])
async def get_tickets(current_user: User = Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(SupportTicket).where(SupportTicket.customer_id == current_user.id))
    return result.scalars().all()

@router.get("/tickets/{id}", response_model=TicketResponse)
async def get_ticket(id: UUID, current_user: User = Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(SupportTicket).where(SupportTicket.id == id, SupportTicket.customer_id == current_user.id))
    ticket = result.scalars().first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return ticket

@router.post("/tickets/{id}/messages", response_model=SupportMessageResponse)
async def send_message(
    id: UUID,
    msg_in: SupportMessageCreate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(SupportTicket).where(SupportTicket.id == id))
    ticket = result.scalars().first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
        
    message = SupportMessage(
        ticket_id=id,
        sender_id=current_user.id,
        message=msg_in.message
    )
    db.add(message)
    await db.commit()
    await db.refresh(message)
    return message

@router.get("/tickets/{id}/rag-response", response_model=RAGResponse)
async def get_rag_response(id: UUID, current_user: User = Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(SupportTicket).where(SupportTicket.id == id))
    ticket = result.scalars().first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
        
    return {
        "category": ticket.category,
        "rag_response": ticket.rag_response,
        "auto_resolved": ticket.auto_resolved,
        "escalation_required": ticket.status == TicketStatus.ESCALATED
    }

@router.patch("/tickets/{id}/escalate")
async def escalate_ticket(id: UUID, current_user: User = Depends(get_current_active_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(SupportTicket).where(SupportTicket.id == id))
    ticket = result.scalars().first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    ticket.status = TicketStatus.ESCALATED
    await db.commit()
    return {"status": "escalated"}

@router.patch("/tickets/{id}/resolve")
async def resolve_ticket(id: UUID, current_user: User = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(SupportTicket).where(SupportTicket.id == id))
    ticket = result.scalars().first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    ticket.status = TicketStatus.RESOLVED
    await db.commit()
    return {"status": "resolved"}
