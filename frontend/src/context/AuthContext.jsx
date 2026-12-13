
import { createContext, useContext, useState, useEffect } from 'react';
import authService from '../services/authService';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('user');

    if (!saved || saved === 'undefined') return null;

    try {
      return JSON.parse(saved);
    } catch {
      return null;
    }
  });

  const [loading, setLoading] = useState(true);

  // ======================================================
  // CEK TOKEN LOGIN SAAT APLIKASI DIBUKA
  // ======================================================

  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem('token');

      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const res = await authService.getMe();
        const userData = res?.user || res?.data || res;

        if (userData) {
          setUser(userData);
          localStorage.setItem('user', JSON.stringify(userData));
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

  // ======================================================
  // LOGIN EMAIL / NIM
  // ======================================================

  const login = async (credentials) => {
    const res = await authService.login(credentials);

    const token = res?.token || res?.data?.token;

    const userData =
      res?.user ||
      res?.data?.user ||
      res?.data ||
      res;

    if (token) {
      localStorage.setItem('token', token);
    }

    if (userData) {
      setUser(userData);
      localStorage.setItem('user', JSON.stringify(userData));
    }

    return userData;
  };

  // ======================================================
  // LOGIN GOOGLE
  // ======================================================

  const googleLogin = async (credential) => {
    const res = await authService.googleLogin(credential);

    const token = res?.token || res?.data?.token;

    const userData =
      res?.user ||
      res?.data?.user;

    if (!token || !userData) {
      throw new Error('Respons login Google tidak lengkap.');
    }

    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));

    setUser(userData);

    return userData;
  };

  // ======================================================
  // REGISTRASI
  // ======================================================

  const register = async (userData) => {
    return await authService.register(userData);
  };

  // ======================================================
  // LOGOUT
  // ======================================================

  const logout = () => {
    authService.logout();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        googleLogin,
        register,
        logout,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
