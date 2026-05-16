from pydantic import BaseModel, EmailStr, Field, computed_field
from datetime import datetime
from typing import List, Optional
from models import UserRole, TicketStatus

# User Schemas
class UserBase(BaseModel):
    email: EmailStr
    full_name: Optional[str] = None
    role: UserRole = UserRole.BUYER

class UserCreate(UserBase):
    password: str

class UserResponse(UserBase):
    id: int
    is_active: bool
    is_verified: bool
    mfa_verified: bool = False


    class Config:
        from_attributes = True

    @computed_field
    @property
    def username(self) -> str:
        return self.full_name or self.email.split("@")[0]

# Event Schemas
class TicketTierBase(BaseModel):
    name: str
    price: float
    capacity: int

class TicketTierCreate(TicketTierBase):
    pass

class TicketTierResponse(TicketTierBase):
    id: int
    sold_count: int

    class Config:
        from_attributes = True

class EventBase(BaseModel):
    title: str
    description: str
    media_url: Optional[str] = None
    date: datetime
    venue: str
    category: str
    security_policy_accepted: bool

class EventCreate(EventBase):
    tiers: List[TicketTierCreate]

class EventResponse(EventBase):
    id: int
    organizer_id: int
    tiers: List[TicketTierResponse]

    class Config:
        from_attributes = True

# Ticket Schemas
class TicketPurchaseRequest(BaseModel):
    phone_number: str

class TicketResponse(BaseModel):
    id: int
    event_id: int
    tier_id: int
    status: TicketStatus
    purchase_date: datetime
    credential_id: Optional[str] = None
    transfer_count: int
    event: Optional[EventResponse] = None

    class Config:
        from_attributes = True

class TicketBind(BaseModel):
    credential_id: str
    public_key: str
    biometric_hash: Optional[str] = None

class TicketTransfer(BaseModel):
    recipient_email: EmailStr

class TicketVerify(BaseModel):
    challenge: str
    signature: str
    client_data_json: str
    authenticator_data: str

# KYC Schemas
class KYCRequestCreate(BaseModel):
    id_image_url: str
    reason: str
    ticket_id: Optional[int] = None

class KYCRequestResponse(BaseModel):
    id: int
    user_id: int
    status: str
    reason: str
    created_at: datetime
    agent_notes: Optional[str] = None
    id_image_url: Optional[str] = None
    user: Optional[UserResponse] = None
    ticket: Optional[TicketResponse] = None

    @computed_field
    @property
    def owner(self) -> Optional[UserResponse]:
        return self.user

    @computed_field
    @property
    def transfer_count(self) -> int:
        return self.ticket.transfer_count if self.ticket else 0

    class Config:
        from_attributes = True

class AgentOverrideRequest(BaseModel):
    reason: str
    agent_notes: Optional[str] = None

class AgentOverrideResponse(BaseModel):
    message: str
    recovery_token: str

# Token Schemas
class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None
    role: Optional[str] = None

class MFAVerifyRequest(BaseModel):
    code: str


# Gate Schemas
class GateValidateRequest(BaseModel):
    ticket_id: int
    user_id: int
    timestamp: int
    nonce: str
    signature: str
    gate_id: str

class TicketSyncInfo(BaseModel):
    ticket_id: int
    public_key: Optional[str]
    totp_secret: Optional[str]
    status: TicketStatus

class GateSyncResponse(BaseModel):
    event_id: int
    tickets: List[TicketSyncInfo]

class CheckInResponse(BaseModel):
    status: str
    message: str
    checked_in_at: datetime
    buyer_name: Optional[str] = None
    buyer_email: Optional[str] = None

# Staff Management Schemas
class StaffAddRequest(BaseModel):
    email: EmailStr

class StaffResponse(BaseModel):
    id: int
    user_id: int
    event_id: int
    role: UserRole
    full_name: Optional[str]
    email: Optional[str]

    class Config:
        from_attributes = True

# Handshake / Active Assignments
class ActiveAssignment(BaseModel):
    event_id: int
    event_title: str
    venue: str
    date: datetime
    role: UserRole
    is_active_now: bool

class HandshakeResponse(BaseModel):
    user_id: int
    full_name: str
    role: UserRole
    assignments: List[ActiveAssignment]
