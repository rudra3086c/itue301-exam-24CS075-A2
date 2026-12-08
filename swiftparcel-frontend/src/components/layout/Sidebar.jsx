import { NavLink, Link, useNavigate } from 'react-router-dom';
import {
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Package,
  Truck,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ROLE_LABELS, getInitials } from '../../lib/format';
import styles from './Sidebar.module.css';

const NAV_ITEMS = {
  customer: [
    { to: '/book', label: 'Book a Parcel', icon: Package },
    { to: '/my-parcels', label: 'My Parcels', icon: ClipboardList },
  ],
  agent: [{ to: '/agent', label: 'Agent Panel', icon: Truck }],
  admin: [{ to: '/admin', label: 'Admin Dashboard', icon: LayoutDashboard, extension: true }],
};

const HOME_BY_ROLE = {
  customer: '/my-parcels',
  agent: '/agent',
  admin: '/admin',
};

export default function Sidebar({ open, onClose }) {
  const { role, customer, logout } = useAuth();
  const navigate = useNavigate();
  const items = NAV_ITEMS[role] || [];

  function handleLogout() {
    logout();
    onClose();
    navigate('/');
  }

  return (
    <aside
      className={`${styles.sidebar} ${open ? styles.open : ''}`}
      aria-label="Primary navigation"
    >
      <div className={styles.brandRow}>
        <Link to={HOME_BY_ROLE[role] || '/'} className={styles.brand} onClick={onClose}>
          <span className={styles.logo}>
            <Truck size={20} aria-hidden="true" />
          </span>
          <span className={styles.wordmark}>SwiftParcel</span>
        </Link>
        <button
          type="button"
          className={styles.closeBtn}
          onClick={onClose}
          aria-label="Close navigation"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <nav className={styles.nav}>
        <span className={styles.navLabel}>Workspace</span>
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `${styles.navItem} ${isActive ? styles.active : ''}`
              }
              onClick={onClose}
            >
              <Icon size={18} aria-hidden="true" />
              <span className={styles.navText}>{item.label}</span>
              {item.extension && <span className={styles.extension}>Extension</span>}
            </NavLink>
          );
        })}
      </nav>

      <div className={styles.footer}>
        <div className={styles.user}>
          <span className={styles.avatar} aria-hidden="true">
            {getInitials(customer?.name || customer?.email)}
          </span>
          <div className={styles.userText}>
            <span className={styles.userName}>{customer?.name || customer?.email}</span>
            <span className={styles.userRole}>{ROLE_LABELS[role] || role}</span>
          </div>
        </div>
        <button type="button" className={styles.logout} onClick={handleLogout}>
          <LogOut size={16} aria-hidden="true" />
          Logout
        </button>
      </div>
    </aside>
  );
}
