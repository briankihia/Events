import asyncio
from database import engine
from sqlalchemy import text

async def check():
    async with engine.connect() as conn:
        print("Checking tickets columns...")
        res = await conn.execute(text("SELECT column_name FROM information_schema.columns WHERE table_name = 'tickets'"))
        cols = [r[0] for r in res]
        print(f"Columns: {cols}")
        
        print("\nChecking event_staff table...")
        res = await conn.execute(text("SELECT table_name FROM information_schema.tables WHERE table_name = 'event_staff'"))
        tabs = [r[0] for r in res]
        print(f"Tables found: {tabs}")

if __name__ == "__main__":
    asyncio.run(check())
