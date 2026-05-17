import asyncio
import pyotp
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from database import AsyncSessionLocal
from models import User

async def main():
    async with AsyncSessionLocal() as db:
        result = await db.execute(select(User).where(User.email == "agent@example.com"))
        user = result.scalar_one_or_none()
        
        if not user:
            print("User not found!")
            return
            
        secret = pyotp.random_base32()
        user.mfa_secret = secret
        await db.commit()
        
        print(f"SUCCESS: MFA Secret for agent@example.com is: {secret}")

if __name__ == "__main__":
    asyncio.run(main())
