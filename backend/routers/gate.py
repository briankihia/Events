from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from typing import List
from datetime import datetime, timedelta

import os
from database import get_db
from models import Ticket, User, TicketStatus, UserRole, Event, EventStaff
from schemas import GateValidateRequest, GateSyncResponse, CheckInResponse, TicketSyncInfo, HandshakeResponse, ActiveAssignment
from routers.auth import get_current_user
from utils.crypto import verify_qr_payload
from limiter import limiter

# The public key corresponding to the backend's master private key
MASTER_PUBLIC_KEY = os.getenv("MASTER_PUBLIC_KEY", "03fdf4907810a9f5d9462a1ae09feee5ab205d32798b0ffcc379442021f84c5bbf")

router = APIRouter(prefix="/api/v1/gate", tags=["Gate / Scanner Ops"])

async def check_gate_access(event_id: int, user: User, db: AsyncSession):
    """
    Verify if the user has permission to validate tickets for the specific event.
    Must be an Organizer of the event, or an Usher/Staff assigned to it.
    """
    # 1. Organizers can access their own events
    if user.role == UserRole.ORGANIZER:
        result = await db.execute(select(Event).where(Event.id == event_id, Event.organizer_id == user.id))
        if result.scalar_one_or_none():
            return True
            
    # 2. Staff and Ushers must be explicitly assigned via EventStaff table
    result = await db.execute(
        select(EventStaff)
        .where(EventStaff.event_id == event_id, EventStaff.user_id == user.id)
    )
    staff_entry = result.scalar_one_or_none()
    if staff_entry:
        return True
        
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Access denied. You are not authorized to validate tickets for this event."
    )

@router.post("/validate", response_model=CheckInResponse)
@limiter.limit("60/minute")
async def validate_ticket(
    http_request: Request,
    request: GateValidateRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Perform cryptographic verification and atomically update ticket status.
    """
    # 1. Fetch ticket and related info
    result = await db.execute(
        select(Ticket)
        .where(Ticket.id == request.ticket_id)
        .options(selectinload(Ticket.event), selectinload(Ticket.owner))
    )
    ticket = result.scalar_one_or_none()
    
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
        
    # Verify row-level integrity to prevent database tampered tickets from checking in
    if not ticket.verify_integrity():
        import logging
        logging.getLogger("kiama.security").critical(
            f"SECURITY ALERT: Ticket integrity compromise detected at validation! Ticket ID: {ticket.id}, Owner ID: {ticket.owner_id}, Transfer Count: {ticket.transfer_count}"
        )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Ticket integrity violation: The ticket data has been altered unauthorizedly."
        )
        
    # 2. RBAC Check: Is this usher/staff authorized for this event?
    await check_gate_access(ticket.event_id, current_user, db)
    
    # 3. State Check: Is the ticket already checked in? (Prevent Replay/Double Entry)
    if ticket.status == TicketStatus.CHECKED_IN:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Conflict: Ticket already checked in at {ticket.checked_in_at.strftime('%Y-%m-%d %H:%M:%S')}."
        )
        
    # Check if the ticket is in a valid state for entry
    # Using ACTIVE as requested, but also accepting BOUND which is the current 'ready' state.
    if ticket.status not in [TicketStatus.BOUND, TicketStatus.ACTIVE]:
        raise HTTPException(
            status_code=400, 
            detail=f"Ticket is not in an active state. Current status: {ticket.status}"
        )

    # 4. Cryptographic Verification
    payload = {
        "ticket_id": request.ticket_id,
        "user_id": request.user_id,
        "timestamp": request.timestamp,
        "nonce": request.nonce
    }
    
    # Verify the seal using the MASTER_PUBLIC_KEY (as the backend signs these seals)
    is_valid = verify_qr_payload(payload, request.signature, MASTER_PUBLIC_KEY)
    
    if not is_valid:
        # Fallback: check if it's self-signed (using ticket's own public key)
        if ticket.public_key:
            is_valid = verify_qr_payload(payload, request.signature, ticket.public_key)
            
        if not is_valid:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, 
                detail="Cryptographic verification failed. The seal is invalid or the payload has expired."
            )
        
    # 5. Atomic Update to CHECKED_IN
    ticket.status = TicketStatus.CHECKED_IN
    ticket.checked_in_at = datetime.utcnow()
    ticket.checked_in_by_id = current_user.id
    ticket.gate_id = request.gate_id
    
    # Log the check-in to the audit log
    from utils.audit import log_ticket_action
    await log_ticket_action(
        db=db,
        ticket_id=ticket.id,
        action="check_in",
        old_owner_id=ticket.owner_id,
        new_owner_id=ticket.owner_id,
        transfer_count=ticket.transfer_count,
        actor_id=current_user.id,
        details=f"Ticket validated and checked in at gate: {request.gate_id}"
    )
    
    await db.commit()
    await db.refresh(ticket)
    
    return {
        "status": "success",
        "message": "Verification successful. Access Granted.",
        "checked_in_at": ticket.checked_in_at,
        "buyer_name": ticket.owner.full_name if ticket.owner else "Guest",
        "buyer_email": ticket.owner.email if ticket.owner else "No Email"
    }

@router.get("/sync/{event_id}", response_model=GateSyncResponse)
@limiter.limit("20/minute")
async def sync_manifest(
    request: Request,
    event_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Export a lightweight list of valid tickets and their public keys for offline verification.
    """
    # 1. RBAC Check
    await check_gate_access(event_id, current_user, db)
    
    # 2. Fetch all tickets for this event
    result = await db.execute(
        select(Ticket)
        .where(Ticket.event_id == event_id)
    )
    tickets = result.scalars().all()
    
    # Filter out compromised tickets
    valid_tickets = []
    for t in tickets:
        if t.verify_integrity():
            valid_tickets.append(t)
        else:
            import logging
            logging.getLogger("kiama.security").critical(
                f"SECURITY WARNING: Manifest sync excluded compromised ticket! Ticket ID: {t.id}, Owner ID: {t.owner_id}, Transfer Count: {t.transfer_count}"
            )
            
    sync_data = [
        TicketSyncInfo(
            ticket_id=t.id,
            public_key=MASTER_PUBLIC_KEY, # Send master key so scanner can verify backend seals
            totp_secret=t.totp_secret,
            status=t.status
        ) for t in valid_tickets
    ]
    
    return {
        "event_id": event_id,
        "tickets": sync_data
    }

@router.get("/handshake", response_model=HandshakeResponse)
@limiter.limit("20/minute")
async def handshake(
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Identity verification and assignment retrieval for the Scanner App.
    Returns events that the user is assigned to and are currently active.
    """
    # 1. Platform Admins (Agents) get everything active (Simplified: all events today)
    if current_user.role == UserRole.AGENT:
        now = datetime.utcnow()
        today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
        today_end = today_start + timedelta(days=1)
        
        result = await db.execute(
            select(Event).where(Event.date >= today_start, Event.date < today_end)
        )
        events = result.scalars().all()
        
        assignments = [
            ActiveAssignment(
                event_id=e.id,
                event_title=e.title,
                venue=e.venue,
                date=e.date,
                role=current_user.role,
                is_active_now=True
            ) for e in events
        ]
    else:
        # 2. Ushers / Organizers get specifically assigned events
        # Check EventStaff assignments
        staff_res = await db.execute(
            select(EventStaff, Event)
            .join(Event, EventStaff.event_id == Event.id)
            .where(EventStaff.user_id == current_user.id)
        )
        
        assignments = []
        now = datetime.utcnow()
        
        # Also check if they are the Organizer
        if current_user.role == UserRole.ORGANIZER:
            org_res = await db.execute(
                select(Event).where(Event.organizer_id == current_user.id)
            )
            for e in org_res.scalars().all():
                is_active = (e.date - timedelta(hours=4)) <= now <= (e.date + timedelta(hours=12))
                assignments.append(ActiveAssignment(
                    event_id=e.id,
                    event_title=e.title,
                    venue=e.venue,
                    date=e.date,
                    role=UserRole.ORGANIZER,
                    is_active_now=is_active
                ))

        for row in staff_res.all():
            staff, event = row
            # Handshake Window: 4 hours before event to 12 hours after start (roughly)
            is_active = (event.date - timedelta(hours=4)) <= now <= (event.date + timedelta(hours=12))
            
            assignments.append(ActiveAssignment(
                event_id=event.id,
                event_title=event.title,
                venue=event.venue,
                date=event.date,
                role=staff.role,
                is_active_now=is_active
            ))

    return {
        "user_id": current_user.id,
        "full_name": current_user.full_name or current_user.email,
        "role": current_user.role,
        "assignments": assignments
    }
