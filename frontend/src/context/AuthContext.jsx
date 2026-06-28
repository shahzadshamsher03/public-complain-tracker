/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('user');
    return stored ? JSON.parse(stored) : null;
  });
  const [loading, setLoading] = useState(true);
  const [pendingEmail, setPendingEmail] = useState('');
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (user && token) {
      const socketUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace('/api', '');
      const newSocket = io(socketUrl, {
        auth: { token },
      });
      setTimeout(() => setSocket(newSocket), 0);
      return () => {
        newSocket.disconnect();
      };
    } else {
      setTimeout(() => setSocket(null), 0);
    }
  }, [user]);

  const persistAuth = useCallback((userData, token) => {
    setUser(userData);
    localStorage.setItem('user', JSON.stringify(userData));
    if (token) localStorage.setItem('token', token);
  }, []);

  const clearAuth = useCallback(() => {
    setUser(null);
    localStorage.removeItem('user');
    localStorage.removeItem('token');
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      setTimeout(() => setLoading(false), 0);
      return;
    }

    api
      .get('/auth/me')
      .then((res) => {
        const userData = res.data.data.user;
        persistAuth(userData, token);
      })
      .catch(() => clearAuth())
      .finally(() => setLoading(false));
  }, [clearAuth, persistAuth]);

  const login = async (identifier, password) => {
    const { data } = await api.post('/auth/login', { identifier, password });
    persistAuth(data.data.user, data.data.token);
    return data.data;
  };

  const register = async (formData) => {
    const { data } = await api.post('/auth/register', formData);
    persistAuth(data.data.user, data.data.token);
    return data.data;
  };

  const verifyOtp = async (email, otp) => {
    const { data } = await api.post('/auth/verify-email', { email, otp });
    persistAuth(data.data.user, data.data.token);
    setPendingEmail('');
    return data.data;
  };

  const resendOtp = async (email) => {
    const { data } = await api.post('/auth/resend-otp', { email });
    return data;
  };

  const forgotPassword = async (email) => {
    const { data } = await api.post('/auth/forgot-password', { email });
    setPendingEmail(email);
    return data;
  };

  const resetPassword = async (email, otp, newPassword) => {
    const { data } = await api.post('/auth/reset-password', { email, otp, newPassword });
    setPendingEmail('');
    return data;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      clearAuth();
    }
  };

  const changePassword = async (newPassword) => {
    const { data } = await api.patch('/auth/change-password', { newPassword });
    return data;
  };

  const sendChangePasswordOtp = async () => {
    const { data } = await api.post('/auth/change-password/send-otp');
    return data;
  };

  const verifyAndChangePassword = async (otp, newPassword) => {
    const { data } = await api.post('/auth/change-password/verify', { otp, newPassword });
    clearAuth();
    return data;
  };

  const updateProfile = async (fullName, mobile) => {
    const { data } = await api.patch('/auth/profile', { fullName, mobile });
    persistAuth(data.data.user, localStorage.getItem('token'));
    return data.data.user;
  };

  const refreshUser = async () => {
    const { data } = await api.get('/auth/me');
    persistAuth(data.data.user, localStorage.getItem('token'));
    return data.data.user;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        pendingEmail,
        setPendingEmail,
        login,
        register,
        verifyOtp,
        resendOtp,
        forgotPassword,
        resetPassword,
        changePassword,
        sendChangePasswordOtp,
        verifyAndChangePassword,
        updateProfile,
        refreshUser,
        logout,
        isAuthenticated: !!user,
        isAdmin: user?.role === 'admin',
        socket,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
