/**
 * WebAuthn / RSA Hardware Binding Utilities
 */

// Helper to convert base64url to Uint8Array
function base64urlToUint8Array(base64url) {
  const padding = '='.repeat((4 - base64url.length % 4) % 4);
  const base64 = (base64url + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

// Helper to convert ArrayBuffer to base64url
function arrayBufferToBase64url(buffer) {
  const binary = String.fromCharCode(...new Uint8Array(buffer));
  return window.btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

/**
 * Register a new hardware key (RSA/ECDSA) on the device
 */
export async function registerHardwareKey(user) {
  const challenge = new Uint8Array(32);
  window.crypto.getRandomValues(challenge);

  const createOptions = {
    publicKey: {
      challenge: challenge,
      rp: {
        name: "KIAMA Ticketing Protocol",
        id: window.location.hostname
      },
      user: {
        id: base64urlToUint8Array(btoa(user.email).slice(0, 16)),
        name: user.email,
        displayName: user.full_name || user.email
      },
      pubKeyCredParams: [
        { alg: -7, type: "public-key" },   // ES256 (ECDSA)
        { alg: -257, type: "public-key" } // RS256 (RSA)
      ],
      timeout: 60000,
      attestation: "direct",
      authenticatorSelection: {
        authenticatorAttachment: "platform", // Pin strictly to this physical device hardware
        residentKey: "preferred",
        userVerification: "required" // Force Fingerprint/FaceID
      }
    }
  };

  const credential = await navigator.credentials.create(createOptions);
  
  // Extract Public Key (Simplified for demo storage)
  // In a real app, we'd send the whole attestationObject to the server to parse
  const attestationObject = credential.response.attestationObject;
  
  return {
    credential_id: credential.id,
    public_key: arrayBufferToBase64url(attestationObject), // Sending raw attestation for storage
    rawId: arrayBufferToBase64url(credential.rawId)
  };
}

/**
 * Authenticate using the hardware key (Sign a challenge)
 */
export async function signChallenge(credentialId, challengeStr) {
  const challenge = base64urlToUint8Array(challengeStr);

  const getOptions = {
    publicKey: {
      challenge: challenge,
      timeout: 60000,
      userVerification: "required",
      allowCredentials: [{
        id: base64urlToUint8Array(credentialId),
        type: "public-key"
      }]
    }
  };

  const assertion = await navigator.credentials.get(getOptions);

  return {
    challenge: challengeStr,
    signature: arrayBufferToBase64url(assertion.response.signature),
    client_data_json: arrayBufferToBase64url(assertion.response.clientDataJSON),
    authenticator_data: arrayBufferToBase64url(assertion.response.authenticatorData)
  };
}
