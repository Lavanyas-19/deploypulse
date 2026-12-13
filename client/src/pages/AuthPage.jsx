import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const DEMO = { email: 'demo@deploypulse.dev', password: 'demo12345' };

export default function AuthPage({ mode }) {
  const isLogin = mode === 'login';
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    setSubmitting(true);
    try {
      if (isLogin) await login(form.email, form.password);
      else await register(form.name, form.email, form.password);
      navigate(location.state?.from?.pathname || '/', { replace: true });
    } catch (err) {
      setError(err.message);
      setFieldErrors(Object.fromEntries((err.errors || []).map((x) => [x.field, x.message])));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrap">
      <form className="card auth-card" onSubmit={onSubmit} noValidate>
        <h1>DeployPulse</h1>
        <p className="muted">{isLogin ? 'Sign in to see your delivery metrics' : 'Create an account to start tracking'}</p>

        {error && <div className="alert">{error}</div>}

        {!isLogin && (
          <label>
            Name
            <input name="name" value={form.name} onChange={update} autoComplete="name" />
            {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}
          </label>
        )}

        <label>
          Email
          <input name="email" type="email" value={form.email} onChange={update} autoComplete="email" />
          {fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}
        </label>

        <label>
          Password
          <input
            name="password"
            type="password"
            value={form.password}
            onChange={update}
            autoComplete={isLogin ? 'current-password' : 'new-password'}
          />
          {fieldErrors.password && <span className="field-error">{fieldErrors.password}</span>}
        </label>

        <button className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Please wait…' : isLogin ? 'Sign in' : 'Create account'}
        </button>

        {isLogin && (
          <button type="button" className="btn btn-ghost" onClick={() => setForm({ ...form, ...DEMO })}>
            Fill in demo account
          </button>
        )}

        <p className="muted center">
          {isLogin ? (
            <>No account? <Link to="/register">Register</Link></>
          ) : (
            <>Already registered? <Link to="/login">Sign in</Link></>
          )}
        </p>
      </form>
    </div>
  );
}