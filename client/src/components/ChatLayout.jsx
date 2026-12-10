import { useState, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../authContext';
import { api } from '../api';

export function ChatLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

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

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg-primary)' }}>
      {/* Sidebar - Desktop */}
      {(isDesktop || sidebarOpen) && (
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
          transition: 'transform 0.2s ease',
        }}>
          {/* Header */}
          <div style={{
            padding: '16px',
            borderBottom: '1px solid var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}>
            <h2 style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-primary)' }}>
              Conversas
            </h2>
            {!isDesktop && (
              <button
                onClick={() => setMobileSidebarOpen(false)}
                style={{ padding: '4px 8px', background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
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
            borderTop: '1px solid var(--border-color)',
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
            <button onClick={logout} className="btn-secondary" style={{ padding: '6px 10px', fontSize: 12, whiteSpace: 'nowrap' }}>
              Sair
            </button>
          </div>
        </aside>
      )}

      {/* Mobile Overlay */}
      {!isDesktop && mobileSidebarOpen && (
        <div
          onClick={() => setMobileSidebarOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            zIndex: 99,
          }}
        />
      )}

      {/* Mobile Toggle Button */}
      {!isDesktop && (
        <button
          onClick={() => setMobileSidebarOpen(true)}
          style={{
            position: 'fixed',
            top: 16,
            left: 16,
            zIndex: 101,
            padding: '8px 12px',
            borderRadius: 'var(--radius)',
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            color: 'var(--text-primary)',
            boxShadow: 'var(--shadow)',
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
          <Outlet />
        </div>
      </main>
    </div>
  );
}