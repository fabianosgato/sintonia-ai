import {useState} from 'react';
import {useAuth} from '../authContext';
import {useNavigate} from 'react-router-dom';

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
    const {login} = useAuth();
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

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

    const togglePasswordVisibility = () => {
        setShowPassword(!showPassword);
    };

    return (
        <div style={containerStyle}>
            <div className="card" style={cardStyle}>
                <div style={headerStyle}>
                    <div style={logoStyle}>
                        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                             strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                             style={{color: 'var(--accent)'}}>
                            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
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
                            placeholder="seuemail@exemplo.com"
                            required
                            autoComplete="email"
                        />
                    </div>

                    <div style={inputGroupStyle2}>
                        <label htmlFor="password" style={labelStyle}>Senha</label>
                        <div style={{position: 'relative'}}>
                            <input
                                id="password"
                                type={showPassword ? 'text' : 'password'}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="••••••••"
                                required
                                autoComplete="current-password"
                                style={{paddingRight: '44px'}}
                            />
                            <button
                                type="button"
                                onClick={togglePasswordVisibility}
                                style={{
                                    position: 'absolute',
                                    right: '10px',
                                    top: '50%',
                                    transform: 'translateY(-50%)',
                                    background: 'transparent',
                                    border: 'none',
                                    color: 'var(--text-secondary)',
                                    cursor: 'pointer',
                                    padding: '4px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                }}
                                aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                            >
                                {showPassword ? (
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                                         strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <path
                                            d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
                                        <line x1="1" y1="1" x2="23" y2="23"/>
                                    </svg>
                                ) : (
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                                         strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                                        <circle cx="12" cy="12" r="3"/>
                                    </svg>
                                )}
                            </button>
                        </div>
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
                    <p><strong>Use seu usuário e senha para entrar</strong></p>
                </div>
            </div>
        </div>
    );
}