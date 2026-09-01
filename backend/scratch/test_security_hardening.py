import os
import sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# Set SQLite database for testing before loading backend app
os.environ["DATABASE_URL"] = "sqlite+aiosqlite:///./test_security.db"

import asyncio
from fastapi.testclient import TestClient
from database import AsyncSessionLocal, engine, Base
from models import User, Event, TicketTier, UserRole, TicketStatus
from main import app
from datetime import datetime, timedelta

def run_all_security_tests():
    print("========================================")
    print("STARTING SECURITY & RATE LIMITING TESTS")
    print("========================================")

    # Prepare database tables
    async def init_db():
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
            try:
                from sqlalchemy import text
                await conn.execute(text("ALTER TABLE tickets ADD COLUMN row_signature VARCHAR;"))
            except Exception:
                pass
    asyncio.run(init_db())

    client = TestClient(app)

    # Test 1: Security Headers Verification
    print("\n[TEST 1] Testing HTTP Security Headers on GET / ...")
    resp = client.get("/")
    assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
    
    expected_headers = {
        "x-content-type-options": "nosniff",
        "x-frame-options": "DENY",
        "x-xss-protection": "1; mode=block",
        "strict-transport-security": "max-age=31536000; includeSubDomains",
        "referrer-policy": "strict-origin-when-cross-origin"
    }
    for header, expected_val in expected_headers.items():
        actual_val = resp.headers.get(header)
        assert actual_val == expected_val, f"Header {header} mismatch: got '{actual_val}', expected '{expected_val}'"
    print("  -> PASS: All security headers present and correctly configured.")

    # Test 2: Rate Limiting on /api/auth/login (Limit: 5/minute)
    print("\n[TEST 2] Testing Rate Limiter on POST /api/auth/login (Limit: 5/min) ...")
    rate_limited = False
    for i in range(1, 8):
        r = client.post("/api/auth/login", data={"username": f"user{i}@test.com", "password": "wrongpassword"})
        print(f"  Attempt {i}: HTTP Status {r.status_code}")
        if r.status_code == 429:
            rate_limited = True
            print(f"  -> PASS: Rate limit successfully triggered at attempt {i} with HTTP 429 Too Many Requests!")
            break
    assert rate_limited, "Rate limiter failed to trigger 429 after exceeding threshold!"

    # Test 3: Concurrency / Atomic Overselling Prevention
    print("\n[TEST 3] Testing Atomic Reservation & Overselling Prevention on /api/marketplace/purchase/{tier_id} ...")
    async def prepare_db_data():
        async with AsyncSessionLocal() as db:
            from routers.auth import get_password_hash
            hashed_pw = await get_password_hash("password123")
            test_user = User(
                email=f"buyer_{int(datetime.utcnow().timestamp())}@example.com",
                hashed_password=hashed_pw,
                full_name="Test Buyer",
                role=UserRole.BUYER
            )
            db.add(test_user)
            await db.flush()

            test_event = Event(
                title="Exclusive VIP Gala",
                description="Limited seats",
                date=datetime.utcnow() + timedelta(days=1),
                venue="Arena",
                category="Music",
                organizer_id=test_user.id
            )
            db.add(test_event)
            await db.flush()

            limited_tier = TicketTier(
                event_id=test_event.id,
                name="Single Last Seat",
                price=50.0,
                capacity=1,
                sold_count=0
            )
            db.add(limited_tier)
            await db.commit()
            return test_user.email, limited_tier.id

    user_email, tier_id = asyncio.run(prepare_db_data())

    # Generate auth token
    from routers.auth import create_access_token
    token = create_access_token(data={"sub": user_email, "role": "buyer"})
    auth_headers = {"Authorization": f"Bearer {token}"}

    # Attempt 1: Purchase the 1 available ticket
    r1 = client.post(
        f"/api/marketplace/purchase/{tier_id}",
        json={"phone_number": "254700000000"},
        headers=auth_headers
    )
    assert r1.status_code == 200, f"First purchase should succeed: {r1.text}"
    print("  -> First ticket purchase succeeded (sold_count is now 1 of 1).")

    # Attempt 2: Purchase beyond capacity (sold_count == capacity == 1)
    r2 = client.post(
        f"/api/marketplace/purchase/{tier_id}",
        json={"phone_number": "254700000000"},
        headers=auth_headers
    )
    assert r2.status_code == 400, f"Second purchase must be rejected with 400: {r2.text}"
    assert "sold out" in r2.json().get("detail", "").lower(), f"Expected 'sold out' detail, got: {r2.text}"
    print("  -> PASS: Atomic reservation correctly rejected overselling attempt with HTTP 400 ('Ticket tier sold out').")

    print("\n========================================")
    print("ALL SECURITY & RATE LIMIT TESTS PASSED!")
    print("========================================")

if __name__ == "__main__":
    run_all_security_tests()
