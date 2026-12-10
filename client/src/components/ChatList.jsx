import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../authContext';

export function ChatList() {
  const { user } = useAuth();
  const navigate = useNavigate();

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
        Selecione uma conversa
      </h2>
      <p style={{ fontSize: 14, maxWidth: 300 }}>
        As conversas aparecem na barra lateral. Clique em "Nova conversa" ou selecione uma existente para começar.
      </p>
      {user && (
        <div style={{ marginTop: 24, padding: 16, background: 'var(--bg-tertiary)', borderRadius: 'var(--radius)', border: '1px solid var(--border-color)', maxWidth: 300 }}>
          <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 8 }}>
            Logado como: <strong>{user.name}</strong> ({user.workspace_name})
          </p>
          <p style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
            Agente ativo: <code style={{ background: 'var(--bg-primary)', padding: '2px 6px', borderRadius: 4 }}>{user.agent_id}</code>
          </p>
        </div>
      )}
    </div>
  );
}