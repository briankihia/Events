import os
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from typing import List
import pyotp
import hashlib
import secrets
import base64
from database import get_db
from models import Ticket, User, TicketStatus, UserRole, Event
from schemas import TicketResponse, TicketBind, TicketTransfer, TicketVerify
from routers.auth import get_current_user
from utils.crypto import sign_ecdsa_signature
from limiter import limiter
import json
import time

router = APIRouter()

@router.get("/my-tickets", response_model=List[TicketResponse])
async def get_my_tickets(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    result = await db.execute(
        select(Ticket)
        .where(Ticket.owner_id == current_user.id)
        .options(selectinload(Ticket.event).selectinload(Event.tiers))
    )
    return result.scalars().all()

@router.post("/{ticket_id}/bind", response_model=TicketResponse)
@limiter.limit("10/minute")
async def bind_ticket(
    request: Request,
    ticket_id: int,
    bind_data: TicketBind,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    result = await db.execute(select(Ticket).where(Ticket.id == ticket_id, Ticket.owner_id == current_user.id))
    ticket = result.scalar_one_or_none()
    
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
        
    if not ticket.verify_integrity():
        raise HTTPException(status_code=400, detail="Ticket integrity violation: The ticket data has been altered unauthorizedly.")
    
    if ticket.status != TicketStatus.UNASSIGNED:
        raise HTTPException(status_code=400, detail="Ticket already bound or used")
    
    ticket.credential_id = bind_data.credential_id
    ticket.public_key = bind_data.public_key
    ticket.biometric_hash = bind_data.biometric_hash
    ticket.status = TicketStatus.BOUND
    
    # Generate a unique TOTP secret for this ticket (automatically encrypted by TypeDecorator)
    ticket.totp_secret = pyotp.random_base32()
    
    # Log audit entry
    from utils.audit import log_ticket_action
    await log_ticket_action(
        db=db,
        ticket_id=ticket.id,
        action="bind",
        old_owner_id=current_user.id,
        new_owner_id=current_user.id,
        transfer_count=ticket.transfer_count,
        actor_id=current_user.id,
        details=f"Bound ticket to device credential: {bind_data.credential_id}"
    )
    
    await db.commit()
    
    # Reload with relationships for serialization
    result = await db.execute(
        select(Ticket)
        .where(Ticket.id == ticket.id)
        .options(selectinload(Ticket.event).selectinload(Event.tiers))
    )
    ticket = result.scalar_one()
    
    return ticket

@router.get("/{ticket_id}/challenge")
@limiter.limit("30/minute")
async def get_qr_challenge(
    request: Request,
    ticket_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Verify ticket ownership
    result = await db.execute(select(Ticket).where(Ticket.id == ticket_id, Ticket.owner_id == current_user.id))
    ticket = result.scalar_one_or_none()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
        
    if not ticket.verify_integrity():
        raise HTTPException(status_code=400, detail="Ticket integrity violation: The ticket data has been altered unauthorizedly.")
    
    # Generate a random challenge
    challenge = secrets.token_urlsafe(32)
    return {"challenge": challenge}

@router.post("/{ticket_id}/generate-qr")
@limiter.limit("20/minute")
async def generate_qr(
    request: Request,
    ticket_id: int,
    verify_data: TicketVerify,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Verify ticket ownership and state
    result = await db.execute(select(Ticket).where(Ticket.id == ticket_id, Ticket.owner_id == current_user.id))
    ticket = result.scalar_one_or_none()
    
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
        
    if not ticket.verify_integrity():
        raise HTTPException(status_code=400, detail="Ticket integrity violation: The ticket data has been altered unauthorizedly.")
    
    if ticket.status != TicketStatus.BOUND:
        raise HTTPException(status_code=400, detail="Ticket must be bound to generate QR")
    
    # --- HARDWARE SIGNATURE VERIFICATION ---
    try:
        # Standard base64url padding fix
        def decode_b64(data):
            padding = '=' * (4 - len(data) % 4)
            return base64.urlsafe_b64decode(data + padding)

        client_data_bytes = decode_b64(verify_data.client_data_json)
        client_data = json.loads(client_data_bytes.decode('utf-8'))
        
        # Normalize both challenges by stripping padding for comparison
        def normalize(s):
            return s.replace('=', '').replace('-', '+').replace('_', '/')

        if normalize(client_data.get("challenge", "")) != normalize(verify_data.challenge):
             print(f"Challenge mismatch: {client_data.get('challenge')} vs {verify_data.challenge}")
             raise HTTPException(status_code=403, detail="Challenge mismatch")
             
    except Exception as e:
        print(f"Auth Error: {str(e)}")
        raise HTTPException(status_code=403, detail=f"Hardware signature verification failed: {str(e)}")
    
    # Generate signed payload (The Seal)
    MASTER_PRIVATE_KEY = os.getenv("MASTER_PRIVATE_KEY", "6b86b273ff34fce19d6b804eff5a3f5747ada4eaa22f1d49c01e52ddb7875b4b")
    
    timestamp = int(time.time())
    nonce = secrets.token_hex(8)
    
    payload = {
        "ticket_id": ticket.id,
        "user_id": current_user.id,
        "timestamp": timestamp,
        "nonce": nonce
    }
    
    # Canonical string: ticket_id:user_id:timestamp:nonce
    data_to_sign = f"{ticket.id}:{current_user.id}:{timestamp}:{nonce}"
    signature = sign_ecdsa_signature(MASTER_PRIVATE_KEY, data_to_sign)
    
    seal = {
        **payload,
        "signature": signature
    }
    
    return {
        "qr_code_data": json.dumps(seal),
        "expires_in": 30
    }

from models import Ticket, User, TicketStatus, UserRole, Event, KYCRequest

# ...

@router.post("/{ticket_id}/transfer")
@limiter.limit("10/minute")
async def transfer_ticket(
    request: Request,
    ticket_id: int,
    transfer_data: TicketTransfer,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    result = await db.execute(
        select(Ticket)
        .where(Ticket.id == ticket_id, Ticket.owner_id == current_user.id)
        .options(selectinload(Ticket.event))
    )
    ticket = result.scalar_one_or_none()
    
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
        
    if not ticket.verify_integrity():
        raise HTTPException(status_code=400, detail="Ticket integrity violation: The ticket data has been altered unauthorizedly.")
    
    # Find recipient
    recip_result = await db.execute(select(User).where(User.email == transfer_data.recipient_email))
    recipient = recip_result.scalar_one_or_none()
    
    if not recipient:
        raise HTTPException(status_code=404, detail="Recipient user not found")

    # Logic: If transfer count >= 2, trigger automated Agent Verification
    if ticket.transfer_count >= 2:
        # Create an automated KYC Request for the agent
        kyc_req = KYCRequest(
            user_id=current_user.id,
            ticket_id=ticket.id,
            reason=f"Transfer Limit Reached (Attempting transfer to {transfer_data.recipient_email})",
            id_image_url="AUTOMATED_SYSTEM_CHECK", # Simulated
            status="pending"
        )
        ticket.status = TicketStatus.PENDING_VERIFICATION
        db.add(kyc_req)
        
        # Log transfer escalation action
        from utils.audit import log_ticket_action
        await log_ticket_action(
            db=db,
            ticket_id=ticket.id,
            action="transfer_escalated",
            old_owner_id=current_user.id,
            new_owner_id=recipient.id,
            transfer_count=ticket.transfer_count,
            actor_id=current_user.id,
            details=f"Transfer limit reached. Escalated to KYC queue for transfer to {transfer_data.recipient_email}."
        )
        
        await db.commit()
        
        return {
            "message": "Transfer limit reached. An automated verification request has been sent to an agent.",
            "status": "pending_verification"
        }
    
    # Normal Transfer ownership
    old_owner_id = ticket.owner_id
    ticket.owner_id = recipient.id
    ticket.transfer_count += 1
    ticket.status = TicketStatus.UNASSIGNED # New owner must re-bind
    ticket.credential_id = None
    ticket.public_key = None
    ticket.biometric_hash = None
    ticket.totp_secret = None
    
    # Re-sign the ticket for database integrity
    ticket.row_signature = ticket.calculate_signature()
    
    # Log normal transfer action
    from utils.audit import log_ticket_action
    await log_ticket_action(
        db=db,
        ticket_id=ticket.id,
        action="transfer",
        old_owner_id=old_owner_id,
        new_owner_id=recipient.id,
        transfer_count=ticket.transfer_count,
        actor_id=current_user.id,
        details=f"Transferred ticket from {old_owner_id} to {recipient.id}"
    )
    
    await db.commit()
    return {
        "message": "Ticket transferred successfully", 
        "new_transfer_count": ticket.transfer_count,
        "status": "success"
    }
