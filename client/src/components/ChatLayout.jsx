import { useState, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../authContext';
import { api } from '../api';
import { SettingsModal } from './SettingsModal';

export function ChatLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const params = useParams(); // Para pegar sessionId da URL
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  
  // Session ID: prioriza URL, cai para localStorage
  const sessionId = params.sessionId || (typeof window !== 'undefined' ? localStorage.getItem('chat_session_id') : null);

  const loadSessions = async () => {
    try {
      const { sessions: data } = await api.listSessions();
      setSessions(data || []);
    } catch (err) {
      console.error('Load sessions error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSessions();
  }, []);

  const handleNewChat = async () => {
    try {
      // Backend returns ChatSessionResponse directly: { id, title, created_at, updated_at, last_message }
      const session = await api.createSession();
      setSessions(prev => [{ 
        id: session.id, 
        title: session.title || 'Nova conversa', 
        createdAt: session.created_at || new Date().toISOString(), 
        updatedAt: session.updated_at || new Date().toISOString(),
        lastMessage: session.last_message
      }, ...prev]);
      
      // Persistir novo session_id no localStorage
      if (typeof window !== 'undefined') {
        localStorage.setItem('chat_session_id', session.id);
      }
      
      navigate(`/chat/${session.id}`);
      setMobileSidebarOpen(false);
    } catch (err) {
      console.error('Create session error:', err);
    }
  };

  const handleDelete = async (sessionId, e) => {
    e.stopPropagation();
    e.preventDefault();
    if (!confirm('Excluir esta conversa?')) return;
    try {
      await api.deleteSession(sessionId);
      setSessions(prev => prev.filter(s => s.id !== sessionId));
      if (location.pathname === `/chat/${sessionId}`) {
        navigate('/chat');
      }
    } catch (err) {
      console.error('Delete error:', err);
    }
  };

  const formatDate = (iso) => {
    const d = new Date(iso);
    const now = new Date();
    const diff = now - d;
    if (diff < 86400000) return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    if (diff < 604800000) return d.toLocaleDateString('pt-BR', { weekday: 'short' });
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
  };

  const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 768;
  const showSidebar = isDesktop || mobileSidebarOpen;

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-primary)' }}>
      {/* Sidebar - Desktop / Mobile */}
      {showSidebar && (
        <aside style={{
          width: 280,
          minWidth: 280,
          background: 'var(--bg-secondary)',
          borderRight: '1px solid var(--border-color)',
          display: 'flex',
          flexDirection: 'column',
          height: '100vh',
          position: isDesktop ? 'sticky' : 'fixed',
          top: 0,
          left: 0,
          zIndex: 100,
          transform: isDesktop || mobileSidebarOpen ? 'translateX(0)' : 'translateX(-100%)',
          transition: 'transform 0.2s ease',
          boxShadow: isDesktop ? 'none' : 'var(--shadow)',
        }}>
          {/* Header */}
          <div style={{
            padding: '16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}>
            <h2 style={{ fontSize: 12, fontWeight: 400, color: 'var(--text-primary)' }}>
              Conversas
            </h2>
            {!isDesktop && (
              <button
                onClick={() => setMobileSidebarOpen(false)}
                style={{ padding: '2px 4px', background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
              >
                ✕
              </button>
            )}
          </div>

          {/* New Chat Button */}
          <div style={{ padding: '12px' }}>
            <button
              onClick={handleNewChat}
              className="btn-primary"
              style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
            >
              <span>+</span> Nova conversa
            </button>
          </div>

          {/* Sessions List */}
          <div style={{ flex: 1, overflow: 'auto', padding: '0 12px 12px' }}>
            {loading ? (
              <div style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: 20 }}>Carregando...</div>
            ) : sessions.length === 0 ? (
              <div style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: 40 }}>
                <p style={{ fontSize: 14 }}>Nenhuma conversa ainda</p>
                <p style={{ fontSize: 12, marginTop: 4 }}>Clique em "Nova conversa" para começar</p>
              </div>
            ) : (
              <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                {sessions.map(session => (
                  <li
                    key={session.id}
                    style={{
                      borderRadius: 'var(--radius)',
                      marginBottom: 8,
                      background: location.pathname === `/chat/${session.id}`
                        ? 'rgba(88, 166, 255, 0.1)'
                        : 'transparent',
                      border: location.pathname === `/chat/${session.id}`
                        ? '1px solid var(--accent)'
                        : '1px solid transparent',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <Link
                      to={`/chat/${session.id}`}
                      onClick={() => setMobileSidebarOpen(false)}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        padding: '12px',
                        textDecoration: 'none',
                        color: 'inherit',
                        borderRadius: 'var(--radius)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <p style={{
                            fontWeight: 500,
                            fontSize: 14,
                            color: 'var(--text-primary)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            marginBottom: 4,
                          }}>
                            {session.title || 'Conversa sem título'}
                          </p>
                          <p style={{
                            fontSize: 11,
                            color: 'var(--text-secondary)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}>
                            {session.lastMessage?.content?.slice(0, 60) || 'Sem mensagens'}
                          </p>
                        </div>
                        <span style={{
                          fontSize: 10,
                          color: 'var(--text-secondary)',
                          whiteSpace: 'nowrap',
                          flexShrink: 0,
                        }}>
                          {formatDate(session.updatedAt)}
                        </span>
                      </div>
                    </Link>
                    <button
                      onClick={(e) => handleDelete(session.id, e)}
                      style={{
                        width: '100%',
                        display: 'flex',
                        justifyContent: 'flex-end',
                        padding: '0 8px 8px',
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--text-secondary)',
                        cursor: 'pointer',
                        fontSize: 12,
                        opacity: 0.7,
                        transition: 'opacity 0.15s',
                      }}
                      onMouseEnter={(e) => e.target.style.opacity = '1'}
                      onMouseLeave={(e) => e.target.style.opacity = '0.7'}
                    >
                      🗑️ Excluir
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* User Info */}
          <div style={{
            padding: '16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ fontWeight: 500, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user?.name}
              </p>
              <p style={{ fontSize: 11, color: 'var(--text-secondary)', textTransform: 'capitalize' }}>
                {user?.workspace_name}
              </p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {/* Settings Button */}
              <button
                onClick={() => setShowSettingsModal(true)}
                style={{
                  padding: '8px',
                  background: 'transparent',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius)',
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.15s',
                }}
                title="Configurações"
                onMouseEnter={(e) => { e.target.style.background = 'var(--bg-tertiary)'; e.target.style.borderColor = 'var(--accent)'; e.target.style.color = 'var(--accent)'; }}
                onMouseLeave={(e) => { e.target.style.background = 'transparent'; e.target.style.borderColor = 'var(--border-color)'; e.target.style.color = 'var(--text-secondary)'; }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="3" />
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
                </svg>
              </button>
              {/* Logout Button - Icon only */}
              <button
                onClick={logout}
                style={{
                  padding: '8px',
                  background: 'transparent',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius)',
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.15s',
                }}
                title="Sair"
                onMouseEnter={(e) => { e.target.style.background = 'rgba(248, 81, 73, 0.1)'; e.target.style.borderColor = 'var(--error)'; e.target.style.color = 'var(--error)'; }}
                onMouseLeave={(e) => { e.target.style.background = 'transparent'; e.target.style.borderColor = 'var(--border-color)'; e.target.style.color = 'var(--text-secondary)'; }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
              </button>
            </div>
          </div>
        </aside>
      )}

      {/* Mobile Overlay - behind sidebar */}
      {!isDesktop && mobileSidebarOpen && (
        <div
          onClick={() => setMobileSidebarOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.3)',
            zIndex: 99,
            transition: 'opacity 0.2s ease',
          }}
        />
      )}

      {/* Mobile Toggle Button - floating */}
      {!isDesktop && (
        <button
          onClick={() => setMobileSidebarOpen(true)}
          style={{
            position: 'fixed',
            top: 16,
            left: 16,
            zIndex: mobileSidebarOpen ? 98 : 101, // Hide when sidebar open
            padding: '8px 12px',
            borderRadius: 'var(--radius)',
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            color: 'var(--text-primary)',
            boxShadow: 'var(--shadow)',
            transition: 'opacity 0.2s ease, transform 0.2s ease',
            opacity: mobileSidebarOpen ? 0 : 1,
            pointerEvents: mobileSidebarOpen ? 'none' : 'auto',
          }}
        >
          ☰
        </button>
      )}

      {/* Main Content */}
      <main style={{
        flex: 1,
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
        marginLeft: isDesktop ? 0 : 0,
      }}>
        {/* Top Bar */}
        <header style={{
          background: 'var(--bg-secondary)',
          borderBottom: '1px solid var(--border-color)',
          padding: '12px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          position: 'sticky',
          top: 0,
          zIndex: 50,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <Link to="/chat" style={{ fontWeight: 700, fontSize: 18, color: 'var(--accent)', textDecoration: 'none' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
                SintoniaAI
              </span>
            </Link>
            {!isDesktop && (
              <button onClick={() => setMobileSidebarOpen(true)} style={{ padding: '6px 10px', background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: 18 }}>
                ☰
              </button>
            )}
          </div>
        </header>

        {/* Chat Area */}
        <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          {/* Session Badge & New Chat Button (only when in a chat session) */}
          {location.pathname.startsWith('/chat/') && location.pathname !== '/chat' && (
            <div style={{
              padding: '12px 24px',
              borderBottom: '1px solid var(--border-color)',
              background: 'var(--bg-secondary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 16,
              flexWrap: 'wrap',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                {sessionId && (
                  <span style={{
                    background: 'rgba(88, 166, 255, 0.1)',
                    border: '1px solid var(--accent)',
                    color: 'var(--accent)',
                    padding: '4px 10px',
                    borderRadius: 'var(--radius)',
                    fontSize: 11,
                    fontFamily: 'monospace',
                    fontWeight: 500,
                  }}>
                    Sessão: {sessionId.slice(0, 8)}...
                  </span>
                )}
              </div>
              <button
                onClick={handleNewChat}
                className="btn-secondary"
                style={{ padding: '6px 12px', fontSize: 13, whiteSpace: 'nowrap' }}
                title="Iniciar nova conversa (limpa histórico atual)"
              >
                + Nova Conversa
              </button>
            </div>
          )}
          <Outlet />
        </div>
      </main>

      {/* Settings Modal */}
      <SettingsModal isOpen={showSettingsModal} onClose={() => setShowSettingsModal(false)} />
    </div>
  );
}