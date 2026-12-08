import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import styles from './NavBar.module.css';

export default function NavBar() {
  const { token, role, customer, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <nav className={styles.nav}>
      <span className={styles.brand}>SwiftParcel 🚚</span>
      <div className={styles.links}>
        {token ? (
          <>
            {role === 'customer' && (
              <>
                <Link to="/book">Book Parcel</Link>
                <Link to="/my-parcels">My Parcels</Link>
              </>
            )}
            {role === 'agent' && <Link to="/agent">Agent Panel</Link>}
            {role === 'admin' && <Link to="/admin">Admin</Link>}
            <span className={styles.username}>
              {customer?.name || customer?.email}
            </span>
            <button onClick={handleLogout} className={styles.logoutBtn}>
              Logout
            </button>
          </>
        ) : (
          <Link to="/">Login</Link>
        )}
      </div>
    </nav>
  );
}
