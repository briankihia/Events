import asyncio
from database import engine
from sqlalchemy import text

async def normalize():
    async with engine.begin() as conn:
        print("Normalizing all roles to LOWERCASE...")
        # Update users table
        await conn.execute(text("UPDATE users SET role = LOWER(role)"))
        # Update event_staff table
        await conn.execute(text("UPDATE event_staff SET role = LOWER(role)"))
        print("Done.")

if __name__ == "__main__":
    asyncio.run(normalize())
