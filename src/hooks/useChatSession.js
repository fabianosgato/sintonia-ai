import {useState, useEffect, useCallback} from 'react';

const STORAGE_KEY = 'chat_session_id';

/**
 * Hook para gerenciar persistência do session_id no localStorage
 * Permite que a conversa não se perca ao recarregar a página (F5)
 */
export function useChatSession() {
    // Ler do localStorage na inicialização (lazy initialization)
    const [sessionId, setSessionId] = useState(() => {
        if (typeof window !== 'undefined') {
            return localStorage.getItem(STORAGE_KEY);
        }
        return null;
    });

    // Persistir no localStorage quando mudar
    useEffect(() => {
        if (sessionId) {
            localStorage.setItem(STORAGE_KEY, sessionId);
        } else {
            localStorage.removeItem(STORAGE_KEY);
        }
    }, [sessionId]);

    // Atualizar session_id (quando backend retorna novo)
    const updateSessionId = useCallback((newSessionId) => {
        if (newSessionId && newSessionId !== sessionId) {
            setSessionId(newSessionId);
        }
    }, [sessionId]);

    // Limpar sessão (nova conversa)
    const clearSession = useCallback(() => {
        setSessionId(null);
    }, []);

    // Verificar se tem sessão ativa
    const hasSession = !!sessionId;

    return {
        sessionId,
        setSessionId: updateSessionId,
        clearSession,
        hasSession,
    };
}