import asyncio
from database import engine
from sqlalchemy import text

async def check():
    async with engine.connect() as conn:
        # Check users table
        print("--- Users Role Data ---")
        res = await conn.execute(text("SELECT email, role FROM users WHERE email LIKE '%nexus.com'"))
        for r in res:
            print(f"User: {r.email}, Role: {r.role}")
            
        # Check event_staff table
        print("\n--- Event Staff Role Data ---")
        res = await conn.execute(text("SELECT user_id, role FROM event_staff"))
        for r in res:
            print(f"UserID: {r.user_id}, Role: {r.role}")
            
        # Check Postgres Native Enum
        print("\n--- Postgres Native Enum Values ---")
        try:
            res = await conn.execute(text("SELECT enumlabel FROM pg_enum JOIN pg_type ON pg_enum.enumtypid = pg_type.oid WHERE typname = 'userrole'"))
            for r in res:
                print(f"Enum Label: {r.enumlabel}")
        except Exception as e:
            print(f"Native enum 'userrole' not found or error: {e}")

if __name__ == "__main__":
    asyncio.run(check())
