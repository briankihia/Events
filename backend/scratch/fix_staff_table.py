import asyncio
from database import engine
from sqlalchemy import text

async def fix():
    async with engine.begin() as conn:
        try:
            await conn.execute(text("ALTER TABLE event_staff ADD CONSTRAINT event_staff_unique UNIQUE (event_id, user_id)"))
            print("Added unique constraint")
        except Exception as e:
            print(f"Error (likely exists): {e}")

if __name__ == "__main__":
    asyncio.run(fix())
