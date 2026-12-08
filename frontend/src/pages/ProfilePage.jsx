import { useEffect, useState } from 'react';
import { LoaderCircle, Mail, Phone, Save, ShieldCheck, User } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ErrorState, Loader } from '../components/Feedback';

export default function ProfilePage() {
  const { token, role, updateUser, logout } = useAuth();
  const showToast = useToast();
  const [form, setForm] = useState({ name: '', email: '', phone: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/profile', { token })
      .then((data) => {
        setForm({
          name: data.user?.name || '',
          email: data.user?.email || '',
          phone: data.user?.phone || '',
        });
      })
      .catch((err) => {
        if (err.status === 401) logout();
        else setError('Unable to load your profile. Please try again.');
      })
      .finally(() => setLoading(false));
  }, [token]);

  const change = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return showToast('Full name is required.', 'error');
    if (!/^\d{10}$/.test(form.phone.trim())) return showToast('Phone must be 10 digits.', 'error');

    setSaving(true);
    try {
      const data = await api('/profile', { method: 'PUT', token, body: form });
      updateUser(data.user);
      showToast('Profile updated successfully');
    } catch (err) {
      if (err.status === 401) logout();
      else showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loader text="Loading profile…" />;
  if (error) return <ErrorState message={error} />;

  const initials = (form.name || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <>
      <div className="page-header">
        <div>
          <h1>My Profile</h1>
          <p className="muted">Manage your personal contact information and account details.</p>
        </div>
      </div>

      <div className="profile-grid">
        <aside className="card" style={{ textAlign: 'center' }}>
          <div
            className="user-avatar"
            style={{ width: 72, height: 72, fontSize: '1.5rem', margin: '0 auto 14px' }}
          >
            {initials}
          </div>
          <h2 style={{ marginBottom: 4 }}>{form.name}</h2>
          <p className="muted" style={{ margin: '0 0 14px' }}>{form.email}</p>
          <span className="badge teal" style={{ textTransform: 'capitalize' }}>
            <ShieldCheck size={13} />
            {role} Account
          </span>
        </aside>

        <form className="card" onSubmit={submit}>
          <h2 style={{ marginBottom: 18 }}>Account Information</h2>

          <div className="field">
            <label htmlFor="prof-name">Full Name</label>
            <div className="input-wrap">
              <span className="input-icon"><User size={16} /></span>
              <input id="prof-name" name="name" className="input has-icon" value={form.name} onChange={change} required />
            </div>
          </div>

          <div className="field">
            <label htmlFor="prof-email">Email Address</label>
            <div className="input-wrap">
              <span className="input-icon"><Mail size={16} /></span>
              <input id="prof-email" type="email" name="email" className="input has-icon" value={form.email} onChange={change} required />
            </div>
          </div>

          <div className="field">
            <label htmlFor="prof-phone">Phone Number</label>
            <div className="input-wrap">
              <span className="input-icon"><Phone size={16} /></span>
              <input id="prof-phone" name="phone" inputMode="numeric" className="input has-icon" value={form.phone} onChange={change} required />
            </div>
          </div>

          <button type="submit" className="btn primary" disabled={saving}>
            {saving ? <LoaderCircle size={16} className="spin" /> : <Save size={16} />}
            {saving ? 'Saving changes…' : 'Save Profile'}
          </button>
        </form>
      </div>
    </>
  );
}
