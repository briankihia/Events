import asyncio
from database import engine
from sqlalchemy import text

async def check():
    async with engine.connect() as conn:
        print("--- Events ---")
        res = await conn.execute(text("SELECT id, title FROM events"))
        for r in res:
            print(f"ID: {r.id}, Title: {r.title}")
            
        print("\n--- Staff Users ---")
        res = await conn.execute(text("SELECT id, email, role FROM users WHERE email LIKE '%kiama.com'"))
        for r in res:
            print(f"ID: {r.id}, Email: {r.email}, Role: {r.role}")
            
        print("\n--- Event Staff Assignments ---")
        res = await conn.execute(text("SELECT event_id, user_id, role FROM event_staff"))
        for r in res:
            print(f"EventID: {r.event_id}, UserID: {r.user_id}, Role: {r.role}")

if __name__ == "__main__":
    asyncio.run(check())
