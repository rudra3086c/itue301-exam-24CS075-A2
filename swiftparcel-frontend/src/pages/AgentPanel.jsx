import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import styles from './AgentPanel.module.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

const STATUS_COLOURS = {
  booked: '#3b82f6',
  'in-transit': '#f97316',
  'out-for-delivery': '#a855f7',
  delivered: '#22c55e',
  cancelled: '#6b7280',
};

function nextStatus(status) {
  const index = FLOW.indexOf(status);
  if (index === -1 || index === FLOW.length - 1) return null;
  return FLOW[index + 1];
}

export default function AgentPanel() {
  const { token, role } = useAuth();
  const navigate = useNavigate();

  // Role guard: redirect non-agents to /my-parcels
  useEffect(() => {
    if (role !== 'agent') {
      navigate('/my-parcels', { replace: true });
    }
  }, [role, navigate]);

  const [parcels, setParcels] = useState([]);
  const [hubs, setHubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updating, setUpdating] = useState({});

  useEffect(() => {
    if (role !== 'agent') return;
    async function fetchAll() {
      setLoading(true);
      setError('');
      try {
        const headers = { Authorization: `Bearer ${token}` };
        const [parcelsRes, hubsRes] = await Promise.all([
          fetch(`${API}/parcels`, { headers }),
          fetch(`${API}/hubs`, { headers }),
        ]);
        const [parcelsData, hubsData] = await Promise.all([
          parcelsRes.json(),
          hubsRes.json(),
        ]);
        if (!parcelsRes.ok) throw new Error(parcelsData.message || 'Failed to load parcels');
        if (!hubsRes.ok) throw new Error(hubsData.message || 'Failed to load hubs');
        setParcels(parcelsData.parcels || []);
        setHubs(hubsData.hubs || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    fetchAll();
  }, [token, role]);

  async function handleStatusChange(trackingId, newStatus) {
    setUpdating((prev) => ({ ...prev, [trackingId]: true }));
    try {
      const res = await fetch(`${API}/parcels/${trackingId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Update failed');
      setParcels((prev) =>
        prev.map((p) =>
          p.trackingId === trackingId ? { ...p, status: data.parcel.status } : p
        )
      );
    } catch (err) {
      alert(err.message);
    } finally {
      setUpdating((prev) => ({ ...prev, [trackingId]: false }));
    }
  }

  async function handleHubToggle(id) {
    setUpdating((prev) => ({ ...prev, [id]: true }));
    try {
      const res = await fetch(`${API}/hubs/${id}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Hub update failed');
      setHubs((prev) => prev.map((h) => (h._id === id ? data.hub : h)));
    } catch (err) {
      alert(err.message);
    } finally {
      setUpdating((prev) => ({ ...prev, [id]: false }));
    }
  }

  if (role !== 'agent') return null;

  return (
    <div className={styles.container}>
      <h2 className={styles.title}>Agent Panel</h2>
      <p className={styles.subtitle}>
        Update parcel statuses and hub availability — changes are saved immediately.
      </p>

      <section className={styles.section}>
        <h3 className={styles.sectionHeading}>Status Updates</h3>

        {loading && <p className={styles.loading}>Loading parcels…</p>}
        {error && <p className={styles.error}>{error}</p>}

        {!loading && !error && (
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Tracking ID</th>
                  <th>Destination</th>
                  <th>Weight</th>
                  <th>Service</th>
                  <th>Charge</th>
                  <th>Current Status</th>
                  <th>Update Status</th>
                </tr>
              </thead>
              <tbody>
                {parcels.map((p) => {
                  const next = nextStatus(p.status);
                  return (
                    <tr key={p._id}>
                      <td className={styles.mono}>{p.trackingId}</td>
                      <td>{p.destinationCity}</td>
                      <td>{p.weightKg} kg</td>
                      <td>{p.serviceType}</td>
                      <td>₹{p.charge}</td>
                      <td>
                        <span
                          className={styles.badge}
                          style={{
                            backgroundColor: STATUS_COLOURS[p.status] || '#6b7280',
                          }}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td>
                        <select
                          className={styles.select}
                          value={p.status}
                          disabled={updating[p.trackingId] || !next}
                          onChange={(e) =>
                            handleStatusChange(p.trackingId, e.target.value)
                          }
                        >
                          <option value={p.status}>{p.status} (current)</option>
                          {next && <option value={next}>{next}</option>}
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {parcels.length === 0 && (
              <p className={styles.empty}>No parcels found.</p>
            )}
          </div>
        )}
      </section>

      <section className={styles.section}>
        <h3 className={styles.sectionHeading}>Hub Management</h3>

        {!loading && !error && (
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Hub</th>
                  <th>City</th>
                  <th>Pincode</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {hubs.map((h) => (
                  <tr key={h._id}>
                    <td>{h.name}</td>
                    <td>{h.city}</td>
                    <td className={styles.mono}>{h.pincode}</td>
                    <td>
                      <span
                        className={styles.badge}
                        style={{ backgroundColor: h.isOperational ? '#22c55e' : '#6b7280' }}
                      >
                        {h.isOperational ? 'operational' : 'offline'}
                      </span>
                    </td>
                    <td>
                      <button
                        className={styles.toggleBtn}
                        disabled={updating[h._id]}
                        onClick={() => handleHubToggle(h._id)}
                      >
                        Turn {h.isOperational ? 'off' : 'on'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {hubs.length === 0 && <p className={styles.empty}>No hubs found.</p>}
          </div>
        )}
      </section>
    </div>
  );
}
