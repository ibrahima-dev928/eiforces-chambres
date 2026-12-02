import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import Logo from '../components/Logo.jsx';

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(email.trim(), password);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="login">
      <section className="login-side">
        <Logo onDark />
        <div>
          <h2>Les chambres, les stagiaires et les travaux au même endroit.</h2>
          <p>Suivez l'occupation des bâtiments, affectez un stagiaire en quelques clics et gardez la trace des rénovations.</p>
        </div>
        <small style={{ color: '#7f95a4' }}>Accès réservé au personnel autorisé.</small>
      </section>
      <section className="login-form">
        <form onSubmit={submit}>
          <div>
            <h1>Connexion</h1>
            <p className="muted">Entrez vos identifiants administrateur.</p>
          </div>
          {error && <div className="form-error" role="alert">{error}</div>}
          <label className="field">
            <span>Adresse e-mail</span>
            <input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="field">
            <span>Mot de passe</span>
            <input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Connexion…' : 'Se connecter'}</button>
        </form>
      </section>
    </div>
  );
}
