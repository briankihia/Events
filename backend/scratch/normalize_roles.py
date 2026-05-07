import asyncio
from database import engine
from sqlalchemy import text

async def normalize():
    async with engine.begin() as conn:
        print("Normalizing user roles...")
        # Update users table
        await conn.execute(text("UPDATE users SET role = 'USHER' WHERE role::text ILIKE 'usher'"))
        await conn.execute(text("UPDATE users SET role = 'STAFF' WHERE role::text ILIKE 'staff'"))
        await conn.execute(text("UPDATE users SET role = 'AGENT' WHERE role::text ILIKE 'agent'"))
        await conn.execute(text("UPDATE users SET role = 'BUYER' WHERE role::text ILIKE 'buyer'"))
        await conn.execute(text("UPDATE users SET role = 'ORGANIZER' WHERE role::text ILIKE 'organizer'"))
        
        print("Normalizing event_staff roles...")
        # Update event_staff table
        await conn.execute(text("UPDATE event_staff SET role = 'USHER' WHERE role::text ILIKE 'usher'"))
        
        print("Done.")

if __name__ == "__main__":
    asyncio.run(normalize())
