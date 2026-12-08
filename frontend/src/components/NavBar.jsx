import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import {
  CalendarPlus,
  ClipboardList,
  FileHeart,
  HeartPulse,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Stethoscope,
  Sun,
  UserCog,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const PAGE_TITLES = {
  '/dashboard': 'Patient Dashboard',
  '/book': 'Book Appointment',
  '/my-appointments': 'My Appointments',
  '/doctors': 'Find Doctors',
  '/health-records': 'Health Records',
  '/profile': 'My Profile',
  '/doctor': 'Doctor Panel',
};

export default function NavBar({ collapsed = false, onToggleCollapse, children }) {
  const { user, token, role, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const portalLinks =
    role === 'doctor'
      ? [{ to: '/doctor', label: 'Doctor Panel', Icon: Stethoscope }]
      : [
          { to: '/dashboard', label: 'Dashboard', Icon: LayoutDashboard },
          { to: '/book', label: 'Book Appointment', Icon: CalendarPlus },
          { to: '/my-appointments', label: 'My Appointments', Icon: ClipboardList },
          { to: '/doctors', label: 'Find Doctors', Icon: Search },
          { to: '/health-records', label: 'Health Records', Icon: FileHeart },
        ];

  const handleLogout = () => {
    setMobileOpen(false);
    logout();
    navigate('/');
  };

  const initials = (user?.name || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <>
      {mobileOpen && <div className="mobile-backdrop" onClick={() => setMobileOpen(false)} />}

      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`} style={mobileOpen ? { transform: 'translateX(0)' } : undefined}>
        <div className="sidebar-head">
          <Link to={role === 'doctor' ? '/doctor' : '/dashboard'} className="brand" onClick={() => setMobileOpen(false)}>
            <span className="brand-mark"><HeartPulse size={18} /></span>
            <span className="brand-text">MediSlot</span>
          </Link>
          {onToggleCollapse && (
            <button
              type="button"
              className="icon-btn collapse-btn desktop-collapse-btn"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              onClick={onToggleCollapse}
            >
              {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
            </button>
          )}
          <button
            type="button"
            className="icon-btn mobile-menu-btn"
            aria-label="Close navigation"
            onClick={() => setMobileOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Primary navigation">
          <div className="sidebar-section-title">{role === 'doctor' ? 'Clinic' : 'Patient Portal'}</div>
          {token &&
            portalLinks.map(({ to, label, Icon }) => (
              <Link
                key={to}
                to={to}
                className={`nav-item ${pathname === to ? 'active' : ''}`}
                title={collapsed ? label : undefined}
                onClick={() => setMobileOpen(false)}
              >
                <Icon size={19} />
                <span className="nav-label">{label}</span>
              </Link>
            ))}

          <div className="sidebar-section-title" style={{ marginTop: 12 }}>Account</div>
          {token && role !== 'doctor' && (
            <Link
              to="/profile"
              className={`nav-item ${pathname === '/profile' ? 'active' : ''}`}
              title={collapsed ? 'My Profile' : undefined}
              onClick={() => setMobileOpen(false)}
            >
              <UserCog size={19} />
              <span className="nav-label">My Profile</span>
            </Link>
          )}
          <button
            type="button"
            className="nav-item"
            style={{ border: 0, background: 'transparent', width: '100%', textAlign: 'left', cursor: 'pointer', font: 'inherit' }}
            title={collapsed ? 'Toggle theme' : undefined}
            onClick={toggleTheme}
          >
            {theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
            <span className="nav-label">{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
          </button>
        </nav>

        {token && (
          <div className="sidebar-foot">
            <div className="sidebar-user">
              <div className="user-avatar">{initials}</div>
              <div className="sidebar-user-meta">
                <div className="sidebar-user-name">{user?.name}</div>
                <div className="sidebar-user-role">{role}</div>
              </div>
            </div>
            <button type="button" className="btn ghost block" onClick={handleLogout} title="Sign out">
              <LogOut size={16} />
              <span className="nav-label">Sign Out</span>
            </button>
          </div>
        )}
      </aside>

      <div className="shell-main">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="icon-btn mobile-menu-btn"
              aria-label="Open navigation"
              onClick={() => setMobileOpen(true)}
            >
              <Menu size={18} />
            </button>
            {collapsed && onToggleCollapse && (
              <button
                type="button"
                className="icon-btn desktop-collapse-btn"
                aria-label="Expand sidebar"
                onClick={onToggleCollapse}
              >
                <PanelLeftOpen size={17} />
              </button>
            )}
            <span className="topbar-title">{PAGE_TITLES[pathname] || 'MediSlot'}</span>
          </div>

          <div className="topbar-actions">
            {role === 'patient' && pathname !== '/book' && (
              <Link to="/book" className="btn primary sm">
                <CalendarPlus size={15} />
                <span>Book Visit</span>
              </Link>
            )}
            <button
              type="button"
              className="icon-btn"
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              onClick={toggleTheme}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </button>
          </div>
        </header>
        {children}
      </div>
    </>
  );
}
