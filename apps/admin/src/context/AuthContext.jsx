import { createContext, useContext, useState, useEffect } from 'react';
import api from '../utils/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem('nexus_token');
      if (token) {
        try {
          const response = await api.get('/auth/me');
          setUser(response.data);
        } catch (error) {
          if (error.response && error.response.status === 401) {
            localStorage.removeItem('nexus_token');
            setUser(null);
          }
          // On network errors, we keep the user state as is (or null if not yet set)
          // but don't clear the token aggressively.
        }
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  const login = async (email, password) => {
    const formData = new FormData();
    formData.append('username', email);
    formData.append('password', password);

    const response = await api.post('/auth/login', formData, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    });
    
    const { access_token } = response.data;
    localStorage.setItem('nexus_token', access_token);
    
    const userResponse = await api.get('/auth/me');
    setUser(userResponse.data);
    return userResponse.data;
  };

  const register = async (email, password, fullName, role) => {
    const response = await api.post('/auth/register', {
      email,
      password,
      full_name: fullName,
      role
    });
    return response.data;
  };

  const logout = () => {
    localStorage.removeItem('nexus_token');
    setUser(null);
  };

  const mfaVerify = async (code) => {
    const response = await api.post('/auth/mfa/verify', null, {
      params: { code }
    });
    const { access_token } = response.data;
    localStorage.setItem('nexus_token', access_token);
    
    // Refresh user info with the new token
    const userResponse = await api.get('/auth/me');
    setUser(userResponse.data);
    return userResponse.data;
  };


  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, mfaVerify }}>

      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
