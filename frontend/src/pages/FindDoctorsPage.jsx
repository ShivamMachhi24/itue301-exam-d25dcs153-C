import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Award,
  CalendarPlus,
  Eye,
  GraduationCap,
  Languages,
  MapPin,
  Search,
  Stethoscope,
  Video,
  X,
} from 'lucide-react';
import { api } from '../api/client';
import { EmptyState, ErrorState, Loader } from '../components/Feedback';

export default function FindDoctorsPage() {
  const navigate = useNavigate();
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [specialization, setSpecialization] = useState('All');
  const [selectedDoctor, setSelectedDoctor] = useState(null);

  useEffect(() => {
    api('/doctors')
      .then((data) => setDoctors(data.doctors || []))
      .catch(() => setError('Unable to load doctors. Please try again.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader text="Loading specialists…" />;
  if (error) return <ErrorState message={error} />;

  const specializations = ['All', ...new Set(doctors.map((d) => d.specialization).filter(Boolean))];
  const q = search.trim().toLowerCase();
  const visible = doctors.filter((d) => {
    const matchSpec = specialization === 'All' || d.specialization === specialization;
    const matchQuery =
      !q ||
      d.name.toLowerCase().includes(q) ||
      d.specialization.toLowerCase().includes(q) ||
      (d.qualifications || '').toLowerCase().includes(q);
    return matchSpec && matchQuery;
  });

  const bookWithDoctor = (doctorId) => {
    navigate(`/book?doctorId=${doctorId}`);
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Find Doctors</h1>
          <p className="muted">Browse clinic specialists, review qualifications, and book a consultation.</p>
        </div>
      </div>

      <div className="card filter-bar">
        <div className="input-wrap filter-search">
          <span className="input-icon"><Search size={16} /></span>
          <input
            type="search"
            className="input has-icon"
            placeholder="Search by doctor name, specialization, or qualification…"
            aria-label="Search doctors"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="input filter-select"
          aria-label="Filter by specialization"
          value={specialization}
          onChange={(e) => setSpecialization(e.target.value)}
        >
          {specializations.map((spec) => (
            <option key={spec} value={spec}>
              {spec === 'All' ? 'Specialization: All' : spec}
            </option>
          ))}
        </select>
      </div>

      {!visible.length ? (
        <EmptyState
          icon={Stethoscope}
          title="No matching doctors found"
          description="Try clearing your search or selecting another specialization."
        />
      ) : (
        <div className="appointments-grid">
          {visible.map((d) => (
            <article key={d._id} className="card appointment-card">
              <div className="doctor-top">
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span className="doctor-avatar">{d.name.replace('Dr. ', '').charAt(0)}</span>
                  <div>
                    <div className="doctor-name">{d.name}</div>
                    <div className="doctor-spec">{d.specialization}</div>
                  </div>
                </div>
                <span className={`badge ${d.isAvailable ? 'green' : 'grey'}`}>
                  {d.isAvailable ? 'Available' : 'Unavailable'}
                </span>
              </div>

              <div style={{ display: 'grid', gap: 6, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                {d.qualifications && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <GraduationCap size={15} style={{ color: 'var(--muted)', flexShrink: 0 }} />
                    <span>{d.qualifications}</span>
                  </div>
                )}
                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <Award size={15} style={{ color: 'var(--muted)', flexShrink: 0 }} />
                  <span>{d.experienceYears ? `${d.experienceYears} years experience` : 'Specialist'}</span>
                </div>
                {d.languages?.length > 0 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <Languages size={15} style={{ color: 'var(--muted)', flexShrink: 0 }} />
                    <span>{d.languages.join(', ')}</span>
                  </div>
                )}
              </div>

              {d.bio && (
                <p className="muted" style={{ margin: 0, fontSize: '0.83rem' }}>
                  {d.bio}
                </p>
              )}

              <div className="tag-row">
                {(d.consultationTypes || ['in-person', 'video']).map((ct) => (
                  <span key={ct} className="chip">
                    {ct === 'video' ? <Video size={12} /> : <MapPin size={12} />}
                    {ct === 'video' ? 'Video (20% off)' : 'In-person'}
                  </span>
                ))}
              </div>

              <div className="doctor-foot">
                <div>
                  <span className="muted" style={{ display: 'block', fontSize: '0.75rem' }}>Consultation Fee</span>
                  <span className="doctor-fee">₹{d.consultationFee}</span>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" className="btn ghost sm" onClick={() => setSelectedDoctor(d)}>
                    <Eye size={14} />
                    View Profile
                  </button>
                  <button
                    type="button"
                    className="btn primary sm"
                    disabled={!d.isAvailable}
                    onClick={() => bookWithDoctor(d._id)}
                  >
                    <CalendarPlus size={14} />
                    Book
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {selectedDoctor && (
        <div className="overlay" onClick={() => setSelectedDoctor(null)}>
          <div
            className="card confirm-modal"
            role="dialog"
            aria-modal="true"
            aria-label={`Profile of ${selectedDoctor.name}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span className="doctor-avatar" style={{ width: 52, height: 52, fontSize: '1.25rem' }}>
                  {selectedDoctor.name.replace('Dr. ', '').charAt(0)}
                </span>
                <div>
                  <h2 style={{ fontSize: '1.25rem' }}>{selectedDoctor.name}</h2>
                  <p className="muted" style={{ margin: '2px 0 6px' }}>{selectedDoctor.specialization}</p>
                  <span className={`badge ${selectedDoctor.isAvailable ? 'green' : 'grey'}`}>
                    {selectedDoctor.isAvailable ? 'Available for Booking' : 'Currently Unavailable'}
                  </span>
                </div>
              </div>
              <button type="button" className="icon-btn" aria-label="Close profile" onClick={() => setSelectedDoctor(null)}>
                <X size={17} />
              </button>
            </div>

            {selectedDoctor.bio && (
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', margin: '0 0 16px' }}>
                {selectedDoctor.bio}
              </p>
            )}

            <div className="confirm-details-grid">
              <div>
                <div className="confirm-detail-label">Qualifications</div>
                <div className="confirm-detail-val">{selectedDoctor.qualifications || 'Not Recorded'}</div>
              </div>
              <div>
                <div className="confirm-detail-label">Experience</div>
                <div className="confirm-detail-val">
                  {selectedDoctor.experienceYears ? `${selectedDoctor.experienceYears} years` : 'Not Recorded'}
                </div>
              </div>
              <div>
                <div className="confirm-detail-label">Languages</div>
                <div className="confirm-detail-val">{selectedDoctor.languages?.join(', ') || 'English'}</div>
              </div>
              <div>
                <div className="confirm-detail-label">Consultation Fee</div>
                <div className="confirm-detail-val" style={{ color: 'var(--primary)' }}>
                  ₹{selectedDoctor.consultationFee} (₹{Math.round(selectedDoctor.consultationFee * 0.8)} video)
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn ghost" onClick={() => setSelectedDoctor(null)}>Close</button>
              <button
                type="button"
                className="btn primary"
                disabled={!selectedDoctor.isAvailable}
                onClick={() => bookWithDoctor(selectedDoctor._id)}
              >
                <CalendarPlus size={16} />
                Book Consultation
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
