import os
import sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

os.environ["DATABASE_URL"] = "sqlite+aiosqlite:///./test_security.db"

import asyncio
import json
import base64
import hashlib
import cbor2
from datetime import datetime, timedelta
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives import hashes
from fastapi.testclient import TestClient

from database import AsyncSessionLocal, engine, Base
from models import User, Event, TicketTier, Ticket, UserRole, TicketStatus
from main import app
from routers.auth import create_access_token, get_password_hash

def run_webauthn_tests():
    print("==================================================")
    print("STARTING WEBAUTHN HARDWARE BINDING & MATH TESTS")
    print("==================================================")

    # 1. Setup Database with a test buyer and a ticket
    async def setup_data():
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)

        async with AsyncSessionLocal() as db:
            hashed_pw = await get_password_hash("password123")
            ts = int(datetime.utcnow().timestamp())
            buyer = User(
                email=f"buyer_{ts}@example.com",
                hashed_password=hashed_pw,
                full_name="Verified Phone Owner",
                role=UserRole.BUYER
            )
            db.add(buyer)
            await db.flush()

            event = Event(
                title="Strict Biometric Event",
                description="Hardware Pinning Required",
                date=datetime.utcnow() + timedelta(days=2),
                venue="Secured Stadium",
                category="Conference",
                organizer_id=buyer.id
            )
            db.add(event)
            await db.flush()

            tier = TicketTier(
                event_id=event.id,
                name="Hardware Secured VIP",
                price=100.0,
                capacity=10,
                sold_count=1
            )
            db.add(tier)
            await db.flush()

            ticket = Ticket(
                event_id=event.id,
                tier_id=tier.id,
                owner_id=buyer.id,
                status=TicketStatus.UNASSIGNED,
                transfer_count=0
            )
            db.add(ticket)
            await db.flush()
            ticket.row_signature = ticket.calculate_signature()
            await db.commit()
            return buyer.email, ticket.id

    buyer_email, ticket_id = asyncio.run(setup_data())
    client = TestClient(app)
    auth_headers = {"Authorization": f"Bearer {create_access_token(data={'sub': buyer_email, 'role': 'buyer'})}"}

    # Generate Phone A's hardware private key & COSE public key
    device_a_priv = ec.generate_private_key(ec.SECP256R1())
    device_a_pub_numbers = device_a_priv.public_key().public_numbers()
    device_a_cose = cbor2.dumps({
        1: 2,   # EC2
        3: -7,  # ES256
        -1: 1,  # P-256
        -2: device_a_pub_numbers.x.to_bytes(32, 'big'),
        -3: device_a_pub_numbers.y.to_bytes(32, 'big'),
    })
    device_a_pub_b64 = base64.urlsafe_b64encode(device_a_cose).decode().rstrip('=')
    device_a_cred_id = "cred_phone_device_alpha_1"

    # [TEST 1] Device Binding to Ticket
    print("\n[TEST 1] Testing Hardware Binding of Ticket to Phone A...")
    bind_resp = client.post(
        f"/api/tickets/{ticket_id}/bind",
        json={
            "credential_id": device_a_cred_id,
            "public_key": device_a_pub_b64,
            "biometric_hash": "BIO-P256-SECURE-ENCLAVE"
        },
        headers=auth_headers
    )
    assert bind_resp.status_code == 200, f"Bind failed: {bind_resp.text}"
    assert bind_resp.json()["credential_id"] == device_a_cred_id
    print("  -> PASS: Ticket successfully bound to Phone A hardware key.")

    # [TEST 2] Challenge Generation
    print("\n[TEST 2] Testing One-Time Cryptographic Challenge Generation...")
    chal_resp = client.get(f"/api/tickets/{ticket_id}/challenge", headers=auth_headers)
    assert chal_resp.status_code == 200
    server_challenge = chal_resp.json()["challenge"]
    assert len(server_challenge) >= 32
    print(f"  -> PASS: Server issued 32-byte cryptographic challenge: {server_challenge[:16]}...")

    # [TEST 3] Legitimate Phone A Unlocks Ticket with Biometrics
    print("\n[TEST 3] Testing Legitimate Device A Hardware Assertion & Unlock...")
    rp_id_hash = hashlib.sha256(b"localhost").digest()
    auth_data = rp_id_hash + bytes([0x05]) + (1).to_bytes(4, 'big') # flags 0x05 = UP (1) + UV (4, Biometrics)
    auth_data_b64 = base64.urlsafe_b64encode(auth_data).decode().rstrip('=')

    client_data_dict = {
        "type": "webauthn.get",
        "challenge": server_challenge,
        "origin": "http://localhost:5173"
    }
    client_data_bytes = json.dumps(client_data_dict).encode('utf-8')
    client_data_b64 = base64.urlsafe_b64encode(client_data_bytes).decode().rstrip('=')

    # Construct signature base
    client_data_hash = hashlib.sha256(client_data_bytes).digest()
    data_to_sign = auth_data + client_data_hash
    device_a_sig = device_a_priv.sign(data_to_sign, ec.ECDSA(hashes.SHA256()))
    device_a_sig_b64 = base64.urlsafe_b64encode(device_a_sig).decode().rstrip('=')

    gen_resp = client.post(
        f"/api/tickets/{ticket_id}/generate-qr",
        json={
            "challenge": server_challenge,
            "signature": device_a_sig_b64,
            "client_data_json": client_data_b64,
            "authenticator_data": auth_data_b64
        },
        headers=auth_headers
    )
    assert gen_resp.status_code == 200, f"Unlock should succeed: {gen_resp.text}"
    qr_data = json.loads(gen_resp.json()["qr_code_data"])
    assert "signature" in qr_data
    assert qr_data["ticket_id"] == ticket_id
    print("  -> PASS: Mathematical signature verified! Dynamic QR Seal successfully generated.")

    # [TEST 4] ATTACK 1: Device B (Another Phone) Attempts to Unlock Ticket
    print("\n[TEST 4] ATTACK SIMULATION 1: Device B attempts to unlock Device A's ticket...")
    device_b_priv = ec.generate_private_key(ec.SECP256R1())
    device_b_sig = device_b_priv.sign(data_to_sign, ec.ECDSA(hashes.SHA256()))
    device_b_sig_b64 = base64.urlsafe_b64encode(device_b_sig).decode().rstrip('=')

    attack1_resp = client.post(
        f"/api/tickets/{ticket_id}/generate-qr",
        json={
            "challenge": server_challenge,
            "signature": device_b_sig_b64,
            "client_data_json": client_data_b64,
            "authenticator_data": auth_data_b64
        },
        headers=auth_headers
    )
    assert attack1_resp.status_code == 403, f"Device B must be rejected with 403, got: {attack1_resp.status_code}"
    print(f"  -> PASS: Rejection confirmed! HTTP 403: {attack1_resp.json()['detail']}")

    # [TEST 5] ATTACK 2: Replay / Challenge Mismatch Attack
    print("\n[TEST 5] ATTACK SIMULATION 2: Attacker alters challenge or presents mismatched challenge...")
    bad_client_data = json.dumps({"type": "webauthn.get", "challenge": "stolen_or_modified_challenge"}).encode()
    bad_client_b64 = base64.urlsafe_b64encode(bad_client_data).decode().rstrip('=')
    bad_sig = device_a_priv.sign(auth_data + hashlib.sha256(bad_client_data).digest(), ec.ECDSA(hashes.SHA256()))

    attack2_resp = client.post(
        f"/api/tickets/{ticket_id}/generate-qr",
        json={
            "challenge": server_challenge,
            "signature": base64.urlsafe_b64encode(bad_sig).decode().rstrip('='),
            "client_data_json": bad_client_b64,
            "authenticator_data": auth_data_b64
        },
        headers=auth_headers
    )
    assert attack2_resp.status_code == 403
    print(f"  -> PASS: Challenge tampering rejected! HTTP 403: {attack2_resp.json()['detail']}")

    # [TEST 6] ATTACK 3: User Verification (UV / Biometric) Flag Missing
    print("\n[TEST 6] ATTACK SIMULATION 3: Request without biometric user verification (UV=0)...")
    auth_data_no_uv = rp_id_hash + bytes([0x01]) + (1).to_bytes(4, 'big') # Only UP (0x01), UV missing!
    auth_data_no_uv_b64 = base64.urlsafe_b64encode(auth_data_no_uv).decode().rstrip('=')
    sig_no_uv = device_a_priv.sign(auth_data_no_uv + client_data_hash, ec.ECDSA(hashes.SHA256()))

    attack3_resp = client.post(
        f"/api/tickets/{ticket_id}/generate-qr",
        json={
            "challenge": server_challenge,
            "signature": base64.urlsafe_b64encode(sig_no_uv).decode().rstrip('='),
            "client_data_json": client_data_b64,
            "authenticator_data": auth_data_no_uv_b64
        },
        headers=auth_headers
    )
    assert attack3_resp.status_code == 403
    print(f"  -> PASS: Missing biometric verification rejected! HTTP 403: {attack3_resp.json()['detail']}")

    print("\n==================================================")
    print("ALL WEBAUTHN HARDENING & SECURITY TESTS PASSED!")
    print("==================================================")

if __name__ == "__main__":
    run_webauthn_tests()
