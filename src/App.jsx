import {Navigate, Route, Routes} from 'react-router-dom';
import {useAuth} from './authContext';
import {ChatLayout} from './components/ChatLayout';
import {Login} from './components/Login';
import {ChatView} from './components/ChatView';
import {ChatList} from './components/ChatList';

function PrivateRoute({children}) {
    const {user, loading} = useAuth();

    if (loading) {
        return (
            <div style={{
                minHeight: '100vh',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'var(--bg-primary)',
            }}>
                <div style={{color: 'var(--text-secondary)', fontSize: 18}}>Carregando... (loading=true)</div>
            </div>
        );
    }

    return user ? children : <Navigate to="/login" replace/>;

}

function PublicRoute({children}) {
    const {user, loading} = useAuth();

    if (loading) {
        return (
            <div style={{
                minHeight: '100vh',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'var(--bg-primary)',
            }}>
                <div style={{color: 'var(--text-secondary)', fontSize: 18}}>Carregando... (loading=true)</div>
            </div>
        );
    }

    console.log('[App] PublicRoute - user:', user, '| loading:', loading);
    return user ? <Navigate to="/chat" replace/> : children;
}

// Debug component to show auth state visually
function AuthDebug() {
    const {user, loading, refreshUser} = useAuth();
    return (
        <div style={{
            position: 'fixed',
            bottom: 150,
            left: 10,
            padding: '10px 15px',
            background: 'rgba(0,0,0,0.8)',
            color: '#0f0',
            fontSize: 11,
            fontFamily: 'monospace',
            borderRadius: 4,
            zIndex: 9999,
            border: '1px solid #0f0',
        }}>
            <div>user: {user ? user.name : 'null'}</div>
            <div>loading: {loading.toString()}</div>
            <div>token: {localStorage.getItem('token') ? 'SIM' : 'NÃO'}</div>
            <button onClick={refreshUser} style={{
                marginTop: 8, padding: '4px 8px', background: '#0f0', color: '#000',
                border: 'none', borderRadius: 3, cursor: 'pointer', fontSize: 10
            }}>Refresh
            </button>
        </div>
    );
}

export default function App() {
    return (
        <>
            <Routes>
                <Route path="/login" element={<PublicRoute><Login/></PublicRoute>}/>
                <Route element={<PrivateRoute><ChatLayout/></PrivateRoute>}>
                    <Route path="/chat" element={<ChatList/>}/>
                    <Route path="/chat/:sessionId" element={<ChatView/>}/>
                </Route>
                <Route path="*" element={<Navigate to="/chat" replace/>}/>
            </Routes>
        </>
    );
}