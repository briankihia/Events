from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from typing import List, Optional
import asyncio
from database import get_db
from models import Event, TicketTier, Ticket, User, TicketStatus
from schemas import EventResponse, TicketResponse, TicketPurchaseRequest
from routers.auth import get_current_user

router = APIRouter()

@router.get("/events", response_model=List[EventResponse])
async def list_events(category: Optional[str] = None, db: AsyncSession = Depends(get_db)):
    query = select(Event).options(selectinload(Event.tiers))
    if category:
        query = query.where(Event.category == category)
    result = await db.execute(query)
    return result.scalars().all()

@router.get("/events/{event_id}", response_model=EventResponse)
async def get_event(event_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Event)
        .where(Event.id == event_id)
        .options(selectinload(Event.tiers))
    )
    event = result.scalar_one_or_none()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    return event

@router.post("/purchase/{tier_id}", response_model=TicketResponse)
async def purchase_ticket(
    tier_id: int, 
    purchase_data: TicketPurchaseRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Check tier availability
    result = await db.execute(select(TicketTier).where(TicketTier.id == tier_id))
    tier = result.scalar_one_or_none()
    if not tier:
        raise HTTPException(status_code=404, detail="Ticket tier not found")
    
    if tier.sold_count >= tier.capacity:
        raise HTTPException(status_code=400, detail="Ticket tier sold out")
    
    # Simulate M-Pesa Lipa na Mpesa Processing
    # In a real app, we'd trigger the STK push here and wait for callback
    await asyncio.sleep(2.0) 
    
    # Create ticket
    new_ticket = Ticket(
        event_id=tier.event_id,
        tier_id=tier.id,
        owner_id=current_user.id,
        status=TicketStatus.UNASSIGNED
    )
    
    # Update sold count
    tier.sold_count += 1
    
    db.add(new_ticket)
    await db.flush()  # Populate new_ticket.id
    
    # Calculate and store initial row signature
    new_ticket.row_signature = new_ticket.calculate_signature()
    
    # Log the purchase action
    from utils.audit import log_ticket_action
    await log_ticket_action(
        db=db,
        ticket_id=new_ticket.id,
        action="purchase",
        old_owner_id=None,
        new_owner_id=current_user.id,
        transfer_count=0,
        actor_id=current_user.id,
        details=f"Purchased ticket tier: {tier.name}"
    )
    
    await db.commit()
    
    # Reload with relationships
    result = await db.execute(
        select(Ticket)
        .where(Ticket.id == new_ticket.id)
        .options(selectinload(Ticket.event).selectinload(Event.tiers))
    )
    new_ticket = result.scalar_one()
    
    return new_ticket
