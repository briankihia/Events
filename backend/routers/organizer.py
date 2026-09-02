from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload
from typing import List
from datetime import datetime, timedelta
import logging
from database import get_db
from models import User, Event, TicketTier, Ticket, UserRole, TicketStatus, EventStaff
from schemas import EventCreate, EventResponse, TicketTierCreate, StaffAddRequest, StaffResponse
from routers.auth import get_current_user
from limiter import limiter

logger = logging.getLogger("kiama.organizer")

router = APIRouter()

async def check_organizer(user: User = Depends(get_current_user)):
    if user.role != UserRole.ORGANIZER:
        raise HTTPException(status_code=403, detail="Only organizers can access this")
    return user

async def check_verified_organizer(user: User = Depends(get_current_user)):
    if user.role != UserRole.ORGANIZER:
        raise HTTPException(status_code=403, detail="Only organizers can access this")
    if not user.is_verified:
        raise HTTPException(
            status_code=403, 
            detail="Organizer account pending admin approval. You cannot publish events until verified by a platform administrator."
        )
    return user

@router.post("/events", response_model=EventResponse)
@limiter.limit("20/minute")
async def create_event(
    request: Request,
    event_in: EventCreate, 
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(check_verified_organizer)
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
        logger.error(f"Error creating event: {str(e)}", exc_info=True)
        # Check for payload size issues or database errors
        if "value too long" in str(e).lower():
             raise HTTPException(status_code=413, detail="Image banner is too large. Please use a smaller file.")
        raise HTTPException(status_code=500, detail="Failed to create event. Please verify your event details and try again.")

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
        logger.error(f"Error in analytics: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail="Failed to load analytics.")

# Staff Management
@router.post("/events/{event_id}/staff", response_model=StaffResponse)
async def add_event_staff(
    event_id: int,
    staff_in: StaffAddRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(check_verified_organizer)
):
    # 1. Verify event ownership
    event_res = await db.execute(
        select(Event).where(Event.id == event_id, Event.organizer_id == current_user.id)
    )
    event = event_res.scalar_one_or_none()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found or not owned by you")

    # 2. Find user by email
    user_res = await db.execute(select(User).where(User.email == staff_in.email))
    staff_user = user_res.scalar_one_or_none()
    
    if not staff_user:
        # In a real app, we might send an invite email. 
        # For now, we expect the user to exist.
        raise HTTPException(status_code=404, detail="User with this email not found. Please ask them to register first.")

    # 3. Check if already staff
    existing_res = await db.execute(
        select(EventStaff).where(EventStaff.event_id == event_id, EventStaff.user_id == staff_user.id)
    )
    if existing_res.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="User is already assigned to this event")

    # 4. Create Staff Record
    new_staff = EventStaff(
        user_id=staff_user.id,
        event_id=event_id,
        role=UserRole.USHER
    )
    db.add(new_staff)
    await db.commit()
    await db.refresh(new_staff)
    
    return {
        "id": new_staff.id,
        "user_id": staff_user.id,
        "event_id": event_id,
        "role": new_staff.role,
        "full_name": staff_user.full_name,
        "email": staff_user.email
    }

@router.get("/events/{event_id}/staff", response_model=List[StaffResponse])
async def get_event_staff(
    event_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(check_organizer)
):
    # 1. Verify event ownership
    event_res = await db.execute(
        select(Event).where(Event.id == event_id, Event.organizer_id == current_user.id)
    )
    if not event_res.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Event not found")

    # 2. Join with User to get details
    result = await db.execute(
        select(EventStaff, User.full_name, User.email)
        .join(User, EventStaff.user_id == User.id)
        .where(EventStaff.event_id == event_id)
    )
    
    staff_list = []
    for row in result.all():
        staff, full_name, email = row
        staff_list.append({
            "id": staff.id,
            "user_id": staff.user_id,
            "event_id": staff.event_id,
            "role": staff.role,
            "full_name": full_name,
            "email": email
        })
    
    return staff_list

@router.delete("/events/{event_id}/staff/{staff_id}")
async def remove_event_staff(
    event_id: int,
    staff_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(check_organizer)
):
    # 1. Verify event ownership
    event_res = await db.execute(
        select(Event).where(Event.id == event_id, Event.organizer_id == current_user.id)
    )
    if not event_res.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Event not found")

    # 2. Find and delete the staff record
    staff_res = await db.execute(
        select(EventStaff).where(EventStaff.id == staff_id, EventStaff.event_id == event_id)
    )
    staff = staff_res.scalar_one_or_none()
    if not staff:
        raise HTTPException(status_code=404, detail="Staff record not found")

    await db.delete(staff)
    await db.commit()
    
    return {"message": "Staff removed successfully"}
