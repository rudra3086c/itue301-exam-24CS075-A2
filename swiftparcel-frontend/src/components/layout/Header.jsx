import { useLocation } from 'react-router-dom';
import { Menu, Package } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ROLE_LABELS, getInitials } from '../../lib/format';
import styles from './Header.module.css';

const TITLES = {
  '/book': 'Book a parcel',
  '/my-parcels': 'My parcels',
  '/agent': 'Agent operations',
  '/admin': 'Admin dashboard',
};

export default function Header({ onMenu }) {
  const { customer, role } = useAuth();
  const { pathname } = useLocation();
  const title = TITLES[pathname] || 'SwiftParcel';

  return (
    <header className={styles.header}>
      <div className={styles.left}>
        <button
          type="button"
          className={styles.menuBtn}
          onClick={onMenu}
          aria-label="Open navigation"
        >
          <Menu size={20} aria-hidden="true" />
        </button>
        <span className={styles.breadcrumb}>
          <span className={styles.brand}>
            <Package size={15} aria-hidden="true" />
            SwiftParcel
          </span>
          <span className={styles.sep} aria-hidden="true">
            /
          </span>
          <span className={styles.current}>{title}</span>
        </span>
      </div>

      <div className={styles.right}>
        <span className={styles.rolePill}>{ROLE_LABELS[role] || role}</span>
        <span className={styles.avatar} aria-hidden="true">
          {getInitials(customer?.name || customer?.email)}
        </span>
      </div>
    </header>
  );
}
