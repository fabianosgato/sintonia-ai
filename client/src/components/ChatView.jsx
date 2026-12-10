import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../authContext';

export function ChatView() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const thinkingIntervalRef = useRef(null);
  const thinkingDots = useRef(0);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const loadMessages = async () => {
    if (!sessionId) return;
    setLoading(true);
    try {
      const { messages: msgs } = await api.getMessages(sessionId);
      setMessages(msgs || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (sessionId) {
      loadMessages();
    }
  }, [sessionId]);

  const startThinkingAnimation = () => {
    setThinking(true);
    thinkingDots.current = 0;
    thinkingIntervalRef.current = setInterval(() => {
      thinkingDots.current = (thinkingDots.current + 1) % 4;
    }, 400);
  };

  const stopThinkingAnimation = () => {
    setThinking(false);
    if (thinkingIntervalRef.current) {
      clearInterval(thinkingIntervalRef.current);
      thinkingIntervalRef.current = null;
    }
  };

  const handleFileSelect = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    setError('');
    startThinkingAnimation();

    const formData = new FormData();
    formData.append('file', file);
    if (sessionId) formData.append('sessionId', sessionId);

    try {
      // Backend returns: { success, file_name, mime_type, size, extracted_chars, session_id, message: { id, session_id, role, content, created_at } }
      const res = await api.uploadFile(formData);
      stopThinkingAnimation();

      // Add user message with file info
      const userMsg = {
        id: `user-${Date.now()}`,
        role: 'user',
        content: `📎 **${file.name}** (${file.type}, ${(file.size/1024).toFixed(1)} KB)`,
        createdAt: new Date().toISOString(),
      };
      setMessages(prev => [...prev, userMsg]);

      // Add assistant response
      if (res.message) {
        setMessages(prev => [...prev, {
          id: res.message.id || `assistant-${Date.now()}`,
          role: res.message.role || 'assistant',
          content: res.message.content || '',
          createdAt: res.message.created_at || new Date().toISOString(),
        }]);
      }

      // If session was created, update URL
      if (!sessionId && res.session_id) {
        navigate(`/chat/${res.session_id}`, { replace: true });
      }
    } catch (err) {
      stopThinkingAnimation();
      setError(err.message);
    } finally {
      setUploading(false);
      // Reset file input
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || sending) return;

    const content = input.trim();
    setInput('');
    setSending(true);
    setError('');
    startThinkingAnimation();

    // Optimistic UI: add user message immediately
    const tempUserMsg = {
      id: `temp-${Date.now()}`,
      role: 'user',
      content,
      createdAt: new Date().toISOString(),
    };
    setMessages(prev => [...prev, tempUserMsg]);

    try {
      // Backend returns: { session_id, message: { id, session_id, role, content, created_at } }
      const response = await api.sendMessage(content, sessionId);
      stopThinkingAnimation();

      const newSessionId = response.session_id;
      const assistantMsg = response.message;

      // Replace temp message with real one (keep same content, but now we have the real message)
      setMessages(prev => prev.map(m => m.id === tempUserMsg.id ? { ...m } : m));

      // Add assistant response
      if (assistantMsg) {
        setMessages(prev => [...prev, {
          id: assistantMsg.id || `assistant-${Date.now()}`,
          role: assistantMsg.role || 'assistant',
          content: assistantMsg.content || '',
          createdAt: assistantMsg.created_at || new Date().toISOString(),
        }]);
      }

      // If session was created, update URL
      if (!sessionId && newSessionId) {
        navigate(`/chat/${newSessionId}`, { replace: true });
      }
    } catch (err) {
      stopThinkingAnimation();
      setError(err.message);
      // Remove optimistic message on error
      setMessages(prev => prev.filter(m => m.id !== tempUserMsg.id));
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    return () => {
      if (thinkingIntervalRef.current) clearInterval(thinkingIntervalRef.current);
    };
  }, []);

  if (!sessionId) {
    return (
      <div style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'var(--text-secondary)',
        textAlign: 'center',
        padding: 40,
      }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>💬</div>
        <h2 style={{ fontSize: 24, fontWeight: 600, marginBottom: 8, color: 'var(--text-primary)' }}>
          Nova conversa
        </h2>
        <p style={{ fontSize: 14 }}>Selecione uma conversa ao lado ou clique em "Nova conversa" para começar</p>
      </div>
    );
  }

  const thinkingDotsStr = '.'.repeat(thinkingDots.current || 1);
  const isProcessing = sending || thinking || uploading;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      {/* Messages Area */}
      <div className="scrollable" style={{
        flex: 1,
        padding: 24,
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        overflowY: 'auto',
      }}>
        {loading && messages.length === 0 ? (
          <div style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: 40 }}>Carregando...</div>
        ) : messages.length === 0 ? (
          <div style={{
            textAlign: 'center',
            color: 'var(--text-secondary)',
            padding: 40,
            border: '2px dashed var(--border-color)',
            borderRadius: 'var(--radius)',
            margin: 'auto',
            maxWidth: 400,
          }}>
            <div style={{ fontSize: 32, marginBottom: 16 }}>💭</div>
            <p style={{ fontSize: 16, fontWeight: 500, marginBottom: 8, color: 'var(--text-primary)' }}>
              Nenhuma mensagem ainda
            </p>
            <p style={{ fontSize: 13 }}>Seja o primeiro a enviar uma mensagem ou anexe um arquivo!</p>
          </div>
        ) : (
          <>
            {messages.map(msg => (
              <div
                key={msg.id}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                  alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '85%',
                  animation: 'fadeIn 0.2s ease',
                }}
              >
                <div style={{
                  padding: '12px 16px',
                  borderRadius: 'var(--radius)',
                  background: msg.role === 'user' ? 'var(--accent)' : 'var(--bg-tertiary)',
                  color: msg.role === 'user' ? '#0d1117' : 'var(--text-primary)',
                  border: msg.role === 'assistant' ? '1px solid var(--border-color)' : 'none',
                  whiteSpace: 'pre-wrap',
                  wordWrap: 'break-word',
                  lineHeight: 1.5,
                }}>
                  {msg.content}
                </div>
                <span style={{
                  fontSize: 10,
                  color: 'var(--text-secondary)',
                  marginHorizontal: 4,
                  textAlign: msg.role === 'user' ? 'right' : 'left',
                }}>
                  {new Date(msg.createdAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}

            {/* Thinking Indicator */}
            {thinking && (
              <div
                key="thinking-indicator"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                  alignSelf: 'flex-start',
                  maxWidth: '85%',
                  animation: 'fadeIn 0.2s ease',
                }}
              >
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '12px 16px',
                  borderRadius: 'var(--radius)',
                  background: 'var(--bg-tertiary)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-color)',
                }}>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <span style={{
                      width: 8, height: 8, borderRadius: '50%',
                      background: 'var(--accent)',
                      animation: `bounce 1.4s infinite ease-in-out both`,
                      animationDelay: '-0.32s',
                    }} />
                    <span style={{
                      width: 8, height: 8, borderRadius: '50%',
                      background: 'var(--accent)',
                      animation: `bounce 1.4s infinite ease-in-out both`,
                      animationDelay: '-0.16s',
                    }} />
                    <span style={{
                      width: 8, height: 8, borderRadius: '50%',
                      background: 'var(--accent)',
                      animation: `bounce 1.4s infinite ease-in-out both`,
                    }} />
                  </div>
                  <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                    Pensando{thinkingDotsStr}
                  </span>
                </div>
              </div>
            )}

            {/* Uploading Indicator */}
            {uploading && (
              <div
                key="uploading-indicator"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                  alignSelf: 'flex-start',
                  maxWidth: '85%',
                  animation: 'fadeIn 0.2s ease',
                }}
              >
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '12px 16px',
                  borderRadius: 'var(--radius)',
                  background: 'rgba(210, 153, 34, 0.1)',
                  color: 'var(--warning)',
                  border: '1px solid var(--warning)',
                }}>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <span style={{
                      width: 8, height: 8, borderRadius: '50%',
                      background: 'var(--warning)',
                      animation: `bounce 1.4s infinite ease-in-out both`,
                      animationDelay: '-0.32s',
                    }} />
                    <span style={{
                      width: 8, height: 8, borderRadius: '50%',
                      background: 'var(--warning)',
                      animation: `bounce 1.4s infinite ease-in-out both`,
                      animationDelay: '-0.16s',
                    }} />
                    <span style={{
                      width: 8, height: 8, borderRadius: '50%',
                      background: 'var(--warning)',
                      animation: `bounce 1.4s infinite ease-in-out both`,
                    }} />
                  </div>
                  <span style={{ fontSize: 13 }}>
                    Processando arquivo...
                  </span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {error && (
        <div style={{
          background: 'rgba(248, 81, 73, 0.1)',
          border: '1px solid var(--error)',
          color: 'var(--error)',
          padding: '12px 16px',
          borderRadius: 'var(--radius)',
          margin: '0 24px 16px',
          fontSize: 13,
        }}>
          {error}
        </div>
      )}

      {/* Input Area */}
      <form onSubmit={handleSend} style={{
        padding: '16px 24px',
        borderTop: '1px solid var(--border-color)',
        background: 'var(--bg-secondary)',
      }}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
          {/* File Input (hidden) */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.doc,.docx,.txt,.md,.csv,.json,.png,.jpg,.jpeg,.gif,.webp,.bmp,.tiff"
            onChange={handleFileSelect}
            style={{ display: 'none' }}
          />

          {/* Attach Button */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isProcessing}
            style={{
              padding: '10px 12px',
              background: 'var(--bg-tertiary)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius)',
              color: 'var(--text-secondary)',
              cursor: isProcessing ? 'not-allowed' : 'pointer',
              opacity: isProcessing ? 0.5 : 1,
              transition: 'all 0.15s',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              minWidth: 44,
              height: 44,
            }}
            title="Anexar arquivo (PDF, DOCX, TXT, Imagens...)"
          >
            📎
          </button>

          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={thinking ? 'Aguardando resposta...' : uploading ? 'Processando arquivo...' : 'Digite sua mensagem...'}
            rows={1}
            style={{
              flex: 1,
              minHeight: 44,
              maxHeight: 150,
              resize: 'none',
              padding: '10px 12px',
              background: 'var(--bg-primary)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius)',
              color: 'var(--text-primary)',
              fontSize: 14,
              lineHeight: 1.5,
            }}
            disabled={isProcessing}
          />
          <button
            type="submit"
            className="btn-primary"
            disabled={isProcessing || (!input.trim() && !uploading)}
            style={{
              height: 44,
              minWidth: 100,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
            }}
          >
            {thinking ? (
              <>
                <span style={{ display: 'inline-flex', gap: 3 }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'currentColor', animation: 'bounce 1.4s infinite ease-in-out both', animationDelay: '-0.32s' }} />
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'currentColor', animation: 'bounce 1.4s infinite ease-in-out both', animationDelay: '-0.16s' }} />
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'currentColor', animation: 'bounce 1.4s infinite ease-in-out both' }} />
                </span>
                Processando...
              </>
            ) : uploading ? (
              <>
                <span style={{ display: 'inline-flex', gap: 3 }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'currentColor', animation: 'bounce 1.4s infinite ease-in-out both', animationDelay: '-0.32s' }} />
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'currentColor', animation: 'bounce 1.4s infinite ease-in-out both', animationDelay: '-0.16s' }} />
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'currentColor', animation: 'bounce 1.4s infinite ease-in-out both' }} />
                </span>
                Enviando arquivo...
              </>
            ) : sending ? (
              'Enviando...'
            ) : (
              'Enviar'
            )}
          </button>
        </div>
      </form>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes bounce {
          0%, 80%, 100% { transform: scale(0); }
          40% { transform: scale(1); }
        }
      `}</style>
    </div>
  );
}