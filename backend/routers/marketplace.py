from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update
from sqlalchemy.orm import selectinload
from typing import List, Optional
import asyncio
from database import get_db
from models import Event, TicketTier, Ticket, User, TicketStatus
from schemas import EventResponse, TicketResponse, TicketPurchaseRequest
from routers.auth import get_current_user
from limiter import limiter

router = APIRouter()

@router.get("/events", response_model=List[EventResponse])
async def list_events(
    category: Optional[str] = None, 
    include_past: bool = False, 
    db: AsyncSession = Depends(get_db)
):
    from datetime import datetime, timedelta
    query = select(Event).options(selectinload(Event.tiers))
    
    # Hide events that have already concluded (older than 12h ago)
    if not include_past:
        cutoff = datetime.utcnow() - timedelta(hours=12)
        query = query.where(Event.date >= cutoff)
        
    if category:
        query = query.where(Event.category == category)
        
    query = query.order_by(Event.date.asc())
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
@limiter.limit("10/minute")
async def purchase_ticket(
    request: Request,
    tier_id: int, 
    purchase_data: TicketPurchaseRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    from datetime import datetime, timedelta
    # Check tier exists
    result = await db.execute(select(TicketTier).where(TicketTier.id == tier_id))
    tier = result.scalar_one_or_none()
    if not tier:
        raise HTTPException(status_code=404, detail="Ticket tier not found")
    
    # Check event hasn't already concluded
    event_res = await db.execute(select(Event).where(Event.id == tier.event_id))
    event = event_res.scalar_one_or_none()
    if event and event.date < (datetime.utcnow() - timedelta(hours=12)):
        raise HTTPException(status_code=400, detail="Cannot purchase tickets for an event that has already concluded.")
    
    # Atomic reservation: increment sold_count ONLY if capacity not exceeded
    stmt = (
        update(TicketTier)
        .where(TicketTier.id == tier_id, TicketTier.sold_count < TicketTier.capacity)
        .values(sold_count=TicketTier.sold_count + 1)
    )
    update_res = await db.execute(stmt)
    if update_res.rowcount == 0:
        raise HTTPException(status_code=400, detail="Ticket tier sold out")
    
    # Simulate payment processing (e.g. M-Pesa STK push callback)
    await asyncio.sleep(0.5) 
    
    # Create ticket
    new_ticket = Ticket(
        event_id=tier.event_id,
        tier_id=tier.id,
        owner_id=current_user.id,
        status=TicketStatus.UNASSIGNED
    )
    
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
