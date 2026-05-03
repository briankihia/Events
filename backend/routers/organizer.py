from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload
from typing import List
from datetime import datetime, timedelta
from database import get_db
from models import User, Event, TicketTier, Ticket, UserRole, TicketStatus
from schemas import EventCreate, EventResponse, TicketTierCreate
from routers.auth import get_current_user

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
    try:
        new_event = Event(
            title=event_in.title,
            description=event_in.description,
            media_url=event_in.media_url,
            date=event_in.date.replace(tzinfo=None),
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
        
        # Reload with tiers for serialization
        result = await db.execute(
            select(Event)
            .where(Event.id == new_event.id)
            .options(selectinload(Event.tiers))
        )
        new_event = result.scalar_one()
        
        return new_event
    except Exception as e:
        import logging
        logger = logging.getLogger(__name__)
        logger.error(f"Error creating event: {str(e)}")
        # Check for payload size issues or database errors
        if "value too long" in str(e).lower():
             raise HTTPException(status_code=413, detail="Image banner is too large. Please use a smaller file.")
        raise HTTPException(status_code=500, detail=f"Internal Server Error: {str(e)}")

@router.get("/my-events", response_model=List[EventResponse])
async def get_my_events(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(check_organizer)
):
    result = await db.execute(
        select(Event)
        .where(Event.organizer_id == current_user.id)
        .options(selectinload(Event.tiers))
    )
    return result.scalars().all()

@router.get("/analytics")
async def get_analytics(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(check_organizer)
):
    try:
        # Total Revenue
        # Ticket Distribution (Unassigned vs Bound)
        # This is a mock/aggregated query
        
        events_result = await db.execute(select(Event.id).where(Event.organizer_id == current_user.id))
        event_ids = [e for e in events_result.scalars().all()]
        
        if not event_ids:
            return {
                "total_revenue": 0, 
                "tickets_sold": 0, 
                "distribution": {"unassigned": 0, "bound": 0},
                "sparkline": [0, 0, 0, 0, 0, 0, 0]
            }

        # Revenue
        revenue_result = await db.execute(
            select(func.sum(TicketTier.price))
            .join(Ticket, Ticket.tier_id == TicketTier.id)
            .where(Ticket.event_id.in_(event_ids))
        )
        total_revenue = revenue_result.scalar() or 0
        
        # Distribution
        unassigned_count_res = await db.execute(
            select(func.count(Ticket.id)).where(Ticket.event_id.in_(event_ids), Ticket.status == TicketStatus.UNASSIGNED)
        )
        unassigned_count = unassigned_count_res.scalar() or 0

        bound_count_res = await db.execute(
            select(func.count(Ticket.id)).where(Ticket.event_id.in_(event_ids), Ticket.status == TicketStatus.BOUND)
        )
        bound_count = bound_count_res.scalar() or 0
        
        # Analytics - Sparkline (last 7 days)
        sparkline = []
        for i in range(6, -1, -1):
            day_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0) - timedelta(days=i)
            day_end = day_start + timedelta(days=1)
            
            day_sales_res = await db.execute(
                select(func.count(Ticket.id))
                .where(Ticket.event_id.in_(event_ids), Ticket.purchase_date >= day_start, Ticket.purchase_date < day_end)
            )
            sparkline.append(day_sales_res.scalar() or 0)
        
        return {
            "total_revenue": total_revenue,
            "tickets_sold": unassigned_count + bound_count,
            "distribution": {
                "unassigned": unassigned_count,
                "bound": bound_count
            },
            "sparkline": sparkline
        }
    except Exception as e:
        import logging
        logger = logging.getLogger(__name__)
        logger.error(f"Error in analytics: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Analytics Error: {str(e)}")
