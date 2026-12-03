import { createContext, useContext, useState, useEffect } from 'react';
import authService from '../services/authService';

const AuthContext = createContext(null);

const extractUser = (payload) => {
  if (!payload) return null;
  if (payload.data?.user) return payload.data.user;
  if (payload.user) return payload.user;
  if (payload.data && typeof payload.data === 'object' && 'role' in payload.data) {
    return payload.data;
  }
  if (typeof payload === 'object' && 'role' in payload) {
    return payload;
  }
  return null;
};

const extractToken = (payload) => {
  if (!payload) return null;
  return payload.data?.token || payload.token || null;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const res = await authService.getMe();
        const userData = extractUser(res);
        if (userData) {
          setUser(userData);
          localStorage.setItem('user', JSON.stringify(userData));
        } else {
          authService.logout();
          setUser(null);
        }
      } catch {
        authService.logout();
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    checkAuth();
  }, []);

  const login = async (credentials) => {
    const normalizedCredentials = {
      identifier: credentials?.identifier ?? credentials?.email ?? '',
      password: credentials?.password ?? '',
    };

    const res = await authService.login(normalizedCredentials);
    const token = extractToken(res);
    if (token) {
      localStorage.setItem('token', token);
    }

    const userData = extractUser(res);
    if (userData) {
      setUser(userData);
      localStorage.setItem('user', JSON.stringify(userData));
    }
    return userData;
  };

  const register = async (userData) => {
    return await authService.register(userData);
  };

  const logout = () => {
    authService.logout();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
