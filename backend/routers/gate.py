from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from typing import List
from datetime import datetime

import os
from database import get_db
from models import Ticket, User, TicketStatus, UserRole, Event, EventStaff
from schemas import GateValidateRequest, GateSyncResponse, CheckInResponse, TicketSyncInfo
from routers.auth import get_current_user
from utils.crypto import verify_qr_payload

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
async def validate_ticket(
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
        .options(selectinload(Ticket.event))
    )
    ticket = result.scalar_one_or_none()
    
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
        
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
    
    await db.commit()
    await db.refresh(ticket)
    
    return {
        "status": "success",
        "message": "Verification successful. Access Granted.",
        "checked_in_at": ticket.checked_in_at
    }

@router.get("/sync/{event_id}", response_model=GateSyncResponse)
async def sync_manifest(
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
    
    sync_data = [
        TicketSyncInfo(
            ticket_id=t.id,
            public_key=MASTER_PUBLIC_KEY, # Send master key so scanner can verify backend seals
            totp_secret=t.totp_secret,
            status=t.status
        ) for t in tickets
    ]
    
    return {
        "event_id": event_id,
        "tickets": sync_data
    }
