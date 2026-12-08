import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ParcelCard from '../components/ParcelCard';
import styles from './MyParcelsPage.module.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

const STATUS_OPTIONS = ['all', 'booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'];

export default function MyParcelsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    async function fetchParcels() {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(`${API}/parcels/my`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        // 401 → log out and redirect
        if (res.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }

        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'error');
        setParcels(data.parcels || []);
      } catch {
        setError('Unable to load your parcels. Please try again.');
      } finally {
        setLoading(false);
      }
    }
    fetchParcels();
  }, [token]);

  async function handleCancel(trackingId) {
    if (!window.confirm(`Cancel parcel ${trackingId}?`)) return;
    try {
      const res = await fetch(`${API}/parcels/${trackingId}/cancel`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Cancel failed');

      // Update that single parcel in state – no full re-fetch
      const updated = data.parcel;
      setParcels((prev) =>
        prev.map((p) => (p.trackingId === trackingId ? { ...p, ...updated } : p))
      );
    } catch (err) {
      alert(err.message);
    }
  }

  // Derived: filter at render time, full array stays in state
  const displayed =
    statusFilter === 'all'
      ? parcels
      : parcels.filter((p) => p.status === statusFilter);

  return (
    <div className={styles.container}>
      <div className={styles.headerRow}>
        <h2 className={styles.title}>My Parcels</h2>

        {/* Client-side status filter – no new API request */}
        <label className={styles.filterLabel}>
          Filter by status
          <select
            className={styles.filterSelect}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s === 'all' ? 'All' : s}
              </option>
            ))}
          </select>
        </label>
      </div>

      {loading && <p className={styles.loading}>Loading your parcels…</p>}

      {!loading && error && <p className={styles.error}>{error}</p>}

      {!loading && !error && displayed.length === 0 && (
        <p className={styles.empty}>
          {statusFilter === 'all'
            ? 'You have no parcels yet.'
            : `No parcels with status "${statusFilter}".`}
        </p>
      )}

      <div className={styles.grid}>
        {displayed.map((p) => (
          <ParcelCard
            key={p._id}
            trackingId={p.trackingId}
            destinationCity={p.destinationCity}
            weightKg={p.weightKg}
            serviceType={p.serviceType}
            status={p.status}
            charge={p.charge}
            onCancel={handleCancel}
          />
        ))}
      </div>
    </div>
  );
}
