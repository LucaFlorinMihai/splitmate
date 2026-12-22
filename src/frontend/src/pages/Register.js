import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { register } from '../api';
import { startSession } from '../session';
import { usePageTitle } from '../usePageTitle';
import { Checkbox, TextField } from '../components/Field';
import AuthLayout from './AuthLayout';

function Register() {
    usePageTitle('Creează cont');
    const navigate = useNavigate();
    const [form, setForm] = useState({ username: '', email: '', password: '' });
    const [showPassword, setShowPassword] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    const handleChange = (event) => setForm({ ...form, [event.target.name]: event.target.value });
    const isComplete = form.username.trim() && form.email.trim() && form.password;

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (form.password.length < 6) {
            setError('Parola trebuie să aibă minimum 6 caractere.');
            return;
        }

        setBusy(true);
        setError('');
        try {
            startSession(await register({ ...form, username: form.username.trim(), email: form.email.trim() }));
            navigate('/dashboard');
        } catch (err) {
            setError(err.message);
            setBusy(false);
        }
    };

    return (
        <AuthLayout title="Creează cont">
            <form onSubmit={handleSubmit}>
                <TextField label="Nume" name="username" autoComplete="username" required maxLength={50}
                    hint="Așa te vor vedea prietenii în grupuri."
                    value={form.username} onChange={handleChange} />
                <TextField label="Email" type="email" name="email" autoComplete="email" required
                    hint="Prietenii te adaugă după acest email."
                    value={form.email} onChange={handleChange} />
                <TextField label="Parolă" type={showPassword ? 'text' : 'password'} name="password" autoComplete="new-password" required
                    hint="Minimum 6 caractere."
                    value={form.password} onChange={handleChange} />
                <Checkbox label="Arată parola" checked={showPassword} onChange={(event) => setShowPassword(event.target.checked)} />
                <div className="form-error" role="alert">{error}</div>
                <button type="submit" className="button button-primary button-large" disabled={busy || !isComplete}>
                    {busy ? 'Se creează contul…' : 'Creează cont'}
                </button>
            </form>
            <p>Ai deja cont? <Link to="/login">Intră în cont</Link></p>
        </AuthLayout>
    );
}

export default Register;
