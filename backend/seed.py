import asyncio
import os
from datetime import datetime, timedelta
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
import bcrypt
import anyio

from .database import engine, Base, AsyncSessionLocal
from .models import User, UserRole, Event, TicketTier, Ticket, TicketStatus

async def get_password_hash(password: str) -> str:
    def hash_task():
        salt = bcrypt.gensalt()
        return bcrypt.hashpw(password.encode("utf-8"), salt).decode("utf-8")
    return await anyio.to_thread.run_sync(hash_task)

async def seed_data():
    async with engine.begin() as conn:
        # Create tables if they don't exist
        await conn.run_sync(Base.metadata.create_all)
    
    async with AsyncSessionLocal() as db:
        # Check if users already exist
        result = await db.execute(select(User).where(User.email == "buyer@example.com"))
        if result.scalar_one_or_none():
            print("Database already seeded.")
            return

        print("Seeding database...")
        
        # 1. Create Users
        hashed_pw = await get_password_hash("password123")
        
        organizer = User(
            email="organizer@example.com",
            hashed_password=hashed_pw,
            full_name="Alice Organizer",
            role=UserRole.ORGANIZER,
            is_verified=True
        )
        buyer = User(
            email="buyer@example.com",
            hashed_password=hashed_pw,
            full_name="Brian Buyer",
            role=UserRole.BUYER
        )
        agent = User(
            email="agent@example.com",
            hashed_password=hashed_pw,
            full_name="Charlie Agent",
            role=UserRole.AGENT
        )
        
        db.add_all([organizer, buyer, agent])
        await db.flush() # Get IDs
        
        # 2. Create Events
        event1 = Event(
            title="Neon Veritas Festival",
            description="The premier music experience in the heart of the city.",
            media_url="https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?q=80&w=2070&auto=format&fit=crop",
            date=datetime.utcnow() + timedelta(days=30),
            venue="Obsidian Arena, Nairobi",
            category="Music",
            organizer_id=organizer.id,
            security_policy_accepted=True
        )
        
        event2 = Event(
            title="Lattice Summit 2025",
            description="Connecting the brightest minds in tech and AI.",
            media_url="https://images.unsplash.com/photo-1540575861501-7c0351a773a5?q=80&w=2070&auto=format&fit=crop",
            date=datetime.utcnow() + timedelta(days=60),
            venue="Helix Convention Ctr, Nairobi",
            category="Tech",
            organizer_id=organizer.id,
            security_policy_accepted=True
        )
        
        db.add_all([event1, event2])
        await db.flush()
        
        # 3. Create Tiers
        tier1a = TicketTier(event_id=event1.id, name="Regular", price=2500, capacity=1000)
        tier1b = TicketTier(event_id=event1.id, name="VIP", price=7500, capacity=200)
        
        tier2a = TicketTier(event_id=event2.id, name="Standard Pass", price=15000, capacity=500)
        tier2b = TicketTier(event_id=event2.id, name="Developer Hack Pass", price=5000, capacity=100)
        
        db.add_all([tier1a, tier1b, tier2a, tier2b])
        await db.flush()
        
        # 4. Create some initial tickets for the buyer
        ticket1 = Ticket(
            event_id=event1.id,
            tier_id=tier1a.id,
            owner_id=buyer.id,
            status=TicketStatus.UNASSIGNED
        )
        ticket2 = Ticket(
            event_id=event2.id,
            tier_id=tier2a.id,
            owner_id=buyer.id,
            status=TicketStatus.UNASSIGNED
        )
        
        db.add_all([ticket1, ticket2])
        
        await db.commit()
        print("Seeding completed successfully!")

if __name__ == "__main__":
    asyncio.run(seed_data())
