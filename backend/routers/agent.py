from fastapi import APIRouter, Depends, HTTPException, status
from typing import List
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
import secrets
from database import get_db
from models import User, Ticket, KYCRequest, UserRole, TicketStatus, Event
from schemas import KYCRequestResponse, KYCRequestCreate, AgentOverrideRequest, AgentOverrideResponse
from routers.auth import get_current_user

router = APIRouter()

async def check_agent(user: User = Depends(get_current_user)):
    if user.role != UserRole.AGENT:
        raise HTTPException(status_code=403, detail="Only agents can access this area")
    if not getattr(user, "mfa_verified", False):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="MFA verification required")
    return user


@router.get("/queue", response_model=List[KYCRequestResponse])
async def get_verification_queue(
    db: AsyncSession = Depends(get_db),
    current_agent: User = Depends(check_agent)
):
    result = await db.execute(
        select(KYCRequest)
        .where(KYCRequest.status == "pending")
        .options(
            selectinload(KYCRequest.user),
            selectinload(KYCRequest.ticket).selectinload(Ticket.event).selectinload(Event.tiers),
            selectinload(KYCRequest.ticket).selectinload(Ticket.owner) # Frontend expects t.owner.username
        )
    )
    return result.scalars().all()

@router.post("/verify/{request_id}")
async def verify_request(
    request_id: int,
    approve: bool,
    notes: str,
    db: AsyncSession = Depends(get_db),
    current_agent: User = Depends(check_agent)
):
    result = await db.execute(select(KYCRequest).where(KYCRequest.id == request_id))
    kyc_req = result.scalar_one_or_none()
    
    if not kyc_req:
        raise HTTPException(status_code=404, detail="KYC request not found")
    
    kyc_req.status = "approved" if approve else "rejected"
    kyc_req.agent_notes = notes
    
    # If approved and it was for an override or verification
    if kyc_req.ticket_id:
        ticket_result = await db.execute(select(Ticket).where(Ticket.id == kyc_req.ticket_id))
        ticket = ticket_result.scalar_one_or_none()
        if ticket:
            # Verify integrity
            if not ticket.verify_integrity():
                raise HTTPException(status_code=400, detail="Ticket integrity violation: The ticket data has been altered unauthorizedly.")
            
            from utils.audit import log_ticket_action
            if approve:
                old_owner_id = ticket.owner_id
                # Reset transfer count and allow re-binding
                ticket.transfer_count = 0 
                ticket.status = TicketStatus.UNASSIGNED
                ticket.credential_id = None
                ticket.public_key = None
                ticket.biometric_hash = None
                ticket.totp_secret = None
                
                # Re-sign the ticket
                ticket.row_signature = ticket.calculate_signature()
                
                # Log audit entry
                await log_ticket_action(
                    db=db,
                    ticket_id=ticket.id,
                    action="kyc_verify_approved",
                    old_owner_id=old_owner_id,
                    new_owner_id=ticket.owner_id,
                    transfer_count=ticket.transfer_count,
                    actor_id=current_agent.id,
                    details=f"KYC Approved. Agent Notes: {notes}"
                )
            else:
                # Log rejection audit entry (no ticket state change)
                await log_ticket_action(
                    db=db,
                    ticket_id=ticket.id,
                    action="kyc_verify_rejected",
                    old_owner_id=ticket.owner_id,
                    new_owner_id=ticket.owner_id,
                    transfer_count=ticket.transfer_count,
                    actor_id=current_agent.id,
                    details=f"KYC Rejected. Agent Notes: {notes}"
                )
            
    await db.commit()
    return {"message": f"Request {kyc_req.status} successfully"}

@router.post("/override/{ticket_id}", response_model=AgentOverrideResponse)
async def agent_override(
    ticket_id: int,
    override_in: AgentOverrideRequest,
    db: AsyncSession = Depends(get_db),
    current_agent: User = Depends(check_agent)
):
    # Emergency tool to unlock a ticket (e.g., broken device)
    result = await db.execute(select(Ticket).where(Ticket.id == ticket_id))
    ticket = result.scalar_one_or_none()
    
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
        
    # Verify integrity first
    if not ticket.verify_integrity():
        raise HTTPException(status_code=400, detail="Ticket integrity violation: The ticket data has been altered unauthorizedly.")
    
    old_owner_id = ticket.owner_id
    ticket.status = TicketStatus.UNASSIGNED
    ticket.credential_id = None
    ticket.public_key = None
    ticket.biometric_hash = None
    ticket.totp_secret = None
    ticket.transfer_count = 0
    
    # Re-sign the ticket
    ticket.row_signature = ticket.calculate_signature()
    
    # Log audit entry
    from utils.audit import log_ticket_action
    await log_ticket_action(
        db=db,
        ticket_id=ticket.id,
        action="agent_override",
        old_owner_id=old_owner_id,
        new_owner_id=ticket.owner_id,
        transfer_count=ticket.transfer_count,
        actor_id=current_agent.id,
        details=f"Agent Override. Reason: {override_in.reason}. Notes: {override_in.agent_notes}"
    )
    
    await db.commit()
    
    # Generate a mock recovery token for the frontend
    recovery_token = f"NX-{secrets.token_hex(4).upper()}"
    
    return {
        "message": "Manual override complete. Ticket reset to UNASSIGNED state.",
        "recovery_token": recovery_token
    }
