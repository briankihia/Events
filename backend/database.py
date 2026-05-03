import os
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import DeclarativeBase
from dotenv import load_dotenv

load_dotenv()

# Use SQLite for development, or Supabase PostgreSQL for production
# For Supabase, use the connection string with the 'postgresql+asyncpg://' prefix
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite+aiosqlite:///./nexus_secure.db")

engine = create_async_engine(
    DATABASE_URL,
    echo=True,
    future=True,
    # Connect args for SQLite to handle concurrent requests better
    connect_args={"check_same_thread": False} if DATABASE_URL and "sqlite" in DATABASE_URL else {}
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
