import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { login } from '../api';
import { startSession } from '../session';
import { usePageTitle } from '../usePageTitle';
import { Checkbox, TextField } from '../components/Field';
import AuthLayout from './AuthLayout';

function Login() {
    usePageTitle('Intră în cont');
    const navigate = useNavigate();
    const expired = useLocation().state?.expired;
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [remember, setRemember] = useState(true);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(expired ? 'Sesiunea a expirat. Intră din nou în cont.' : '');

    const handleSubmit = async (event) => {
        event.preventDefault();
        setBusy(true);
        setError('');
        try {
            startSession(await login({ email: email.trim(), password }), remember);
            navigate('/dashboard');
        } catch (err) {
            setError(err.message);
            setBusy(false);
        }
    };

    return (
        <AuthLayout title="Intră în cont">
            <form onSubmit={handleSubmit}>
                <TextField label="Email" type="email" name="email" autoComplete="email" required
                    value={email} onChange={(event) => setEmail(event.target.value)} />
                <TextField label="Parolă" type={showPassword ? 'text' : 'password'} name="password" autoComplete="current-password" required
                    value={password} onChange={(event) => setPassword(event.target.value)} />
                <Checkbox label="Arată parola" checked={showPassword} onChange={(event) => setShowPassword(event.target.checked)} />
                <Checkbox label="Ține-mă minte pe acest dispozitiv" checked={remember} onChange={(event) => setRemember(event.target.checked)} />
                <div className="form-error" role="alert">{error}</div>
                <button type="submit" className="button button-primary button-large" disabled={busy || !email.trim() || !password}>
                    {busy ? 'Se verifică…' : 'Intră în cont'}
                </button>
            </form>
            <p>Nu ai cont? <Link to="/register">Creează unul</Link></p>
        </AuthLayout>
    );
}

export default Login;
