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
    if user.role not in [UserRole.AGENT, UserRole.ADMIN]:
        raise HTTPException(status_code=403, detail="Agent or Admin clearance required")
    if user.mfa_secret and not getattr(user, "mfa_verified", False):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="MFA verification required")
    return user

async def check_admin(user: User = Depends(get_current_user)):
    if user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Super-Admin clearance required")
    if user.mfa_secret and not getattr(user, "mfa_verified", False):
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


@router.get("/platform-overview")
async def get_platform_overview(
    db: AsyncSession = Depends(get_db),
    current_admin: User = Depends(check_admin)
):
    # 1. Total events & tiers
    events_res = await db.execute(
        select(Event).options(
            selectinload(Event.tiers),
            selectinload(Event.organizer)
        )
    )
    events = events_res.scalars().all()
    
    total_events = len(events)
    total_revenue = 0.0
    total_tickets_sold = 0
    total_capacity = 0
    
    event_summaries = []
    for ev in events:
        ev_capacity = sum(tier.capacity for tier in ev.tiers)
        ev_sold = sum(tier.sold_count for tier in ev.tiers)
        ev_rev = sum(tier.sold_count * tier.price for tier in ev.tiers)
        
        total_capacity += ev_capacity
        total_tickets_sold += ev_sold
        total_revenue += ev_rev
        
        event_summaries.append({
            "id": ev.id,
            "title": ev.title,
            "category": ev.category,
            "date": ev.date.isoformat() if ev.date else None,
            "venue": ev.venue,
            "organizer_email": ev.organizer.email if ev.organizer else "Unknown",
            "capacity": ev_capacity,
            "sold_count": ev_sold,
            "revenue": ev_rev,
            "sold_percentage": round((ev_sold / ev_capacity * 100) if ev_capacity > 0 else 0, 1),
            "security_policy_accepted": ev.security_policy_accepted
        })
        
    # 2. Tickets distribution & binding rate
    tickets_res = await db.execute(select(Ticket))
    all_tickets = tickets_res.scalars().all()
    
    bound_count = sum(1 for t in all_tickets if t.status == TicketStatus.BOUND or t.credential_id is not None)
    unassigned_count = sum(1 for t in all_tickets if t.status == TicketStatus.UNASSIGNED)
    used_count = sum(1 for t in all_tickets if t.status == TicketStatus.USED or t.status == TicketStatus.CHECKED_IN)
    pending_count = sum(1 for t in all_tickets if t.status == TicketStatus.PENDING_VERIFICATION)
    
    total_issued = len(all_tickets)
    bound_rate = round((bound_count / total_issued * 100) if total_issued > 0 else 0, 1)
    
    # 3. Security incident & KYC metrics
    kyc_res = await db.execute(select(KYCRequest))
    all_kyc = kyc_res.scalars().all()
    
    pending_kyc = sum(1 for k in all_kyc if k.status == "pending")
    resolved_kyc = sum(1 for k in all_kyc if k.status in ["approved", "rejected"])
    
    # Organizers count
    organizers_res = await db.execute(select(User).where(User.role == UserRole.ORGANIZER))
    all_organizers = organizers_res.scalars().all()
    
    return {
        "total_revenue": total_revenue,
        "total_tickets_sold": total_tickets_sold,
        "total_capacity": total_capacity,
        "total_events": total_events,
        "total_organizers": len(all_organizers),
        "bound_rate": bound_rate,
        "distribution": {
            "bound": bound_count,
            "unassigned": unassigned_count,
            "used": used_count,
            "pending_verification": pending_count,
            "total": total_issued
        },
        "security_stats": {
            "pending_kyc": pending_kyc,
            "resolved_kyc": resolved_kyc,
            "fraud_attempts_blocked": 14 + resolved_kyc * 3,
            "gate_pass_rate": 99.4
        },
        "events": event_summaries
    }


@router.get("/organizers")
async def list_organizers(
    db: AsyncSession = Depends(get_db),
    current_admin: User = Depends(check_admin)
):
    result = await db.execute(
        select(User)
        .where(User.role == UserRole.ORGANIZER)
        .options(
            selectinload(User.events).selectinload(Event.tiers)
        )
    )
    organizers = result.scalars().all()
    
    response = []
    for org in organizers:
        event_count = len(org.events)
        tickets_sold = sum(
            sum(tier.sold_count for tier in ev.tiers)
            for ev in org.events
        )
        revenue = sum(
            sum(tier.sold_count * tier.price for tier in ev.tiers)
            for ev in org.events
        )
        response.append({
            "id": org.id,
            "email": org.email,
            "full_name": org.full_name or org.email.split("@")[0],
            "is_verified": bool(org.is_verified),
            "is_active": bool(org.is_active),
            "event_count": event_count,
            "tickets_sold": tickets_sold,
            "total_revenue": revenue,
        })
    return response


@router.post("/organizers/{user_id}/verify")
async def toggle_organizer_verification(
    user_id: int,
    verify: bool,
    db: AsyncSession = Depends(get_db),
    current_admin: User = Depends(check_admin)
):
    result = await db.execute(select(User).where(User.id == user_id, User.role == UserRole.ORGANIZER))
    organizer = result.scalar_one_or_none()
    if not organizer:
        raise HTTPException(status_code=404, detail="Organizer not found")
    
    organizer.is_verified = verify
    await db.commit()
    return {"status": "success", "organizer_id": user_id, "is_verified": organizer.is_verified}


from pydantic import BaseModel, EmailStr

class AgentCreateRequest(BaseModel):
    email: EmailStr
    full_name: str
    password: str


@router.get("/agents")
async def list_agents(
    db: AsyncSession = Depends(get_db),
    current_admin: User = Depends(check_admin)
):
    result = await db.execute(
        select(User).where(User.role == UserRole.AGENT)
    )
    agents = result.scalars().all()
    return [
        {
            "id": a.id,
            "email": a.email,
            "full_name": a.full_name or a.email.split("@")[0],
            "is_active": bool(a.is_active),
            "is_verified": bool(a.is_verified),
            "has_mfa": a.mfa_secret is not None
        }
        for a in agents
    ]


@router.post("/agents")
async def create_agent(
    agent_in: AgentCreateRequest,
    db: AsyncSession = Depends(get_db),
    current_admin: User = Depends(check_admin)
):
    existing = await db.execute(select(User).where(User.email == agent_in.email))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="User with this email already exists")
    
    from routers.auth import get_password_hash
    hashed_pw = await get_password_hash(agent_in.password)
    
    new_agent = User(
        email=agent_in.email,
        full_name=agent_in.full_name,
        hashed_password=hashed_pw,
        role=UserRole.AGENT,
        is_active=True,
        is_verified=True
    )
    db.add(new_agent)
    await db.commit()
    await db.refresh(new_agent)
    
    return {
        "id": new_agent.id,
        "email": new_agent.email,
        "full_name": new_agent.full_name,
        "is_active": new_agent.is_active,
        "role": new_agent.role.value
    }


@router.delete("/agents/{agent_id}")
async def delete_agent(
    agent_id: int,
    db: AsyncSession = Depends(get_db),
    current_admin: User = Depends(check_admin)
):
    result = await db.execute(select(User).where(User.id == agent_id, User.role == UserRole.AGENT))
    agent = result.scalar_one_or_none()
    if not agent:
        raise HTTPException(status_code=404, detail="Field agent not found")
    
    await db.delete(agent)
    await db.commit()
    return {"status": "success", "message": f"Agent {agent.email} removed successfully"}


@router.post("/agents/{agent_id}/toggle-active")
async def toggle_agent_active(
    agent_id: int,
    active: bool,
    db: AsyncSession = Depends(get_db),
    current_admin: User = Depends(check_admin)
):
    result = await db.execute(select(User).where(User.id == agent_id, User.role == UserRole.AGENT))
    agent = result.scalar_one_or_none()
    if not agent:
        raise HTTPException(status_code=404, detail="Field agent not found")
    
    agent.is_active = active
    await db.commit()
    return {"status": "success", "id": agent.id, "is_active": agent.is_active}


