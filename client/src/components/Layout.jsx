import { Outlet, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../authContext';

export function Layout() {
  const { user, logout } = useAuth();
  const location = useLocation();

  const navItems = [
    { path: '/chat', label: 'Chat' },
    { path: '/sessions', label: 'Sessões' },
  ];

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header style={{
        background: 'var(--bg-secondary)',
        borderBottom: '1px solid var(--border-color)',
        padding: '12px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        zIndex: 100,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <Link to="/chat" style={{ fontWeight: 700, fontSize: 18, color: 'var(--accent)', textDecoration: 'none' }}>
            🤖 Chat Proxy
          </Link>
          <nav style={{ display: 'flex', gap: 8 }}>
            {navItems.map(item => (
              <Link
                key={item.path}
                to={item.path}
                style={{
                  padding: '8px 12px',
                  borderRadius: 'var(--radius)',
                  color: location.pathname === item.path ? 'var(--accent)' : 'var(--text-secondary)',
                  background: location.pathname === item.path ? 'rgba(88, 166, 255, 0.1)' : 'transparent',
                  textDecoration: 'none',
                  fontSize: 14,
                  fontWeight: 500,
                }}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            {user?.name} ({user?.workspace_name})
          </span>
          <button onClick={logout} className="btn-secondary" style={{ padding: '6px 12px', fontSize: 13 }}>
            Sair
          </button>
        </div>
      </header>

      <main style={{ flex: 1, padding: 24, maxWidth: 900, margin: '0 auto', width: '100%' }}>
        <Outlet />
      </main>
    </div>
  );
}