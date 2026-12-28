import { createContext, useContext, useState } from 'react';
import axiosClient from '../api/axiosClient';

const AuthContext = createContext(null);

function normalizeToken(token) {
  return typeof token === 'string'
    ? token.trim().replace(/^"|"$/g, '').replace(/^Bearer\s+/i, '').trim()
    : '';
}

function isValidToken(token) {
  const cleaned = normalizeToken(token);
  const lower = cleaned.toLowerCase();
  return cleaned !== '' && lower !== 'null' && lower !== 'undefined';
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const token = localStorage.getItem('flower_token');
    const saved = localStorage.getItem('flower_user');

    // Mất hoặc sai token thì xóa luôn user cũ để tránh trạng thái "đăng nhập ảo"
    if (!isValidToken(token) || !saved) {
      localStorage.removeItem('flower_token');
      localStorage.removeItem('flower_user');
      return null;
    }

    try {
      const parsed = JSON.parse(saved);
      if (!parsed || typeof parsed !== 'object') {
        localStorage.removeItem('flower_token');
        localStorage.removeItem('flower_user');
        return null;
      }
      return parsed;
    } catch {
      localStorage.removeItem('flower_token');
      localStorage.removeItem('flower_user');
      return null;
    }
  });

  const saveSession = (token, userData) => {
    const cleanToken = normalizeToken(token);

    if (!isValidToken(cleanToken) || !userData || typeof userData !== 'object') {
      throw new Error('Phản hồi đăng nhập không có token hợp lệ.');
    }

    localStorage.setItem('flower_token', cleanToken);
    localStorage.setItem('flower_user', JSON.stringify(userData));
    setUser(userData);
  };

  const updateUser = (partial) => {
    if (!partial || typeof partial !== 'object') return;
    setUser((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...partial };
      localStorage.setItem('flower_user', JSON.stringify(next));
      return next;
    });
  };

  const login = async (identifier, password) => {
    const res = await axiosClient.post('/auth/login', { identifier, password });
    saveSession(res.data?.token, res.data?.user);
    return res.data.user;
  };

  const register = async (payload) => {
    const res = await axiosClient.post('/auth/register', payload);
    saveSession(res.data?.token, res.data?.user);
    return res.data.user;
  };

  const logout = () => {
    localStorage.removeItem('flower_token');
    localStorage.removeItem('flower_user');
    setUser(null);
  };

  const role = String(user?.role || '').toUpperCase().replace(/^ROLE_/, '');
  const isStaff = role === 'ADMIN' || role === 'FLORIST';

  return (
    <AuthContext.Provider value={{ user, isStaff, login, register, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);