// Em desenvolvimento (Vite), usa URLs relativas para passar pelo proxy /api -> localhost:3001
// Em produção, usa VITE_API_URL configurado
const isDev = import.meta.env.DEV;
const API_BASE = isDev ? '' : (import.meta.env.VITE_API_URL || '');

class ApiClient {
    constructor() {
        this.token = localStorage.getItem('token');
    }
    setToken(token) {
        this.token = token;
        if (token) {
            localStorage.setItem('token', token);
        } else {
            localStorage.removeItem('token');
        }
    }

    getToken() {
        // Sempre ler do localStorage para garantir consistência
        return localStorage.getItem('token') || this.token;
    }

    async request(endpoint, options = {}) {
        const token = this.getToken();
        const headers = {
            'Content-Type': 'application/json',
            ...options.headers,
        };

        if (token) {
            headers.Authorization = `Bearer ${token}`;
        }

        const url = `${API_BASE}${endpoint}`;
        console.log('[API] Request:', options.method || 'GET', url, '| Token:', token ? 'SIM' : 'NÃO');
        console.log('[API] Headers:', JSON.stringify(headers, null, 2));

        const response = await fetch(url, {
            ...options,
            headers,
        });

        console.log('[API] Response:', response.status, response.statusText, '| URL:', response.url);

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            console.error('[API] Error response:', data);
            throw new Error(data.error || `HTTP ${response.status}`);
        }

        console.log('[API] Success data:', data);
        return data;
    }

    async requestForm(endpoint, formData) {
        const token = this.getToken();
        const headers = {};
        if (token) {
            headers.Authorization = `Bearer ${token}`;
        }

        const response = await fetch(`${API_BASE}${endpoint}`, {
            method: 'POST',
            headers,
            body: formData,
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(data.error || `HTTP ${response.status}`);
        }

        return data;
    }

    // Auth
    login(email, password) {
        return this.request('/api/auth/login', {
            method: 'POST',
            body: JSON.stringify({email, password}),
        });
    }

    me() {
        return this.request('/api/auth/me');
    }

    register(userData) {
        return this.request('/api/auth/register', {
            method: 'POST',
            body: JSON.stringify(userData),
        });
    }

    changePassword(currentPassword, newPassword) {
        return this.request('/api/auth/change-password', {
            method: 'POST',
            body: JSON.stringify({current_password: currentPassword, new_password: newPassword}),
        });
    }

    // Chat
    listSessions() {
        return this.request('/api/chat/sessions');
    }

    createSession() {
        return this.request('/api/chat/sessions', {method: 'POST'});
    }

    getSession(sessionId) {
        return this.request(`/api/chat/sessions/${sessionId}`);
    }

    getMessages(sessionId) {
        return this.request(`/api/chat/sessions/${sessionId}/messages`);
    }

    sendMessage(content, sessionId, attachments = []) {
        // Backend espera session_id (snake_case) e attachments
        return this.request('/api/chat/chat', {
            method: 'POST',
            body: JSON.stringify({content, session_id: sessionId, attachments}),
        });
    }

    deleteSession(sessionId) {
        return this.request(`/api/chat/sessions/${sessionId}`, {method: 'DELETE'});
    }

    // Upload
    uploadFile(formData) {
        return this.requestForm('/api/upload', formData);
    }

    getAllowedTypes() {
        return this.request('/api/upload/allowed-types');
    }
}

export const api = new ApiClient();