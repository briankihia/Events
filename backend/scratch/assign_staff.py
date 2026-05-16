import asyncio
from database import engine
from sqlalchemy import text

async def assign():
    async with engine.begin() as conn:
        # Check if usher exists
        res = await conn.execute(text("SELECT id FROM users WHERE email = 'usher@kiama.com'"))
        usher = res.scalar_one_or_none()
        
        # Check if event exists
        res = await conn.execute(text("SELECT id FROM events WHERE title = 'Leo' OR id = 4"))
        event = res.scalar_one_or_none()
        
        if usher and event:
            await conn.execute(text(
                "INSERT INTO event_staff (event_id, user_id, role) VALUES (:eid, :uid, 'usher') "
                "ON CONFLICT (event_id, user_id) DO NOTHING"
            ), {"eid": event, "uid": usher})
            print(f"Assigned Usher {usher} to Event {event}")
        else:
            print(f"Could not find Usher ({usher}) or Event ({event})")

if __name__ == "__main__":
    asyncio.run(assign())
