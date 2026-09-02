import asyncio
import os
from datetime import datetime, timedelta
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
import bcrypt
import anyio

from database import engine, Base, AsyncSessionLocal
from models import User, UserRole, Event, TicketTier, Ticket, TicketStatus, EventStaff

async def get_password_hash(password: str) -> str:
    def hash_task():
        salt = bcrypt.gensalt()
        return bcrypt.hashpw(password.encode("utf-8"), salt).decode("utf-8")
    return await anyio.to_thread.run_sync(hash_task)
async def seed_data():
    async with engine.begin() as conn:
        # Create tables if they don't exist
        await conn.run_sync(Base.metadata.create_all)
        try:
            from sqlalchemy import text
            await conn.execute(text("ALTER TABLE tickets ADD COLUMN row_signature VARCHAR;"))
            print("Added row_signature column to tickets table.")
        except Exception as ex:
            print(f"row_signature column check: {str(ex)}")
    
    async with AsyncSessionLocal() as db:
        print("Seeding database...")
        
        # 1. Create Users
        hashed_pw = await get_password_hash("password123")
        
        async def get_or_create_user(email, full_name, role, is_verified=False):
            result = await db.execute(select(User).where(User.email == email))
            user = result.scalar_one_or_none()
            if not user:
                user = User(
                    email=email,
                    hashed_password=hashed_pw,
                    full_name=full_name,
                    role=role,
                    is_verified=is_verified
                )
                db.add(user)
                await db.flush()
            return user

        admin = await get_or_create_user("admin@example.com", "Super Admin", UserRole.ADMIN, True)
        organizer = await get_or_create_user("organizer@example.com", "Alice Organizer", UserRole.ORGANIZER, True)
        buyer = await get_or_create_user("buyer@example.com", "Brian Buyer", UserRole.BUYER)
        agent = await get_or_create_user("agent@example.com", "Charlie Agent", UserRole.AGENT)
        usher = await get_or_create_user("usher@kiama.com", "Ursula Usher", UserRole.USHER)
        
        # 2. Create Events
        async def get_or_create_event(title, organizer_id, **kwargs):
            result = await db.execute(select(Event).where(Event.title == title))
            event = result.scalar_one_or_none()
            if not event:
                event = Event(title=title, organizer_id=organizer_id, **kwargs)
                db.add(event)
                await db.flush()
            return event

        event1 = await get_or_create_event(
            "Neon Veritas Festival",
            organizer.id,
            description="The premier music experience in the heart of the city.",
            media_url="https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?q=80&w=2070&auto=format&fit=crop",
            date=datetime.utcnow() + timedelta(days=30),
            venue="Obsidian Arena, Nairobi",
            category="Music",
            security_policy_accepted=True
        )
        
        # 3. Create Tiers
        async def get_or_create_tier(name, event_id, **kwargs):
            result = await db.execute(select(TicketTier).where(TicketTier.name == name, TicketTier.event_id == event_id))
            tier = result.scalar_one_or_none()
            if not tier:
                tier = TicketTier(name=name, event_id=event_id, **kwargs)
                db.add(tier)
                await db.flush()
            return tier

        tier1a = await get_or_create_tier("Regular", event1.id, price=2500, capacity=1000)
        
        # 4. Create some initial tickets if none exist
        result = await db.execute(select(Ticket).where(Ticket.event_id == event1.id))
        if not result.scalars().first():
            ticket1 = Ticket(
                event_id=event1.id,
                tier_id=tier1a.id,
                owner_id=buyer.id,
                status=TicketStatus.UNASSIGNED
            )
            db.add(ticket1)
            await db.flush()
            ticket1.row_signature = ticket1.calculate_signature()

        # 5. Assign Usher to Event
        result = await db.execute(select(EventStaff).where(EventStaff.user_id == usher.id, EventStaff.event_id == event1.id))
        if not result.scalar_one_or_none():
            staff = EventStaff(
                user_id=usher.id,
                event_id=event1.id,
                role=UserRole.USHER
            )
            db.add(staff)
        
        await db.commit()
        print("Seeding completed successfully!")

if __name__ == "__main__":
    asyncio.run(seed_data())
