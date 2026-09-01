import os
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import DeclarativeBase
from dotenv import load_dotenv

load_dotenv()

# Use SQLite for development, or Supabase PostgreSQL for production
# For Supabase, use the connection string with the 'postgresql+asyncpg://' prefix
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite+aiosqlite:///./kiama_secure.db")
if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql+asyncpg://", 1)
elif DATABASE_URL.startswith("postgresql://"):
    DATABASE_URL = DATABASE_URL.replace("postgresql://", "postgresql+asyncpg://", 1)

engine = create_async_engine(
    DATABASE_URL,
    echo=(os.getenv("SQL_ECHO", "false").lower() == "true"),
    future=True,
    # Connect args: 
    # - SQLite: needs check_same_thread: False
    # - Supabase/Postgres: needs statement_cache_size: 0 for PgBouncer compatibility
    connect_args=(
        {"check_same_thread": False} 
        if DATABASE_URL and "sqlite" in DATABASE_URL 
        else {"statement_cache_size": 0}
    )
)

AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
)

class Base(DeclarativeBase):
    pass

async def get_db():
    async with AsyncSessionLocal() as session:
        try:
            yield session
        finally:
            await session.close()
