from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Boolean, Enum as SQLEnum, JSON
from sqlalchemy.orm import relationship
from datetime import datetime
import enum
from database import Base

class UserRole(str, enum.Enum):
    ORGANIZER = "organizer"
    BUYER = "buyer"
    AGENT = "agent"
    STAFF = "staff"
    USHER = "usher"


class TicketStatus(str, enum.Enum):
    UNASSIGNED = "unassigned"
    BOUND = "bound"
    USED = "used"
    TRANSFERRED = "transferred"
    PENDING_VERIFICATION = "pending_verification"
    ACTIVE = "active"
    CHECKED_IN = "checked_in"


class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    full_name = Column(String)
    role = Column(SQLEnum(UserRole, native_enum=False), default=UserRole.BUYER)
    is_active = Column(Boolean, default=True)
    is_verified = Column(Boolean, default=False)  # For organizer verification
    mfa_secret = Column(String, nullable=True)     # For TOTP MFA

    
    # Relationships
    events = relationship("Event", back_populates="organizer")
    tickets = relationship("Ticket", back_populates="owner", foreign_keys="[Ticket.owner_id]")
    kyc_requests = relationship("KYCRequest", back_populates="user")

class Event(Base):
    __tablename__ = "events"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, index=True)
    description = Column(String)
    media_url = Column(String)  # High-res banner
    date = Column(DateTime)
    venue = Column(String)
    organizer_id = Column(Integer, ForeignKey("users.id"))
    category = Column(String)  # Concerts, Tech, Sports
    
    # Security confirmation
    security_policy_accepted = Column(Boolean, default=False)
    
    # Relationships
    organizer = relationship("User", back_populates="events")
    tiers = relationship("TicketTier", back_populates="event")
    tickets = relationship("Ticket", back_populates="event")

class TicketTier(Base):
    __tablename__ = "ticket_tiers"
    id = Column(Integer, primary_key=True, index=True)
    event_id = Column(Integer, ForeignKey("events.id"))
    name = Column(String)  # Early Bird, VIP, etc.
    price = Column(Float)
    capacity = Column(Integer)
    sold_count = Column(Integer, default=0)
    
    event = relationship("Event", back_populates="tiers")

class Ticket(Base):
    __tablename__ = "tickets"
    id = Column(Integer, primary_key=True, index=True)
    event_id = Column(Integer, ForeignKey("events.id"))
    tier_id = Column(Integer, ForeignKey("ticket_tiers.id"))
    owner_id = Column(Integer, ForeignKey("users.id"))
    
    status = Column(SQLEnum(TicketStatus, native_enum=False), default=TicketStatus.UNASSIGNED)
    purchase_date = Column(DateTime, default=datetime.utcnow)
    
    # Check-in Data
    checked_in_at = Column(DateTime, nullable=True)
    checked_in_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    gate_id = Column(String, nullable=True)

    
    # High Security Fields (WebAuthn / Hardware Binding)
    credential_id = Column(String, nullable=True) # The ID of the hardware key
    public_key = Column(String, nullable=True)    # The RSA/ECDSA public key
    biometric_hash = Column(String, nullable=True)
    transfer_count = Column(Integer, default=0)
    
    # TOTP Secret for QR Generation (encrypted in production)
    totp_secret = Column(String, nullable=True)
    
    # Relationships
    event = relationship("Event", back_populates="tickets")
    owner = relationship("User", back_populates="tickets", foreign_keys=[owner_id])

class KYCRequest(Base):
    __tablename__ = "kyc_requests"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    ticket_id = Column(Integer, ForeignKey("tickets.id"), nullable=True)
    
    id_image_url = Column(String)
    reason = Column(String)  # Transfer #3, Lost Phone, Bulk Carry
    status = Column(String, default="pending")  # pending, approved, rejected
    agent_notes = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    user = relationship("User", back_populates="kyc_requests")
    ticket = relationship("Ticket")

class EventStaff(Base):
    __tablename__ = "event_staff"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    event_id = Column(Integer, ForeignKey("events.id"))
    role = Column(SQLEnum(UserRole, native_enum=False), default=UserRole.USHER)
    
    user = relationship("User")
    event = relationship("Event")

