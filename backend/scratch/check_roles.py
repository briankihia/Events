import asyncio
from database import engine
from sqlalchemy import text

async def check():
    async with engine.connect() as conn:
        print("--- Users Role Data ---")
        res = await conn.execute(text("SELECT email, role FROM users WHERE email LIKE '%nexus.com' OR email LIKE '%example.com'"))
        for r in res:
            print(f"User: {r.email}, Role: {r.role}")
            
        print("\n--- Event Staff Role Data ---")
        res = await conn.execute(text("SELECT user_id, role FROM event_staff"))
        for r in res:
            print(f"UserID: {r.user_id}, Role: {r.role}")

if __name__ == "__main__":
    asyncio.run(check())
