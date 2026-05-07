import React, { useState } from 'react';
import * as api from '../api';

const Login = ({ onLoginSuccess }) => {
  const [email, setEmail] = useState('usher@nexus.com');
  const [password, setPassword] = useState('password123');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      const data = await api.login(email, password);
      onLoginSuccess(data.access_token);
    } catch (err) {
      console.error('Login failed:', err);
      setError('Invalid credentials or network error.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{
      height: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      background: '#050505',
      color: '#fff',
      padding: '20px'
    }}>
      <div style={{
        width: '100%',
        maxWidth: '360px',
        padding: '30px',
        background: 'rgba(255,255,255,0.03)',
        border: '1px solid rgba(0,255,136,0.2)',
        borderRadius: '16px',
        boxShadow: '0 0 40px rgba(0,255,136,0.05)'
      }}>
        <div style={{ textAlign: 'center', marginBottom: '30px' }}>
          <div style={{ 
            fontSize: '10px', 
            color: '#00ff88', 
            letterSpacing: '4px', 
            textTransform: 'uppercase',
            marginBottom: '8px'
          }}>Nexus Protocol</div>
          <h1 style={{ fontSize: '24px', fontWeight: '800' }}>Gate Scanner</h1>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div>
            <label style={{ fontSize: '11px', color: 'rgba(255,255,255,0.4)', display: 'block', marginBottom: '8px' }}>STAFF EMAIL</label>
            <input 
              type="email" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              style={{
                width: '100%',
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '8px',
                padding: '12px',
                color: '#fff',
                fontSize: '14px',
                outline: 'none'
              }}
            />
          </div>
          <div>
            <label style={{ fontSize: '11px', color: 'rgba(255,255,255,0.4)', display: 'block', marginBottom: '8px' }}>ACCESS KEY</label>
            <input 
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              style={{
                width: '100%',
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '8px',
                padding: '12px',
                color: '#fff',
                fontSize: '14px',
                outline: 'none'
              }}
            />
          </div>

          {error && <div style={{ color: '#ff2244', fontSize: '12px' }}>{error}</div>}

          <button 
            disabled={isLoading}
            style={{
              marginTop: '10px',
              background: '#00ff88',
              color: '#000',
              border: 'none',
              borderRadius: '8px',
              padding: '14px',
              fontSize: '14px',
              fontWeight: '700',
              cursor: 'pointer',
              opacity: isLoading ? 0.6 : 1
            }}
          >
            {isLoading ? 'AUTHENTICATING...' : 'AUTHORIZE ACCESS'}
          </button>
        </form>
      </div>
      
      <div style={{ marginTop: '40px', fontSize: '10px', color: 'rgba(255,255,255,0.2)' }}>
        SECURE TERMINAL — AUTHORIZED PERSONNEL ONLY
      </div>
    </div>
  );
};

export default Login;
