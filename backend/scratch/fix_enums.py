import asyncio
from database import engine
from sqlalchemy import text

async def fix_enums():
    async def try_alter(sql):
        async with engine.begin() as conn:
            try:
                print(f"Running: {sql}")
                await conn.execute(text(sql))
            except Exception as e:
                print(f"Failed (likely exists): {e}")

    await try_alter("ALTER TYPE userrole ADD VALUE 'staff'")
    await try_alter("ALTER TYPE userrole ADD VALUE 'STAFF'")
    await try_alter("ALTER TABLE users ALTER COLUMN role TYPE VARCHAR")
    await try_alter("ALTER TABLE tickets ALTER COLUMN status TYPE VARCHAR")
    await try_alter("ALTER TABLE event_staff ALTER COLUMN role TYPE VARCHAR")
            
    print("Enum update complete.")

if __name__ == "__main__":
    asyncio.run(fix_enums())
