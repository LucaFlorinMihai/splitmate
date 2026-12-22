import React, { useEffect } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { SESSION_EXPIRED_EVENT } from './api';
import { getSession } from './session';
import { usePageTitle } from './usePageTitle';
import Home from './pages/Home';
import Register from './pages/Register';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import MyAccount from './pages/MyAccount';

function SignedIn({ children }) {
    return getSession() ? children : <Navigate to="/login" replace />;
}

function SignedOut({ children }) {
    return getSession() ? <Navigate to="/dashboard" replace /> : children;
}

function SessionWatcher() {
    const navigate = useNavigate();

    useEffect(() => {
        const handleExpired = () => navigate('/login', { replace: true, state: { expired: true } });
        window.addEventListener(SESSION_EXPIRED_EVENT, handleExpired);
        return () => window.removeEventListener(SESSION_EXPIRED_EVENT, handleExpired);
    }, [navigate]);

    return null;
}

function NotFound() {
    usePageTitle('Pagină inexistentă');
    return (
        <main className="not-found">
            <h1>Pagina nu există</h1>
            <p>Adresa este greșită sau pagina a fost mutată.</p>
            <Link className="button button-primary" to="/">Mergi la prima pagină</Link>
        </main>
    );
}

function App() {
    return (
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
            <SessionWatcher />
            <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/register" element={<SignedOut><Register /></SignedOut>} />
                <Route path="/login" element={<SignedOut><Login /></SignedOut>} />
                <Route path="/dashboard/:section?" element={<SignedIn><Dashboard /></SignedIn>} />
                <Route path="/my-account" element={<SignedIn><MyAccount /></SignedIn>} />
                <Route path="*" element={<NotFound />} />
            </Routes>
        </BrowserRouter>
    );
}

export default App;
