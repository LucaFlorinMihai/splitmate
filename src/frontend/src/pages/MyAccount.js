import React, { useState } from 'react';
import { changePassword, updateProfile } from '../api';
import { getSession, updateSession } from '../session';
import { usePageTitle } from '../usePageTitle';
import { TextField } from '../components/Field';
import AppHeader from '../components/AppHeader';
import './Dashboard.css';

/** Formular cu buton propriu și mesaj de rezultat. */
function AccountForm({ title, submitLabel, canSubmit, onSubmit, children }) {
    const [busy, setBusy] = useState(false);
    const [result, setResult] = useState({ ok: true, text: '' });

    const handleSubmit = async (event) => {
        event.preventDefault();
        setBusy(true);
        setResult({ ok: true, text: '' });
        try {
            setResult({ ok: true, text: await onSubmit() });
        } catch (err) {
            setResult({ ok: false, text: err.message });
        } finally {
            setBusy(false);
        }
    };

    return (
        <form className="account-form" onSubmit={handleSubmit}>
            <h2>{title}</h2>
            <div className="account-fields">
                {children}
                <div className={result.ok ? 'form-success' : 'form-error'} role="status">{result.text}</div>
                <button type="submit" className="button button-primary" disabled={busy || !canSubmit}>
                    {busy ? 'Se salvează…' : submitLabel}
                </button>
            </div>
        </form>
    );
}

function MyAccount() {
    usePageTitle('Contul meu');
    const [session] = useState(getSession);
    const [profile, setProfile] = useState({ username: session.username, email: session.email });
    const [saved, setSaved] = useState(profile);
    const [passwords, setPasswords] = useState({ current: '', next: '' });

    const saveProfile = async () => {
        const updated = await updateProfile(session.id, { username: profile.username.trim(), email: profile.email.trim() });
        const next = { username: updated.username, email: updated.email };
        updateSession(next);
        setProfile(next);
        setSaved(next);
        return 'Profilul a fost salvat.';
    };

    const savePassword = async () => {
        await changePassword(session.id, { currentPassword: passwords.current, newPassword: passwords.next });
        setPasswords({ current: '', next: '' });
        return 'Parola a fost schimbată.';
    };

    const profileChanged = profile.username.trim() !== saved.username || profile.email.trim() !== saved.email;

    return (
        <div className="app">
            <AppHeader username={saved.username} />
            <main className="app-main account">
                <h1>Contul meu</h1>
                <AccountForm title="Profil" submitLabel="Salvează profilul" onSubmit={saveProfile}
                    canSubmit={profileChanged && profile.username.trim() && profile.email.trim()}>
                    <TextField label="Nume" autoComplete="username" maxLength={50} value={profile.username}
                        onChange={(event) => setProfile({ ...profile, username: event.target.value })} />
                    <TextField label="Email" type="email" autoComplete="email" value={profile.email}
                        hint="Prietenii te găsesc după acest email."
                        onChange={(event) => setProfile({ ...profile, email: event.target.value })} />
                </AccountForm>
                <AccountForm title="Parolă" submitLabel="Schimbă parola" onSubmit={savePassword}
                    canSubmit={passwords.current && passwords.next.length >= 6}>
                    <TextField label="Parola curentă" type="password" autoComplete="current-password" value={passwords.current}
                        onChange={(event) => setPasswords({ ...passwords, current: event.target.value })} />
                    <TextField label="Parola nouă" type="password" autoComplete="new-password" value={passwords.next}
                        hint="Minimum 6 caractere."
                        onChange={(event) => setPasswords({ ...passwords, next: event.target.value })} />
                </AccountForm>
            </main>
        </div>
    );
}

export default MyAccount;
