import asyncio
from database import engine
from sqlalchemy import text

async def check():
    async with engine.connect() as conn:
        print("--- Column Info ---")
        res = await conn.execute(text(
            "SELECT table_name, column_name, data_type, udt_name "
            "FROM information_schema.columns "
            "WHERE column_name = 'role' AND table_name IN ('users', 'event_staff')"
        ))
        for r in res:
            print(f"Table: {r.table_name}, Col: {r.column_name}, Type: {r.data_type}, UDT: {r.udt_name}")
            
        print("\n--- Native Enum Info ---")
        try:
            res = await conn.execute(text(
                "SELECT t.typname, e.enumlabel "
                "FROM pg_type t JOIN pg_enum e ON t.oid = e.enumtypid "
                "WHERE t.typname = 'userrole'"
            ))
            for r in res:
                print(f"Enum: {r.typname}, Label: {r.enumlabel}")
        except Exception as e:
            print(f"Error checking enum: {e}")

if __name__ == "__main__":
    asyncio.run(check())
