import React, { createContext, useContext, useState, useEffect } from 'react';
import { SuperAdminUser, PermissionKey } from '../types';
import api from '../services/api';

interface AuthContextType {
  user: SuperAdminUser | null;
  token: string | null;
  isLoading: boolean;
  login: (token: string, user: SuperAdminUser) => void;
  logout: () => void;
  hasPermission: (key: PermissionKey) => boolean;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<SuperAdminUser | null>(() => {
    const saved = localStorage.getItem('maintainx_super_admin_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem('maintainx_super_admin_token');
  });
  const [isLoading, setIsLoading] = useState<boolean>(() => Boolean(localStorage.getItem('maintainx_super_admin_token')));

  const refreshProfile = async () => {
    try {
      if (!token) return;
      const res = await api.get('/me');
      if (res.data.success && res.data.admin) {
        setUser(res.data.admin);
        localStorage.setItem('maintainx_super_admin_user', JSON.stringify(res.data.admin));
      }
    } catch (err: any) {
      console.error('Failed to refresh profile:', err);
      const status = err?.response?.status;
      if (status === 401 || status === 403 || !user) {
        logout();
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const handleUnauthorized = () => logout();
    window.addEventListener('maintainx-super-admin-unauthorized', handleUnauthorized);
    return () => window.removeEventListener('maintainx-super-admin-unauthorized', handleUnauthorized);
  }, []);

  useEffect(() => {
    if (token) {
      refreshProfile();
    } else {
      setIsLoading(false);
    }
  }, [token]);

  const login = (newToken: string, newUser: SuperAdminUser) => {
    setToken(newToken);
    setUser(newUser);
    localStorage.setItem('maintainx_super_admin_token', newToken);
    localStorage.setItem('maintainx_super_admin_user', JSON.stringify(newUser));
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('maintainx_super_admin_token');
    localStorage.removeItem('maintainx_super_admin_user');
  };

  const hasPermission = (key: PermissionKey): boolean => {
    if (!user) return false;
    if (user.role === 'SUPER_ADMIN') return true;
    return Array.isArray(user.permissions) && user.permissions.includes(key);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        login,
        logout,
        hasPermission,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
};
