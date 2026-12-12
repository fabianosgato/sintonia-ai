import {createContext, useContext, useState, useEffect, useCallback} from 'react';
import {api} from './api';

const AuthContext = createContext(null);

export function AuthProvider({children}) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    const refreshUser = useCallback(async () => {
        const token = localStorage.getItem('token');
        console.log('[Auth] refreshUser - token encontrado:', token ? 'SIM' : 'NÃO', '| token preview:', token ? token.substring(0, 20) + '...' : 'null');

        if (!token) {
            console.log('[Auth] Sem token, definindo user=null');
            setUser(null);
            setLoading(false);
            return;
        }
        try {
            console.log('[Auth] Chamando api.me()...');
            const userData = await api.me();  // /api/auth/me retorna o user diretamente, não { user: ... }
            console.log('[Auth] Usuário autenticado com sucesso:', userData);
            setUser(userData);
        } catch (error) {
            console.error('[Auth] Erro no refreshUser:', error.message);
            // Não desloga automaticamente em erros de rede/servidor - pode ser temporário
            // Só remove token se for erro 401 (não autorizado)
            const isAuthError = error.message?.includes('401') || error.message?.includes('Credenciais inválidas');
            if (isAuthError) {
                console.log('[Auth] Token inválido (401), removendo do localStorage');
                localStorage.removeItem('token');
                setUser(null);
            } else {
                console.warn('[Auth] refreshUser falhou (mantendo token):', error.message);
                // Mantém o token e user anterior se houver, só marca loading=false
            }
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        refreshUser();
    }, [refreshUser]);

    const login = async (email, password) => {
        console.log('[Auth] Iniciando login para:', email);
        const {access_token: token, user: userData} = await api.login(email, password);
        console.log('[Auth] Login resposta - token:', token ? 'SIM' : 'NÃO', '| user:', userData);
        api.setToken(token);
        setUser(userData);
        console.log('[Auth] Token salvo no localStorage:', localStorage.getItem('token') ? 'SIM' : 'NÃO', '| preview:', token ? token.substring(0, 20) + '...' : 'null');
        return userData;
    };

    const logout = () => {
        console.log('[Auth] Logout');
        api.setToken(null);
        setUser(null);
        // Limpar session_id do chat ao fazer logout
        if (typeof window !== 'undefined') {
            localStorage.removeItem('chat_session_id');
        }
    };

    const register = async (userData) => {
        return api.register(userData);
    };

    return (
        <AuthContext.Provider value={{user, login, logout, register, loading, refreshUser}}>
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