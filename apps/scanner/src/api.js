const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';
const API_BASE_URL = API_URL.replace(/\/api$/, '');

export async function login(email, password) {
  const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ username: email, password: password })
  });
  
  if (!response.ok) throw new Error('Login failed');
  return response.json();
}

export async function fetchManifest(eventId, token) {
  const response = await fetch(`${API_BASE_URL}/api/v1/gate/sync/${eventId}`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  
  if (!response.ok) throw new Error('Manifest sync failed');
  return response.json();
}

export async function validateTicket(data, token) {
  const response = await fetch(`${API_BASE_URL}/api/v1/gate/validate`, {
    method: 'POST',
    headers: { 
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify(data)
  });
  
  const result = await response.json();
  if (!response.ok) {
    throw { 
      status: response.status, 
      detail: result.detail || 'Validation failed' 
    };
  }
  return result;
}
export async function handshake(token) {
  const response = await fetch(`${API_BASE_URL}/api/v1/gate/handshake`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  if (!response.ok) throw new Error('Handshake failed');
  return response.json();
}
