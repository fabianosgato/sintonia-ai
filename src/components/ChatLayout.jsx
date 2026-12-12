import {useState, useEffect, useRef} from 'react';
import {Outlet, Link, useLocation, useNavigate, useParams} from 'react-router-dom';
import {useAuth} from '../authContext';
import {api} from '../api';
import {SettingsModal} from './SettingsModal';

export function ChatLayout() {
    const {user, logout} = useAuth();
    const location = useLocation();
    const navigate = useNavigate();
    const params = useParams(); // Para pegar sessionId da URL
    const [sessions, setSessions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
    const [showSettingsModal, setShowSettingsModal] = useState(false);

    // Dropdown states
    const [dropdownOpenFor, setDropdownOpenFor] = useState(null);
    const dropdownRef = useRef(null);

    // Modal states
    const [showNewProjectModal, setShowNewProjectModal] = useState(false);
    const [showSendToProjectModal, setShowSendToProjectModal] = useState(false);
    const [showRenameModal, setShowRenameModal] = useState(false);
    const [selectedSessionForAction, setSelectedSessionForAction] = useState(null);

    // Form states for modals
    const [newProjectName, setNewProjectName] = useState('');
    const [renameValue, setRenameValue] = useState('');
    const [selectedProjectId, setSelectedProjectId] = useState('');
    const [projects, setProjects] = useState([]);
    const [loadingProjects, setLoadingProjects] = useState(false);

    // Session ID: prioriza URL, cai para localStorage
    const sessionId = params.sessionId || (typeof window !== 'undefined' ? localStorage.getItem('chat_session_id') : null);

    const loadSessions = async () => {
        try {
            const {sessions: data} = await api.listSessions();
            setSessions(data || []);
        } catch (err) {
            console.error('Load sessions error:', err);
        } finally {
            setLoading(false);
        }
    };

    const loadProjects = async () => {
        setLoadingProjects(true);
        try {
            // TODO: Implementar api.listProjects() quando disponível
            // Por enquanto, usa projetos mockados ou vazios
            const {projects: data} = await api.listProjects?.() || {projects: []};
            setProjects(data || []);
        } catch (err) {
            console.error('Load projects error:', err);
            setProjects([]);
        } finally {
            setLoadingProjects(false);
        }
    };

    useEffect(() => {
        loadSessions();
    }, []);

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setDropdownOpenFor(null);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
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

    const handleDropdownToggle = (sessionId, e) => {
        e.stopPropagation();
        e.preventDefault();
        setDropdownOpenFor(prev => prev === sessionId ? null : sessionId);
    };

    const handleAction = (action, session) => {
        setDropdownOpenFor(null);
        setSelectedSessionForAction(session);

        switch (action) {
            case 'newProject':
                setNewProjectName('');
                setShowNewProjectModal(true);
                break;
            case 'sendToProject':
                loadProjects();
                setSelectedProjectId('');
                setShowSendToProjectModal(true);
                break;
            case 'rename':
                setRenameValue(session.title || '');
                setShowRenameModal(true);
                break;
            case 'delete':
                handleDelete(session.id, {
                    stopPropagation: () => {
                    }, preventDefault: () => {
                    }
                });
                break;
        }
    };

    const handleCreateProject = async () => {
        if (!newProjectName.trim()) return;
        try {
            // TODO: Implementar api.createProject() quando disponível
            // await api.createProject({ name: newProjectName });
            setShowNewProjectModal(false);
            // Recarregar projetos se necessário
        } catch (err) {
            console.error('Create project error:', err);
        }
    };

    const handleSendToProject = async () => {
        if (!selectedProjectId || !selectedSessionForAction) return;
        try {
            // TODO: Implementar api.sendSessionToProject() quando disponível
            // await api.sendSessionToProject(selectedSessionForAction.id, selectedProjectId);
            setShowSendToProjectModal(false);
        } catch (err) {
            console.error('Send to project error:', err);
        }
    };

    const handleRename = async () => {
        if (!renameValue.trim() || !selectedSessionForAction) return;
        try {
            // TODO: Implementar api.renameSession() quando disponível
            // await api.renameSession(selectedSessionForAction.id, renameValue);
            // Atualizar localmente
            setSessions(prev => prev.map(s =>
                s.id === selectedSessionForAction.id ? {...s, title: renameValue} : s
            ));
            setShowRenameModal(false);
        } catch (err) {
            console.error('Rename error:', err);
        }
    };

    // Dropdown item style (reusable)
    const dropdownItemStyle = {
        width: '100%',
        padding: '10px 12px',
        background: 'transparent',
        border: 'none',
        color: 'var(--text-primary)',
        cursor: 'pointer',
        fontSize: 13,
        textAlign: 'left',
        display: 'flex',
        alignItems: 'center',
        gap: 8,
    };

    const formatDate = (iso) => {
        const d = new Date(iso);
        const now = new Date();
        const diff = now - d;
        if (diff < 86400000) return d.toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'});
        if (diff < 604800000) return d.toLocaleDateString('pt-BR', {weekday: 'short'});
        return d.toLocaleDateString('pt-BR', {day: '2-digit', month: '2-digit'});
    };

    const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 768;
    const showSidebar = isDesktop || mobileSidebarOpen;

    return (
        <>
            <div className="chat-layout-root">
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
                        <div className="sidebar-header">
                            <h2>Conversas</h2>
                            {!isDesktop && (
                                <button
                                    onClick={() => setMobileSidebarOpen(false)}
                                    style={{
                                        padding: '2px 4px',
                                        background: 'transparent',
                                        border: 'none',
                                        color: 'var(--text-secondary)',
                                        cursor: 'pointer'
                                    }}
                                >
                                    ✕
                                </button>
                            )}
                        </div>

                        {/* New Chat Button */}
                        <div style={{padding: '12px'}}>
                            <button
                                onClick={handleNewChat}
                                className="btn-primary"
                                style={{
                                    width: '100%',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: 8
                                }}
                            >
                                <span>+</span> Nova conversa
                            </button>
                        </div>

                        {/* Sessions List */}
                        <div className="session-list">
                            {loading ? (
                                <div className="session-loading">Carregando...</div>
                            ) : sessions.length === 0 ? (
                                <div style={{textAlign: 'center', color: 'var(--text-secondary)', padding: 40}}>
                                    <p style={{fontSize: 14}}>Nenhuma conversa ainda</p>
                                    <p style={{fontSize: 12, marginTop: 4}}>Clique em "Nova conversa" para começar</p>
                                </div>
                            ) : (
                                <ul style={{listStyle: 'none', padding: 0, margin: 0}}>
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
                                                <div style={{
                                                    display: 'flex',
                                                    alignItems: 'flex-start',
                                                    justifyContent: 'space-between',
                                                    gap: 8
                                                }}>
                                                    <div style={{flex: 1, minWidth: 0}}>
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
                                            <div ref={dropdownRef} style={{position: 'relative'}}>
                                                <button
                                                    onClick={(e) => handleDropdownToggle(session.id, e)}
                                                    style={{
                                                        width: '100%',
                                                        display: 'flex',
                                                        justifyContent: 'flex-end',
                                                        padding: '0 8px 8px',
                                                        background: 'transparent',
                                                        border: 'none',
                                                        color: 'var(--text-secondary)',
                                                        cursor: 'pointer',
                                                        fontSize: 16,
                                                        lineHeight: 1,
                                                        opacity: 0.7,
                                                        transition: 'opacity 0.15s',
                                                    }}
                                                    onMouseEnter={(e) => e.target.style.opacity = '1'}
                                                    onMouseLeave={(e) => e.target.style.opacity = '0.7'}
                                                    aria-label="Mais opções"
                                                >
                                                    ⋮
                                                </button>

                                                {dropdownOpenFor === session.id && (
                                                    <div style={{
                                                        position: 'absolute',
                                                        top: '100%',
                                                        right: 8,
                                                        zIndex: 200,
                                                        background: 'var(--bg-secondary)',
                                                        border: '1px solid var(--border-color)',
                                                        borderRadius: 'var(--radius)',
                                                        boxShadow: 'var(--shadow)',
                                                        minWidth: 180,
                                                        overflow: 'hidden',
                                                    }}>
                                                        <button
                                                            onClick={() => handleAction('newProject', session)}
                                                            style={dropdownItemStyle}
                                                            onMouseEnter={(e) => e.target.style.background = 'var(--bg-tertiary)'}
                                                            onMouseLeave={(e) => e.target.style.background = 'transparent'}
                                                        >
                                                            <span style={{fontSize: 14}}>+</span> Novo Projeto
                                                        </button>
                                                        <button
                                                            onClick={() => handleAction('sendToProject', session)}
                                                            style={dropdownItemStyle}
                                                            onMouseEnter={(e) => e.target.style.background = 'var(--bg-tertiary)'}
                                                            onMouseLeave={(e) => e.target.style.background = 'transparent'}
                                                        >
                                                            <span style={{fontSize: 14}}>📁</span> Enviar para Projeto
                                                        </button>
                                                        <button
                                                            onClick={() => handleAction('rename', session)}
                                                            style={dropdownItemStyle}
                                                            onMouseEnter={(e) => e.target.style.background = 'var(--bg-tertiary)'}
                                                            onMouseLeave={(e) => e.target.style.background = 'transparent'}
                                                        >
                                                            <span style={{fontSize: 14}}>✏️</span> Renomear
                                                        </button>
                                                        <div style={{
                                                            height: 1,
                                                            background: 'var(--border-color)',
                                                            margin: '4px 8px'
                                                        }}/>
                                                        <button
                                                            onClick={() => handleAction('delete', session)}
                                                            style={{...dropdownItemStyle, color: 'var(--error)'}}
                                                            onMouseEnter={(e) => e.target.style.background = 'rgba(248, 81, 73, 0.1)'}
                                                            onMouseLeave={(e) => e.target.style.background = 'transparent'}
                                                        >
                                                            <span style={{fontSize: 14}}>🗑️</span> Excluir
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>

                        {/* User Info */}
                        <div className="user-info">
                            <div className="user-block">
                                <p className="user-name">{user?.name}</p>
                                <p className="user-workspace">{user?.workspace_name}</p>
                            </div>
                            <div style={{display: 'flex', alignItems: 'center', gap: 8}}>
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
                                    onMouseEnter={(e) => {
                                        e.target.style.background = 'var(--bg-tertiary)';
                                        e.target.style.borderColor = 'var(--accent)';
                                        e.target.style.color = 'var(--accent)';
                                    }}
                                    onMouseLeave={(e) => {
                                        e.target.style.background = 'transparent';
                                        e.target.style.borderColor = 'var(--border-color)';
                                        e.target.style.color = 'var(--text-secondary)';
                                    }}
                                >
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                                         strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <circle cx="12" cy="12" r="3"/>
                                        <path
                                            d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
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
                                    onMouseEnter={(e) => {
                                        e.target.style.background = 'rgba(248, 81, 73, 0.1)';
                                        e.target.style.borderColor = 'var(--error)';
                                        e.target.style.color = 'var(--error)';
                                    }}
                                    onMouseLeave={(e) => {
                                        e.target.style.background = 'transparent';
                                        e.target.style.borderColor = 'var(--border-color)';
                                        e.target.style.color = 'var(--text-secondary)';
                                    }}
                                >
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                                         strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                                        <polyline points="16 17 21 12 16 7"/>
                                        <line x1="21" y1="12" x2="9" y2="12"/>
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
                    <header className="topbar-header">
                        <div style={{display: 'flex', alignItems: 'center', gap: 16}}>
                            <Link to="/chat" style={{
                                fontWeight: 700,
                                fontSize: 18,
                                color: 'var(--accent)',
                                textDecoration: 'none'
                            }}>
                              <span style={{display: 'inline-flex', alignItems: 'center', gap: 8}}>
                                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                                     strokeWidth="2"
                                     strokeLinecap="round" strokeLinejoin="round" style={{flexShrink: 0}}>
                                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                                </svg>
                                SintoniaAI
                              </span>
                            </Link>
                            {!isDesktop && (
                                <button onClick={() => setMobileSidebarOpen(true)} style={{
                                    padding: '6px 10px',
                                    background: 'transparent',
                                    border: 'none',
                                    color: 'var(--text-secondary)',
                                    cursor: 'pointer',
                                    fontSize: 18
                                }}>
                                    ☰
                                </button>
                            )}
                        </div>
                    </header>

                    {/* Chat Area */}
                    <div style={{flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column'}}>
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
                                <div style={{display: 'flex', alignItems: 'center', gap: 12}}>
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
                                    style={{padding: '6px 12px', fontSize: 13, whiteSpace: 'nowrap'}}
                                    title="Iniciar nova conversa (limpa histórico atual)"
                                >
                                    + Nova Conversa
                                </button>
                            </div>
                        )}
                        <Outlet/>
                    </div>
                </main>

                {/* Settings Modal */}
                <SettingsModal isOpen={showSettingsModal} onClose={() => setShowSettingsModal(false)}/>

                {/* Rename Modal */}
                {showRenameModal && (

                )}

                        {/* New Project Modal */}
                        {showNewProjectModal && (
                            <div style={{
                                position: 'fixed',
                                inset: 0,
                                background: 'rgba(0,0,0,0.5)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                zIndex: 1000,
                            }} onClick={() => setShowNewProjectModal(false)}>
                                <div style={{
                                    background: 'var(--bg-secondary)',
                                    borderRadius: 'var(--radius)',
                                    padding: '24px',
                                    minWidth: 350,
                                    maxWidth: '90vw',
                                    boxShadow: 'var(--shadow)',
                                }} onClick={e => e.stopPropagation()}>
                                    <h3 style={{margin: '0 0 16px', fontSize: 16, fontWeight: 600}}>Novo Projeto</h3>
                                    <input
                                        type="text"
                                        value={newProjectName}
                                        onChange={(e) => setNewProjectName(e.target.value)}
                                        placeholder="Nome do projeto"
                                        style={{
                                            width: '100%',
                                            padding: '10px 12px',
                                            borderRadius: 'var(--radius)',
                                            border: '1px solid var(--border-color)',
                                            background: 'var(--bg-primary)',
                                            color: 'var(--text-primary)',
                                            fontSize: 14,
                                            marginBottom: 16,
                                            boxSizing: 'border-box',
                                        }}
                                        autoFocus
                                    />
                                    <div style={{display: 'flex', justifyContent: 'flex-end', gap: 8}}>
                                        <button
                                            onClick={() => setShowNewProjectModal(false)}
                                            style={{
                                                padding: '8px 16px',
                                                borderRadius: 'var(--radius)',
                                                border: '1px solid var(--border-color)',
                                                background: 'transparent',
                                                color: 'var(--text-secondary)',
                                                cursor: 'pointer',
                                                fontSize: 13,
                                            }}
                                        >
                                            Cancelar
                                        </button>
                                        <button
                                            onClick={handleCreateProject}
                                            disabled={!newProjectName.trim()}
                                            style={{
                                                padding: '8px 16px',
                                                borderRadius: 'var(--radius)',
                                                border: 'none',
                                                background: 'var(--accent)',
                                                color: 'white',
                                                cursor: newProjectName.trim() ? 'pointer' : 'not-allowed',
                                                fontSize: 13,
                                                opacity: newProjectName.trim() ? 1 : 0.6,
                                            }}
                                        >
                                            Criar
                                        </button>
                                    </div>
                                </div>
                                )}

                                {/* Send to Project Modal */}
                                {showSendToProjectModal && (
                                    <div className="showSendToProjectModal"
                                         onClick={() => setShowSendToProjectModal(false)}>
                                        <div className="div-button" onClick={e => e.stopPropagation()}>

                                            <h3 style={{margin: '0 0 16px', fontSize: 16, fontWeight: 600}}>Enviar para
                                                Projeto</h3>
                                            {loadingProjects && (
                                                <div style={{
                                                    textAlign: 'center',
                                                    padding: '20px',
                                                    color: 'var(--text-secondary)'
                                                }}>
                                                    Carregando projetos...
                                                </div>
                                            )}
                                            {!loadingProjects && projects.length === 0 ? (
                                                <div style={{
                                                    textAlign: 'center',
                                                    padding: '20px',
                                                    color: 'var(--text-secondary)'
                                                }}>
                                                    <p>Nenhum projeto disponível</p>
                                                    <p style={{fontSize: 12, marginTop: 8}}>Crie um projeto primeiro</p>
                                                </div>
                                            ) : (!loadingProjects && projects.length > 0 ? (
                                                <select
                                                    value={selectedProjectId}
                                                    onChange={(e) => setSelectedProjectId(e.target.value)}
                                                    style={{
                                                        width: '100%',
                                                        padding: '10px 12px',
                                                        borderRadius: 'var(--radius)',
                                                        border: '1px solid var(--border-color)',
                                                        background: 'var(--bg-primary)',
                                                        color: 'var(--text-primary)',
                                                        fontSize: 14,
                                                        marginBottom: 16,
                                                        boxSizing: 'border-box',
                                                    }}
                                                >
                                                    <option value="">Selecione um projeto</option>
                                                    {projects.map(project => (
                                                        <option key={project.id} value={project.id}>
                                                            {project.name}
                                                        </option>
                                                    ))}
                                                </select>
                                            ) : null)}
                                            <div style={{display: 'flex', justifyContent: 'flex-end', gap: 8}}>
                                                <button
                                                    onClick={() => setShowSendToProjectModal(false)}
                                                    style={{
                                                        padding: '8px 16px',
                                                        borderRadius: 'var(--radius)',
                                                        border: '1px solid var(--border-color)',
                                                        background: 'transparent',
                                                        color: 'var(--text-secondary)',
                                                        cursor: 'pointer',
                                                        fontSize: 13,
                                                    }}
                                                >
                                                    Cancelar
                                                </button>
                                                <button
                                                    onClick={handleSendToProject}
                                                    disabled={!selectedProjectId}
                                                    style={{
                                                        padding: '8px 16px',
                                                        borderRadius: 'var(--radius)',
                                                        border: 'none',
                                                        background: 'var(--accent)',
                                                        color: 'white',
                                                        cursor: selectedProjectId ? 'pointer' : 'not-allowed',
                                                        fontSize: 13,
                                                        opacity: selectedProjectId ? 1 : 0.6,
                                                    }}
                                                >
                                                    Enviar
                                                </button>
                                            </div>
                                        </div>
                                        )}
                                    </div>
                                    </>
                                    );

                                }