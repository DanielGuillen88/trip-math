import { createContext, useContext, useState, useEffect } from 'react';
import { apiRequest } from '../services/api.js';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadSession = async () => {
      const token = localStorage.getItem('tripmath_token');
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const userData = await apiRequest('/auth/me');
        setUser(userData);
      } catch {
        localStorage.removeItem('tripmath_token');
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    loadSession();
  }, []);

  const login = async (credentials) => {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: credentials,
    });
    localStorage.setItem('tripmath_token', data.token);
    setUser(data);
    return data;
  };

  const register = async (formData) => {
    const data = await apiRequest('/auth/register', {
      method: 'POST',
      body: formData,
    });
    localStorage.setItem('tripmath_token', data.token);
    setUser(data);
    return data;
  };

  const logout = () => {
    localStorage.removeItem('tripmath_token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);