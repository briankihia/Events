import asyncio
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy import text

async def test_connection():
    # Using the credentials from ticketing_frontend/.env
    # Note: Added +asyncpg for compatibility with SQLAlchemy async engine
    db_url = "postgresql+asyncpg://postgres.uxnnlauyljdpbowdtmfo:Kihia.kiama1@aws-1-eu-west-3.pooler.supabase.com:6543/postgres"
    
    print(f"Testing connection to: {db_url.split('@')[1]}") # Print host only for security
    
    engine = create_async_engine(db_url, connect_args={"statement_cache_size": 0})
    
    try:
        async with engine.connect() as conn:
            result = await conn.execute(text("SELECT version();"))
            version = result.scalar()
            print(f"SUCCESS: Connected to: {version}")
    except Exception as e:
        print(f"FAILURE: Connection failed: {e}")
    finally:
        await engine.dispose()

if __name__ == "__main__":
    asyncio.run(test_connection())
