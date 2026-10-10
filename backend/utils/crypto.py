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

def decode_base64url(data: str) -> bytes:
    """Helper to decode base64url data with missing padding."""
    padding = '=' * (4 - len(data) % 4)
    return base64.urlsafe_b64decode(data + padding)

def extract_cose_public_key(public_key_str: str) -> bytes:
    """
    Extracts raw COSE public key bytes from:
    1. Base64url-encoded attestationObject
    2. Base64url-encoded COSE public key
    3. Raw bytes fallback
    """
    raw = decode_base64url(public_key_str)
    try:
        from webauthn.helpers import parse_attestation_object
        att = parse_attestation_object(raw)
        if att.auth_data and att.auth_data.attested_credential_data:
            return att.auth_data.attested_credential_data.credential_public_key
    except Exception:
        pass

    try:
        from webauthn.helpers import decode_credential_public_key
        decode_credential_public_key(raw)
        return raw
    except Exception:
        pass

    return raw

def verify_hardware_signature(
    public_key_str: str,
    client_data_json_b64: str,
    authenticator_data_b64: str,
    signature_b64: str,
    expected_challenge: str
) -> bool:
    """
    Mathematically verifies WebAuthn hardware biometric assertion:
    1. Validates clientDataJSON challenge against the expected challenge.
    2. Validates authenticatorData flags (User Present + User Verified via Biometrics/PIN).
    3. Computes canonical signature base: authenticatorData + SHA-256(clientDataJSON).
    4. Extracts the COSE public key from the ticket's bound credential.
    5. Mathematically verifies cryptographic signature (ECDSA/RSA/Ed25519) against the public key.
    """
    from webauthn.helpers import (
        decode_credential_public_key,
        decoded_public_key_to_cryptography,
        verify_signature,
        parse_authenticator_data,
    )

    client_data_bytes = decode_base64url(client_data_json_b64)
    auth_data_bytes = decode_base64url(authenticator_data_b64)
    signature_bytes = decode_base64url(signature_b64)

    # 1. Challenge & client data checks
    client_data = json.loads(client_data_bytes.decode('utf-8'))

    def normalize(s: str) -> str:
        return s.replace('=', '').replace('-', '+').replace('_', '/')

    if normalize(client_data.get("challenge", "")) != normalize(expected_challenge):
        raise ValueError("WebAuthn challenge mismatch")

    # 2. Authenticator flags check
    auth_data = parse_authenticator_data(auth_data_bytes)
    if not auth_data.flags.up:
        raise ValueError("WebAuthn user presence (UP) flag not set")
    if not auth_data.flags.uv:
        raise ValueError("WebAuthn biometric user verification (UV) flag not set")

    # 3. Signature verification base: authenticatorData || SHA-256(clientDataJSON)
    client_data_hash = hashlib.sha256(client_data_bytes).digest()
    data_to_verify = auth_data_bytes + client_data_hash

    # 4. Public key resolution & mathematical verification
    cose_bytes = extract_cose_public_key(public_key_str)
    decoded_cose = decode_credential_public_key(cose_bytes)
    crypto_pk = decoded_public_key_to_cryptography(decoded_cose)

    verify_signature(
        public_key=crypto_pk,
        signature_alg=decoded_cose.alg,
        signature=signature_bytes,
        data=data_to_verify,
    )
    return True

