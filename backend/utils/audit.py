import logging
from sqlalchemy.ext.asyncio import AsyncSession
from models import TicketAuditLog
from typing import Optional

logger = logging.getLogger("kiama.audit")

async def log_ticket_action(
    db: AsyncSession,
    ticket_id: int,
    action: str,
    old_owner_id: Optional[int],
    new_owner_id: Optional[int],
    transfer_count: int,
    actor_id: Optional[int],
    details: Optional[str] = None
):
    # 1. Write to database table (append-only)
    audit_entry = TicketAuditLog(
        ticket_id=ticket_id,
        action=action,
        old_owner_id=old_owner_id,
        new_owner_id=new_owner_id,
        transfer_count=transfer_count,
        actor_id=actor_id,
        details=details
    )
    db.add(audit_entry)
    
    # 2. Write to system logs (stdout/stderr)
    import json
    log_data = {
        "event": "ticket_audit",
        "ticket_id": ticket_id,
        "action": action,
        "old_owner_id": old_owner_id,
        "new_owner_id": new_owner_id,
        "transfer_count": transfer_count,
        "actor_id": actor_id,
        "details": details
    }
    logger.info(f"AUDIT_TRAIL: {json.dumps(log_data)}")
