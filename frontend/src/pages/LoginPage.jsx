import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import {
  CalendarCheck,
  CircleAlert,
  Eye,
  EyeOff,
  HeartPulse,
  LoaderCircle,
  Lock,
  Mail,
  Moon,
  Phone,
  ShieldCheck,
  Sun,
  User,
  Video,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';

const EMPTY = { name: '', email: '', phone: '', password: '' };

export default function LoginPage() {
  const { token, role, login } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const showToast = useToast();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState(EMPTY);
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const isRegister = mode === 'register';

  // Redirects both after a successful login and when already signed in.
  if (token) return <Navigate to={role === 'doctor' ? '/doctor' : '/dashboard'} replace />;

  const change = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    if (error) setError('');
  };

  const switchMode = (next) => {
    setMode(next);
    setError('');
    setFieldErrors({});
  };

  const validate = () => {
    const errs = {};
    if (isRegister && !form.name.trim()) errs.name = 'Full name is required.';
    if (isRegister && !/^\d{10}$/.test(form.phone.trim())) errs.phone = 'Enter a valid 10-digit phone number.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errs.email = 'Enter a valid email address.';
    if (form.password.length < 6) errs.password = 'Password must be at least 6 characters.';
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!validate()) return;

    setBusy(true);
    try {
      if (isRegister) await api('/auth/register', { method: 'POST', body: form });
      const data = await api('/auth/login', {
        method: 'POST',
        body: { email: form.email, password: form.password },
      });
      showToast(`Welcome, ${data.user.name}`);
      login(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <section className="auth-visual">
        <div className="auth-visual-inner">
          <div className="auth-brand">
            <span className="brand-mark"><HeartPulse size={20} /></span>
            <span>MediSlot</span>
          </div>
          <h1 className="auth-hero-title">Healthcare scheduling built for zero wait times.</h1>
          <p className="auth-hero-sub">
            Book verified specialists in seconds, switch seamlessly between clinic and video visits, and track every step of your care.
          </p>
          <div className="auth-features">
            <div className="auth-feature-item">
              <span className="auth-feature-icon"><CalendarCheck size={18} /></span>
              <div>
                <strong>Conflict-free time slots</strong>
                <span>Real-time slot locking prevents double-booked clinic visits.</span>
              </div>
            </div>
            <div className="auth-feature-item">
              <span className="auth-feature-icon"><Video size={18} /></span>
              <div>
                <strong>20% savings on video visits</strong>
                <span>Consult from home at 80% of the standard consultation fee.</span>
              </div>
            </div>
            <div className="auth-feature-item">
              <span className="auth-feature-icon"><ShieldCheck size={18} /></span>
              <div>
                <strong>Role-protected clinic workflow</strong>
                <span>Private patient history with live doctor queue status updates.</span>
              </div>
            </div>
          </div>
        </div>
        <div className="auth-visual-foot">
          <span>Multi-Speciality Clinic Platform</span>
          <span>•</span>
          <span>09:00 – 12:30 Daily Slots</span>
        </div>
      </section>

      <section className="auth-form-panel">
        <button
          type="button"
          className="icon-btn auth-theme-toggle"
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          onClick={toggleTheme}
        >
          {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
        </button>

        <form className="card auth-card" onSubmit={submit} noValidate>
          <div className="tabs">
            <button type="button" className={isRegister ? '' : 'active'} onClick={() => switchMode('login')}>
              Sign in
            </button>
            <button type="button" className={isRegister ? 'active' : ''} onClick={() => switchMode('register')}>
              Register
            </button>
          </div>

          <h2 style={{ marginBottom: 4 }}>{isRegister ? 'Create a patient account' : 'Welcome back'}</h2>
          <p className="muted" style={{ margin: '0 0 20px' }}>
            {isRegister ? 'Sign up to book and manage your clinic appointments.' : 'Sign in with your MediSlot credentials.'}
          </p>

          {isRegister && (
            <>
              <div className="field">
                <label htmlFor="auth-name">Full name</label>
                <div className="input-wrap">
                  <span className="input-icon"><User size={16} /></span>
                  <input
                    id="auth-name"
                    name="name"
                    className={`input has-icon ${fieldErrors.name ? 'invalid' : ''}`}
                    placeholder="Aarav Patel"
                    value={form.name}
                    onChange={change}
                    required
                  />
                </div>
                {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}
              </div>

              <div className="field">
                <label htmlFor="auth-phone">Phone number</label>
                <div className="input-wrap">
                  <span className="input-icon"><Phone size={16} /></span>
                  <input
                    id="auth-phone"
                    name="phone"
                    className={`input has-icon ${fieldErrors.phone ? 'invalid' : ''}`}
                    placeholder="9876543210"
                    inputMode="numeric"
                    value={form.phone}
                    onChange={change}
                    required
                  />
                </div>
                {fieldErrors.phone && <span className="field-error">{fieldErrors.phone}</span>}
              </div>
            </>
          )}

          <div className="field">
            <label htmlFor="auth-email">Email address</label>
            <div className="input-wrap">
              <span className="input-icon"><Mail size={16} /></span>
              <input
                id="auth-email"
                type="email"
                name="email"
                className={`input has-icon ${fieldErrors.email ? 'invalid' : ''}`}
                placeholder="you@example.com"
                value={form.email}
                onChange={change}
                required
              />
            </div>
            {fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}
          </div>

          <div className="field">
            <label htmlFor="auth-password">Password</label>
            <div className="input-wrap">
              <span className="input-icon"><Lock size={16} /></span>
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                name="password"
                className={`input has-icon has-suffix ${fieldErrors.password ? 'invalid' : ''}`}
                placeholder="Minimum 6 characters"
                value={form.password}
                onChange={change}
                required
              />
              <button
                type="button"
                className="input-suffix-btn"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((s) => !s)}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {fieldErrors.password && <span className="field-error">{fieldErrors.password}</span>}
          </div>

          {error && (
            <div className="alert error" role="alert">
              <CircleAlert size={17} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{error}</span>
            </div>
          )}

          <button type="submit" className="btn primary block" disabled={busy}>
            {busy && <LoaderCircle size={16} className="spin" />}
            {busy ? 'Please wait…' : isRegister ? 'Create patient account' : 'Sign in to MediSlot'}
          </button>
        </form>
      </section>
    </div>
  );
}
