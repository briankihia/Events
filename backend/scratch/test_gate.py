import time
import hashlib
import base64
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives import serialization

def generate_test_keys():
    # Generate private key
    private_key = ec.generate_private_key(ec.SECP256K1())
    
    # Get public key in SEC1 hex format
    public_key = private_key.public_key()
    public_key_hex = public_key.public_bytes(
        encoding=serialization.Encoding.X962,
        format=serialization.PublicFormat.CompressedPoint
    ).hex()
    
    return private_key, public_key_hex

def sign_payload(private_key, ticket_id, user_id, timestamp, nonce):
    data_to_sign = f"{ticket_id}:{user_id}:{timestamp}:{nonce}"
    signature = private_key.sign(
        data_to_sign.encode('utf-8'),
        ec.ECDSA(hashes.SHA256())
    )
    return signature.hex()

if __name__ == "__main__":
    priv, pub_hex = generate_test_keys()
    print(f"Public Key (Hex): {pub_hex}")
    
    ticket_id = 1
    user_id = 101
    timestamp = int(time.time())
    nonce = "test-nonce-123"
    
    sig_hex = sign_payload(priv, ticket_id, user_id, timestamp, nonce)
    print(f"Signature (Hex): {sig_hex}")
    
    print("\nTest Payload for /api/v1/gate/validate:")
    print({
        "ticket_id": ticket_id,
        "user_id": user_id,
        "timestamp": timestamp,
        "nonce": nonce,
        "signature": sig_hex,
        "gate_id": "GATE-01"
    })
