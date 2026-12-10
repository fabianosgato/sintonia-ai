import { useState } from 'react';
import { useAuth } from '../authContext';
import { useNavigate } from 'react-router-dom';

const containerStyle = {
  minHeight: '100vh',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '20px',
};

const cardStyle = {
  width: '100%',
  maxWidth: 420,
};

const headerStyle = {
  textAlign: 'center',
  marginBottom: 28,
};

const logoStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 10,
  marginBottom: 16,
};

const titleStyle = {
  fontSize: 28,
  fontWeight: 700,
  marginBottom: 8,
  background: 'linear-gradient(135deg, var(--accent), #79b8ff)',
  WebkitBackgroundClip: 'text',
  WebkitTextFillColor: 'transparent',
  backgroundClip: 'text',
};

const subtitleStyle = {
  color: 'var(--text-secondary)',
  fontSize: 15,
};

const errorStyle = {
  background: 'rgba(248, 81, 73, 0.1)',
  border: '1px solid var(--error)',
  color: 'var(--error)',
  padding: 12,
  borderRadius: 'var(--radius)',
  marginBottom: 16,
  fontSize: 14,
};

const inputGroupStyle = {
  marginBottom: 16,
};

const inputGroupStyle2 = {
  marginBottom: 20,
};

const labelStyle = {
  display: 'block',
  marginBottom: 6,
  fontSize: 13,
  fontWeight: 500,
  color: 'var(--text-secondary)',
};

const buttonStyle = {
  width: '100%',
  padding: '12px 16px',
  fontSize: 15,
};

const footerStyle = {
  marginTop: 24,
  paddingTop: 20,
  borderTop: '1px solid var(--border-color)',
  fontSize: 12,
  color: 'var(--text-secondary)',
};

const userCardStyle = {
  background: 'var(--bg-tertiary)',
  border: '1px solid var(--border-color)',
  borderRadius: 'var(--radius)',
  padding: '12px 16px',
  marginTop: 8,
  fontSize: 12,
  textAlign: 'left',
};

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/chat');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={containerStyle}>
      <div className="card" style={cardStyle}>
        <div style={headerStyle}>
          <div style={logoStyle}>
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--accent)' }}>
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
            <span style={titleStyle}>SintoniaAI</span>
          </div>
          <p style={subtitleStyle}>Sua família, seus agentes, mesma sintonia</p>
        </div>

        {error && (
          <div style={errorStyle}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={inputGroupStyle}>
            <label htmlFor="email" style={labelStyle}>Email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="esposa@exemplo.com"
              required
              autoComplete="email"
            />
          </div>

          <div style={inputGroupStyle2}>
            <label htmlFor="password" style={labelStyle}>Senha</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              autoComplete="current-password"
            />
          </div>

          <button
            type="submit"
            className="btn-primary"
            style={buttonStyle}
            disabled={loading}
          >
            {loading ? 'Entrando...' : 'Entrar'}
          </button>
        </form>

        <div style={footerStyle}>
          <p><strong>Usuários de teste:</strong></p>
          <div style={userCardStyle}>
            <p><strong>esposa@exemplo.com</strong> / senha123 → lora-assistent 🌻</p>
            <p><strong>filha@exemplo.com</strong> / senha123 → artsaShop-Assistent 🛍️</p>
            <p><strong>admin@exemplo.com</strong> / admin123 → main (admin) 🤖</p>
          </div>
        </div>
      </div>
    </div>
  );
}