const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001';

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

    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.error || `HTTP ${response.status}`);
    }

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
      body: JSON.stringify({ email, password }),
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

  // Chat
  listSessions() {
    return this.request('/api/chat/sessions');
  }

  createSession() {
    return this.request('/api/chat/sessions', { method: 'POST' });
  }

  getSession(sessionId) {
    return this.request(`/api/chat/sessions/${sessionId}`);
  }

  getMessages(sessionId) {
    return this.request(`/api/chat/sessions/${sessionId}/messages`);
  }

  sendMessage(content, sessionId) {
    return this.request('/api/chat/chat', {
      method: 'POST',
      body: JSON.stringify({ content, sessionId }),
    });
  }

  deleteSession(sessionId) {
    return this.request(`/api/chat/sessions/${sessionId}`, { method: 'DELETE' });
  }

  // Upload
  uploadFile(formData) {
    return this.requestForm('/api/upload', formData);
  }
}

export const api = new ApiClient();