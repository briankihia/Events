import time
import base64
import os
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives import hashes
from cryptography.exceptions import InvalidSignature
import json

def verify_ecdsa_signature(public_key_hex: str, signature_hex: str, data: str) -> bool:
    """
    Verify an ECDSA signature using the SECP256K1 curve.
    """
    try:
        # Load public key from hex (SEC1 format)
        public_key_bytes = bytes.fromhex(public_key_hex)
        public_key = ec.EllipticCurvePublicKey.from_encoded_point(ec.SECP256K1(), public_key_bytes)
        
        # Load signature from hex (DER format)
        signature_bytes = bytes.fromhex(signature_hex)
        data_bytes = data.encode('utf-8')
        
        public_key.verify(
            signature_bytes,
            data_bytes,
            ec.ECDSA(hashes.SHA256())
        )
        return True
    except InvalidSignature:
        return False
    except Exception as e:
        print(f"Crypto Verification Error: {str(e)}")
        return False

def sign_ecdsa_signature(private_key_hex: str, data: str) -> str:
    """
    Sign data using ECDSA with SECP256K1 curve.
    """
    try:
        private_key_bytes = bytes.fromhex(private_key_hex)
        # Load private key from raw bytes (scalar)
        private_key = ec.derive_private_key(int.from_bytes(private_key_bytes, 'big'), ec.SECP256K1())
        
        data_bytes = data.encode('utf-8')
        signature = private_key.sign(
            data_bytes,
            ec.ECDSA(hashes.SHA256())
        )
        return signature.hex()
    except Exception as e:
        print(f"Crypto Signing Error: {str(e)}")
        return ""

def verify_qr_payload(payload: dict, signature: str, public_key: str) -> bool:
    """
    Verify the self-signed QR payload including timestamp and signature.
    Reject if older than 30 seconds to prevent replay attacks.
    """
    # 1. Replay Attack Protection: Check timestamp
    current_time = int(time.time())
    payload_time = payload.get("timestamp", 0)
    
    # Check if timestamp is older than 30 seconds
    if (current_time - payload_time) > 30:
        return False
    
    # Future-proofing: Also reject if timestamp is too far in the future
    if (payload_time - current_time) > 60:
        return False

    # 2. Canonical Data String: Ticket_ID, User_ID, Timestamp, Nonce
    # This must match exactly what the frontend signs
    data_parts = [
        str(payload.get("ticket_id", "")),
        str(payload.get("user_id", "")),
        str(payload.get("timestamp", "")),
        str(payload.get("nonce", ""))
    ]
    data_to_verify = ":".join(data_parts)
    
    # 3. Cryptographic Verification
    return verify_ecdsa_signature(public_key, signature, data_to_verify)

import hmac
import hashlib
from cryptography.fernet import Fernet

def get_fernet_key() -> bytes:
    secret_key = os.getenv("SECRET_KEY", "kiama-secure-default-fallback-secret-key-2024")
    key_hash = hashlib.sha256((secret_key + "_db_encryption_salt").encode('utf-8')).digest()
    return base64.urlsafe_b64encode(key_hash)

def encrypt_string(value: str) -> str:
    if not value:
        return value
    f = Fernet(get_fernet_key())
    return f.encrypt(value.encode('utf-8')).decode('utf-8')

def decrypt_string(value: str) -> str:
    if not value:
        return value
    f = Fernet(get_fernet_key())
    try:
        return f.decrypt(value.encode('utf-8')).decode('utf-8')
    except Exception as e:
        print(f"Decryption failed: {str(e)}")
        return value

def calculate_hmac_signature(data: str) -> str:
    secret_key = os.getenv("SECRET_KEY", "kiama-secure-default-fallback-secret-key-2024")
    hmac_key = hashlib.sha256((secret_key + "_row_signature_salt").encode('utf-8')).digest()
    return hmac.new(hmac_key, data.encode('utf-8'), hashlib.sha256).hexdigest()

