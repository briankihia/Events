from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from typing import List
from ..database import get_db
from ..models import User, Event, TicketTier, Ticket, UserRole, TicketStatus
from ..schemas import EventCreate, EventResponse, TicketTierCreate
from .auth import get_current_user

router = APIRouter()

async def check_organizer(user: User = Depends(get_current_user)):
    if user.role != UserRole.ORGANIZER:
        raise HTTPException(status_code=403, detail="Only organizers can access this")
    return user

@router.post("/events", response_model=EventResponse)
async def create_event(
    event_in: EventCreate, 
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(check_organizer)
):
    new_event = Event(
        title=event_in.title,
        description=event_in.description,
        media_url=event_in.media_url,
        date=event_in.date,
        venue=event_in.venue,
        category=event_in.category,
        security_policy_accepted=event_in.security_policy_accepted,
        organizer_id=current_user.id
    )
    db.add(new_event)
    await db.flush() # Get event id
    
    for tier in event_in.tiers:
        new_tier = TicketTier(
            event_id=new_event.id,
            name=tier.name,
            price=tier.price,
            capacity=tier.capacity
        )
        db.add(new_tier)
    
    await db.commit()
    await db.refresh(new_event)
    return new_event

@router.get("/my-events", response_model=List[EventResponse])
async def get_my_events(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(check_organizer)
):
    result = await db.execute(select(Event).where(Event.organizer_id == current_user.id))
    return result.scalars().all()

@router.get("/analytics")
async def get_analytics(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(check_organizer)
):
    # Total Revenue
    # Ticket Distribution (Unassigned vs Bound)
    # This is a mock/aggregated query
    
    events_result = await db.execute(select(Event.id).where(Event.organizer_id == current_user.id))
    event_ids = [e for e in events_result.scalars().all()]
    
    if not event_ids:
        return {"total_revenue": 0, "tickets_sold": 0, "distribution": {"unassigned": 0, "bound": 0}}

    # Revenue
    revenue_result = await db.execute(
        select(func.sum(TicketTier.price))
        .join(Ticket, Ticket.tier_id == TicketTier.id)
        .where(Ticket.event_id.in_(event_ids))
    )
    total_revenue = revenue_result.scalar() or 0
    
    # Distribution
    unassigned_count = await db.execute(
        select(func.count(Ticket.id)).where(Ticket.event_id.in_(event_ids), Ticket.status == TicketStatus.UNASSIGNED)
    )
    bound_count = await db.execute(
        select(func.count(Ticket.id)).where(Ticket.event_id.in_(event_ids), Ticket.status == TicketStatus.BOUND)
    )
    
    return {
        "total_revenue": total_revenue,
        "tickets_sold": unassigned_count.scalar() + bound_count.scalar(),
        "distribution": {
            "unassigned": unassigned_count.scalar(),
            "bound": bound_count.scalar()
        },
        "sparkline": [10, 20, 15, 30, 45, 40, 55] # Mock data for the emerald sparkline
    }
