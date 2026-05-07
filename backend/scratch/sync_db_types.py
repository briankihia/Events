import asyncio
from database import engine
from sqlalchemy import text

async def sync():
    async with engine.begin() as conn:
        print("Synchronizing database types...")
        try:
            # 1. Temporarily change columns to varchar
            await conn.execute(text("ALTER TABLE users ALTER COLUMN role TYPE varchar"))
            await conn.execute(text("ALTER TABLE event_staff ALTER COLUMN role TYPE varchar"))
            
            # 2. Drop the old uppercase enum type
            await conn.execute(text("DROP TYPE IF EXISTS userrole CASCADE"))
            
            # 3. Create the new lowercase enum type
            await conn.execute(text("CREATE TYPE userrole AS ENUM ('organizer', 'buyer', 'agent', 'staff', 'usher')"))
            
            # 4. Change columns back to the new enum type
            await conn.execute(text("ALTER TABLE users ALTER COLUMN role TYPE userrole USING role::userrole"))
            await conn.execute(text("ALTER TABLE event_staff ALTER COLUMN role TYPE userrole USING role::userrole"))
            
            print("Successfully synchronized native userrole type to lowercase.")
        except Exception as e:
            print(f"Sync failed: {e}")
            # If it failed, try to at least make columns varchar so it doesn't crash
            try:
                await conn.execute(text("ALTER TABLE users ALTER COLUMN role TYPE varchar"))
                await conn.execute(text("ALTER TABLE event_staff ALTER COLUMN role TYPE varchar"))
                print("Fallback: Set columns to varchar to prevent crashes.")
            except:
                pass

if __name__ == "__main__":
    asyncio.run(sync())
