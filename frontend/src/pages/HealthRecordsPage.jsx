import { useEffect, useState } from 'react';
import { CalendarClock, FileHeart, LoaderCircle, Save, Stethoscope } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import StatusBadge from '../components/StatusBadge';
import { ErrorState, Loader } from '../components/Feedback';
import { formatDate, formatTimeSlot } from '../utils/helpers';

const EMPTY_RECORD = {
  dateOfBirth: '',
  gender: '',
  bloodGroup: '',
  heightCm: '',
  weightKg: '',
  allergies: '',
  conditions: '',
  medications: '',
  emergencyContactName: '',
  emergencyContactPhone: '',
};

export default function HealthRecordsPage() {
  const { token, logout } = useAuth();
  const showToast = useToast();
  const [record, setRecord] = useState(EMPTY_RECORD);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api('/profile', { token }), api('/appointments/my', { token })])
      .then(([profileData, apptData]) => {
        if (profileData.healthRecord) {
          const r = profileData.healthRecord;
          setRecord({
            dateOfBirth: r.dateOfBirth || '',
            gender: r.gender || '',
            bloodGroup: r.bloodGroup || '',
            heightCm: r.heightCm ?? '',
            weightKg: r.weightKg ?? '',
            allergies: r.allergies || '',
            conditions: r.conditions || '',
            medications: r.medications || '',
            emergencyContactName: r.emergencyContactName || '',
            emergencyContactPhone: r.emergencyContactPhone || '',
          });
        }
        setHistory(apptData.appointments || []);
      })
      .catch((err) => {
        if (err.status === 401) logout();
        else setError('Unable to load your health records. Please try again.');
      })
      .finally(() => setLoading(false));
  }, [token]);

  const change = (e) => setRecord((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    if (record.emergencyContactPhone && !/^\d{10}$/.test(record.emergencyContactPhone.trim())) {
      return showToast('Emergency contact phone must be 10 digits.', 'error');
    }
    setSaving(true);
    try {
      await api('/profile', { method: 'PUT', token, body: record });
      showToast('Health records updated');
    } catch (err) {
      if (err.status === 401) logout();
      else showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loader text="Loading health records…" />;
  if (error) return <ErrorState message={error} />;

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Health Records</h1>
          <p className="muted">Private patient health details and consultation visit history.</p>
        </div>
      </div>

      <section className="card section-card">
        <div className="section-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <FileHeart size={18} style={{ color: 'var(--primary)' }} />
            <h2>Current Health Snapshot</h2>
          </div>
          <span className="muted">Private to your account</span>
        </div>

        <div className="health-summary-grid">
          <div className="health-kv">
            <div className="health-kv-label">Date of Birth</div>
            <div className="health-kv-val">{record.dateOfBirth || 'Not Recorded'}</div>
          </div>
          <div className="health-kv">
            <div className="health-kv-label">Gender</div>
            <div className="health-kv-val">{record.gender || 'Not Recorded'}</div>
          </div>
          <div className="health-kv">
            <div className="health-kv-label">Blood Group</div>
            <div className="health-kv-val">{record.bloodGroup || 'Not Recorded'}</div>
          </div>
          <div className="health-kv">
            <div className="health-kv-label">Height / Weight</div>
            <div className="health-kv-val">
              {record.heightCm || record.weightKg
                ? `${record.heightCm || '—'} cm / ${record.weightKg || '—'} kg`
                : 'Not Recorded'}
            </div>
          </div>
          <div className="health-kv">
            <div className="health-kv-label">Allergies</div>
            <div className="health-kv-val">{record.allergies || 'Not Recorded'}</div>
          </div>
          <div className="health-kv">
            <div className="health-kv-label">Conditions</div>
            <div className="health-kv-val">{record.conditions || 'Not Recorded'}</div>
          </div>
          <div className="health-kv">
            <div className="health-kv-label">Medications</div>
            <div className="health-kv-val">{record.medications || 'Not Recorded'}</div>
          </div>
          <div className="health-kv">
            <div className="health-kv-label">Emergency Contact</div>
            <div className="health-kv-val">
              {record.emergencyContactName || record.emergencyContactPhone
                ? `${record.emergencyContactName || 'Contact'} (${record.emergencyContactPhone || '—'})`
                : 'Not Recorded'}
            </div>
          </div>
        </div>
      </section>

      <div className="two-col-grid">
        <form className="card" onSubmit={save}>
          <h2 style={{ marginBottom: 16 }}>Update Health Information</h2>
          <div className="two-col-grid">
            <div className="field">
              <label htmlFor="hr-dob">Date of Birth</label>
              <input id="hr-dob" type="date" name="dateOfBirth" className="input" value={record.dateOfBirth} onChange={change} />
            </div>
            <div className="field">
              <label htmlFor="hr-gender">Gender</label>
              <select id="hr-gender" name="gender" className="input" value={record.gender} onChange={change}>
                <option value="">Not Recorded</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
                <option value="Prefer not to say">Prefer not to say</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="hr-blood">Blood Group</label>
              <select id="hr-blood" name="bloodGroup" className="input" value={record.bloodGroup} onChange={change}>
                <option value="">Not Recorded</option>
                {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                  <option key={bg} value={bg}>{bg}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="hr-height">Height (cm)</label>
              <input id="hr-height" type="number" min="0" max="300" name="heightCm" className="input" placeholder="e.g. 172" value={record.heightCm} onChange={change} />
            </div>
            <div className="field">
              <label htmlFor="hr-weight">Weight (kg)</label>
              <input id="hr-weight" type="number" min="0" max="500" name="weightKg" className="input" placeholder="e.g. 68" value={record.weightKg} onChange={change} />
            </div>
            <div className="field">
              <label htmlFor="hr-allergies">Allergies</label>
              <input id="hr-allergies" name="allergies" className="input" placeholder="e.g. Penicillin, Peanuts" value={record.allergies} onChange={change} />
            </div>
          </div>

          <div className="field">
            <label htmlFor="hr-conditions">Existing Medical Conditions</label>
            <input id="hr-conditions" name="conditions" className="input" placeholder="e.g. Hypertension, Asthma" value={record.conditions} onChange={change} />
          </div>

          <div className="field">
            <label htmlFor="hr-meds">Current Medications</label>
            <input id="hr-meds" name="medications" className="input" placeholder="e.g. Vitamin D3" value={record.medications} onChange={change} />
          </div>

          <div className="two-col-grid">
            <div className="field">
              <label htmlFor="hr-ec-name">Emergency Contact Name</label>
              <input id="hr-ec-name" name="emergencyContactName" className="input" placeholder="Contact person" value={record.emergencyContactName} onChange={change} />
            </div>
            <div className="field">
              <label htmlFor="hr-ec-phone">Emergency Contact Phone</label>
              <input id="hr-ec-phone" name="emergencyContactPhone" className="input" inputMode="numeric" placeholder="10-digit phone" value={record.emergencyContactPhone} onChange={change} />
            </div>
          </div>

          <button type="submit" className="btn primary" disabled={saving}>
            {saving ? <LoaderCircle size={16} className="spin" /> : <Save size={16} />}
            {saving ? 'Saving…' : 'Save Health Records'}
          </button>
        </form>

        <section className="card">
          <div className="section-head">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Stethoscope size={18} style={{ color: 'var(--primary)' }} />
              <h2>Medical Visit History</h2>
            </div>
            <span className="muted">{history.length} total</span>
          </div>

          {!history.length ? (
            <p className="muted" style={{ margin: 0 }}>Not Recorded — no consultations have been booked yet.</p>
          ) : (
            <div style={{ display: 'grid', gap: 10 }}>
              {history.map((a) => (
                <div
                  key={a._id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                    padding: '12px 14px',
                    borderRadius: 10,
                    background: 'var(--surface-muted)',
                    border: '1px solid var(--border)',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600 }}>{a.doctorId?.name || 'Doctor'}</div>
                    <div className="muted" style={{ fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                      <CalendarClock size={13} />
                      {formatDate(a.date)} · {formatTimeSlot(a.timeSlot)} · {a.doctorId?.specialization || a.visitType}
                    </div>
                  </div>
                  <StatusBadge status={a.status} />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
