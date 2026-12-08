import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import styles from './AdminPage.module.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

const ROLES = ['customer', 'agent', 'admin'];

const STATUS_COLOURS = {
  booked: '#3b82f6',
  'in-transit': '#f97316',
  'out-for-delivery': '#a855f7',
  delivered: '#22c55e',
  cancelled: '#6b7280',
};

export default function AdminPage() {
  const { customer, token, logout } = useAuth();

  const [stats, setStats] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [parcels, setParcels] = useState([]);
  const [hubs, setHubs] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState({});

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [statsRes, customersRes, parcelsRes, hubsRes] = await Promise.all([
        fetch(`${API}/admin/stats`, { headers }),
        fetch(`${API}/admin/customers`, { headers }),
        fetch(`${API}/parcels`, { headers }),
        fetch(`${API}/hubs`, { headers }),
      ]);

      if ([statsRes, customersRes, parcelsRes, hubsRes].some((r) => r.status === 401)) {
        logout();
        return;
      }

      const [statsData, customersData, parcelsData, hubsData] = await Promise.all([
        statsRes.json(),
        customersRes.json(),
        parcelsRes.json(),
        hubsRes.json(),
      ]);

      if (!statsRes.ok) throw new Error(statsData.message || 'Failed to load stats');
      if (!customersRes.ok) throw new Error(customersData.message || 'Failed to load customers');
      if (!parcelsRes.ok) throw new Error(parcelsData.message || 'Failed to load parcels');
      if (!hubsRes.ok) throw new Error(hubsData.message || 'Failed to load hubs');

      setStats(statsData.stats);
      setCustomers(customersData.customers || []);
      setParcels(parcelsData.parcels || []);
      setHubs(hubsData.hubs || []);
    } catch (err) {
      setError(err.message || 'Unable to load the admin dashboard.');
    } finally {
      setLoading(false);
    }
  }, [token, logout]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  async function handleRoleChange(id, role) {
    setBusy((prev) => ({ ...prev, [id]: true }));
    try {
      const res = await fetch(`${API}/admin/customers/${id}/role`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ role }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Role update failed');

      setCustomers((prev) =>
        prev.map((c) => (c._id === id ? { ...c, role: data.customer.role } : c))
      );
      const statsRes = await fetch(`${API}/admin/stats`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (statsRes.ok) {
        const statsData = await statsRes.json();
        setStats(statsData.stats);
      }
    } catch (err) {
      alert(err.message);
    } finally {
      setBusy((prev) => ({ ...prev, [id]: false }));
    }
  }

  async function handleHubToggle(id) {
    setBusy((prev) => ({ ...prev, [id]: true }));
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
      setBusy((prev) => ({ ...prev, [id]: false }));
    }
  }

  return (
    <div className={styles.container}>
      <div className={styles.headerRow}>
        <div>
          <h2 className={styles.title}>Admin Dashboard</h2>
          <p className={styles.subtitle}>Welcome, {customer?.name}. Manage users, hubs and parcels.</p>
        </div>
        <button className={styles.refreshBtn} onClick={loadDashboard} disabled={loading}>
          {loading ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>

      {loading && <p className={styles.loading}>Loading dashboard…</p>}
      {!loading && error && <p className={styles.error}>{error}</p>}

      {!loading && !error && (
        <>
          <div className={styles.statGrid}>
            <div className={styles.statCard}>
              <span className={styles.statValue}>{stats?.users.total ?? 0}</span>
              <span className={styles.statLabel}>Users</span>
              <span className={styles.statMeta}>
                {stats?.users.customers ?? 0} customers · {stats?.users.agents ?? 0} agents · {stats?.users.admins ?? 0} admins
              </span>
            </div>
            <div className={styles.statCard}>
              <span className={styles.statValue}>{stats?.parcels.total ?? 0}</span>
              <span className={styles.statLabel}>Parcels</span>
              <span className={styles.statMeta}>
                {stats?.parcels.byStatus.booked ?? 0} booked · {stats?.parcels.byStatus.delivered ?? 0} delivered
              </span>
            </div>
            <div className={styles.statCard}>
              <span className={styles.statValue}>{stats?.hubs.total ?? 0}</span>
              <span className={styles.statLabel}>Hubs</span>
              <span className={styles.statMeta}>
                {stats?.hubs.operational ?? 0} operational · {stats?.hubs.nonOperational ?? 0} offline
              </span>
            </div>
          </div>

          <section className={styles.section}>
            <h3 className={styles.sectionHeading}>Customers &amp; Roles</h3>
            <div className={styles.tableWrapper}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Role</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map((c) => (
                    <tr key={c._id}>
                      <td>{c.name}</td>
                      <td>{c.email}</td>
                      <td>{c.phone || '—'}</td>
                      <td>
                        <select
                          className={styles.select}
                          value={c.role}
                          disabled={busy[c._id] || c._id === customer?._id}
                          onChange={(e) => handleRoleChange(c._id, e.target.value)}
                        >
                          {ROLES.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {customers.length === 0 && <p className={styles.empty}>No users found.</p>}
            </div>
          </section>

          <section className={styles.section}>
            <h3 className={styles.sectionHeading}>Hubs</h3>
            <div className={styles.tableWrapper}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Name</th>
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
                          disabled={busy[h._id]}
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
          </section>

          <section className={styles.section}>
            <h3 className={styles.sectionHeading}>All Parcels</h3>
            <div className={styles.tableWrapper}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Tracking ID</th>
                    <th>Customer</th>
                    <th>Destination</th>
                    <th>Weight</th>
                    <th>Service</th>
                    <th>Charge</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {parcels.map((p) => (
                    <tr key={p._id}>
                      <td className={styles.mono}>{p.trackingId}</td>
                      <td>{p.customerId?.name || p.customerId?.email || '—'}</td>
                      <td>{p.destinationCity}</td>
                      <td>{p.weightKg} kg</td>
                      <td>{p.serviceType}</td>
                      <td>₹{p.charge}</td>
                      <td>
                        <span
                          className={styles.badge}
                          style={{ backgroundColor: STATUS_COLOURS[p.status] || '#6b7280' }}
                        >
                          {p.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {parcels.length === 0 && <p className={styles.empty}>No parcels found.</p>}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
