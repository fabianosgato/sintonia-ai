import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../authContext';
import { useChatSession } from '../hooks/useChatSession';
import { MarkdownMessage } from './MarkdownMessage';
import { AttachmentBubble } from './AttachmentBubble';

export function ChatView() {
  const { sessionId: urlSessionId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { sessionId, setSessionId, clearSession } = useChatSession();
  
  // Usa sessionId do hook (localStorage) como fallback, prioriza URL
  const activeSessionId = urlSessionId || sessionId;

  // Sincronizar localStorage quando URL mudar (navegou para outra conversa)
  useEffect(() => {
    if (urlSessionId && urlSessionId !== sessionId) {
      console.log('[ChatView] URL mudou, sincronizando localStorage:', urlSessionId);
      setSessionId(urlSessionId);
    }
  }, [urlSessionId, sessionId, setSessionId]);
  
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [recognition, setRecognition] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const thinkingIntervalRef = useRef(null);
  const thinkingDots = useRef(0);
  const [pendingAttachments, setPendingAttachments] = useState([]);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const loadMessages = async () => {
    if (!activeSessionId) return;
    setLoading(true);
    try {
      const { messages: msgs } = await api.getMessages(activeSessionId);
      setMessages(msgs || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeSessionId) {
      loadMessages();
    }
  }, [activeSessionId]);

  // Initialize Speech Recognition
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognitionInstance = new SpeechRecognition();
      recognitionInstance.lang = 'pt-BR';
      recognitionInstance.continuous = false;
      recognitionInstance.interimResults = true;
      recognitionInstance.maxAlternatives = 1;

      recognitionInstance.onresult = (event) => {
        let finalTranscript = '';
        let interimTranscript = '';
        
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += transcript;
          } else {
            interimTranscript += transcript;
          }
        }
        
        if (finalTranscript) {
          setInput(prev => prev + (prev ? ' ' : '') + finalTranscript);
        } else if (interimTranscript) {
          // Show interim results in placeholder or as temporary text
          setInput(prev => {
            const baseText = prev.replace(/\s*\[ouvindo\.\.\.\]\s*$/, '');
            return baseText + (baseText ? ' ' : '') + interimTranscript + ' [ouvindo...]';
          });
        }
      };

      recognitionInstance.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        setIsRecording(false);
        if (event.error !== 'no-speech' && event.error !== 'aborted') {
          setError('Erro no reconhecimento de voz: ' + event.error);
        }
      };

      recognitionInstance.onend = () => {
        setIsRecording(false);
        // Clean up interim text
        setInput(prev => prev.replace(/\s*\[ouvindo\.\.\.\]\s*$/, ''));
      };

      setRecognition(recognitionInstance);
    }
  }, []);

  const toggleRecording = () => {
    if (!recognition) {
      setError('Reconhecimento de voz não suportado neste navegador. Use Chrome, Edge ou Safari.');
      return;
    }

    if (isRecording) {
      recognition.abort();
      setIsRecording(false);
    } else {
      try {
        setError('');
        recognition.start();
        setIsRecording(true);
      } catch (err) {
        console.error('Error starting recognition:', err);
        setError('Não foi possível iniciar o microfone. Verifique as permissões.');
      }
    }
  };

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

  const handleFilesAttach = useCallback((files) => {
    setPendingAttachments(prev => [...prev, ...files]);
  }, []);

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0] || e.dataTransfer?.files?.[0];
    if (!file) return;

    setUploading(true);
    setError('');
    startThinkingAnimation();

    const formData = new FormData();
    formData.append('file', file);
    if (activeSessionId) formData.append('session_id', activeSessionId);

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

      // Persist new session_id if created
      if (res.session_id) {
        setSessionId(res.session_id);
      }

      // If session was created, update URL
      if (!urlSessionId && res.session_id) {
        navigate(`/chat/${res.session_id}`, { replace: true });
      }
    } catch (err) {
      stopThinkingAnimation();
      setError(err.message);
    } finally {
      setUploading(false);
      setDragActive(false);
      // Reset file input
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Drag and drop handlers
  const handleDragEnter = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(true);
  }, []);

  const handleDragLeave = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    // Only deactivate if leaving the drop zone entirely
    if (e.currentTarget.contains(e.relatedTarget)) return;
    setDragActive(false);
  }, []);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'copy';
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      // Create a mock event for handleFileSelect
      const mockEvent = { target: { files: [files[0]] } };
      handleFileSelect(mockEvent);
    }
  }, [handleFileSelect]);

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
      // Backend returns: { session_id, message: { id, session_id, role, content, created_at, attachments } }
      console.log('[ChatView] Enviando mensagem com sessionId:', activeSessionId);
      const response = await api.sendMessage(content, activeSessionId, pendingAttachments);
      stopThinkingAnimation();
      // Clear pending attachments after sending
      setPendingAttachments([]);

      console.log('[ChatView] Resposta do backend:', response);
      const newSessionId = response.session_id;
      const assistantMsg = response.message;

      // DEBUG: Verificar se o session_id mudou
      if (newSessionId && newSessionId !== activeSessionId) {
        console.warn('[ChatView] ⚠️ SESSION_ID MUDOU!', {
          enviado: activeSessionId,
          recebido: newSessionId,
          saoIguais: newSessionId === activeSessionId
        });
      }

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

      // Persist new session_id if created (only if different)
      if (newSessionId && newSessionId !== activeSessionId) {
        console.log('[ChatView] Atualizando sessionId no localStorage:', newSessionId);
        setSessionId(newSessionId);
      }

      // If session was created, update URL
      if (!urlSessionId && newSessionId) {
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
      if (recognition) {
        recognition.abort();
      }
    };
  }, [recognition]);

  if (!activeSessionId) {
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
      <div 
        className="scrollable" 
        style={{
          flex: 1,
          padding: 24,
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
          overflowY: 'auto',
          background: dragActive ? 'rgba(88, 166, 255, 0.05)' : 'transparent',
          border: dragActive ? '2px dashed var(--accent)' : 'none',
          borderRadius: 'var(--radius)',
          transition: 'all 0.2s ease',
        }}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        {dragActive && (
          <div style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            textAlign: 'center',
            pointerEvents: 'none',
            zIndex: 10,
            padding: '20px',
            background: 'var(--bg-secondary)',
            border: '2px dashed var(--accent)',
            borderRadius: 'var(--radius)',
            boxShadow: 'var(--shadow)',
          }}>
            <div style={{ fontSize: 48, marginBottom: 8 }}>📁</div>
            <p style={{ color: 'var(--accent)', fontWeight: 600, fontSize: 16 }}>Solte o arquivo aqui</p>
            <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>PDF, DOCX, TXT, Imagens...</p>
          </div>
        )}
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
                className="message-bubble"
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
                  wordWrap: 'break-word',
                  lineHeight: 1.5,
                }}>
                  {msg.role === 'assistant' ? (
                    <MarkdownMessage content={msg.content} />
                  ) : (
                    <div style={{ whiteSpace: 'pre-wrap' }}>{msg.content}</div>
                  )}
                  {msg.attachments && msg.attachments.length > 0 && (
                    <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 4 }}>
                      {msg.attachments.map(att => (
                        <AttachmentBubble key={att.id} attachment={att} showActions={msg.role === 'user'} />
                      ))}
                    </div>
                  )}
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

          {/* Microphone Button */}
          <button
            type="button"
            onClick={toggleRecording}
            disabled={isProcessing || !recognition}
            style={{
              padding: '10px 12px',
              background: isRecording ? 'var(--error)' : 'var(--bg-tertiary)',
              border: isRecording ? '1px solid var(--error)' : '1px solid var(--border-color)',
              borderRadius: 'var(--radius)',
              color: isRecording ? 'white' : 'var(--text-secondary)',
              cursor: isProcessing || !recognition ? 'not-allowed' : 'pointer',
              opacity: isProcessing || !recognition ? 0.5 : 1,
              transition: 'all 0.15s',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              minWidth: 44,
              height: 44,
              boxShadow: isRecording ? '0 0 12px rgba(248, 81, 73, 0.5)' : 'none',
            }}
            title={recognition ? (isRecording ? 'Parar gravação (clique ou aguarde pausa)' : 'Iniciar ditado por voz') : 'Reconhecimento de voz não suportado'}
          >
            {isRecording ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <rect x="6" y="4" width="12" height="16" rx="2" />
                <path d="M12 20v-4" />
              </svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-6 0z" />
                <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                <line x1="12" y1="19" x2="12" y2="22" />
              </svg>
            )}
          </button>

          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !isProcessing) {
                e.preventDefault();
                handleSend(e);
              }
            }}
            placeholder={thinking ? 'Aguardando resposta...' : uploading ? 'Processando arquivo...' : isRecording ? '🎙️ Ouvindo... fale agora' : 'Digite sua mensagem... (Ctrl+Enter para enviar, 🎤 para falar)'}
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