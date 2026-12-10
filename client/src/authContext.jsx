import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem('token');
    console.log('[Auth] refreshUser - token encontrado:', token ? 'SIM' : 'NÃO');
    
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const { user: userData } = await api.me();
      console.log('[Auth] Usuário autenticado:', userData);
      setUser(userData);
    } catch (error) {
      console.error('[Auth] refreshUser falhou:', error);
      localStorage.removeItem('token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    console.log('[Auth] AuthProvider montado - iniciando refreshUser');
    refreshUser();
  }, [refreshUser]);

  const login = async (email, password) => {
    console.log('[Auth] Iniciando login para:', email);
    const { access_token: token, user: userData } = await api.login(email, password);
    console.log('[Auth] Login resposta - token:', token ? 'SIM' : 'NÃO', '| user:', userData);
    api.setToken(token);
    setUser(userData);
    console.log('[Auth] Token salvo no localStorage:', localStorage.getItem('token') ? 'SIM' : 'NÃO');
    return userData;
  };

  const logout = () => {
    console.log('[Auth] Logout');
    api.setToken(null);
    setUser(null);
  };

  const register = async (userData) => {
    return api.register(userData);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, register, loading, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}