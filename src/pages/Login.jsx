import { useState } from 'react';
import { api } from '../api.js';
import { Field, useApp } from '../ui.jsx';

export default function Login() {
  const { needsSetup, refresh } = useApp();
  const [f, setF] = useState({ name: '', username: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const input = (k, props) => <input required value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} {...props} />;
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try { await api(needsSetup ? '/first-user' : '/login', { body: f }); await refresh(); } catch (err) { setError(err.message); setBusy(false); }
  };
  return (
    <div className="login"><form className="card" onSubmit={submit}>
      <img src="/logo.png" alt="Vardan" />
      <h1>{needsSetup ? 'Create the admin account' : 'Sign in'}</h1>
      {needsSetup && <Field label="Your name">{input('name', { autoFocus: true })}</Field>}
      <Field label="User name">{input('username', { autoFocus: !needsSetup, autoComplete: 'username', autoCapitalize: 'none' })}</Field>
      <Field label="Password" hint={needsSetup && 'At least 8 characters.'}>{input('password', { type: 'password', minLength: needsSetup ? 8 : undefined, autoComplete: needsSetup ? 'new-password' : 'current-password' })}</Field>
      {error && <div className="error" role="alert">{error}</div>}
      <button className="btn primary" disabled={busy}>{needsSetup ? 'Create account' : 'Sign in'}</button>
    </form></div>
  );
}
