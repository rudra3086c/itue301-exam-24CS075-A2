import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Package, RefreshCw, Users, Warehouse } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/layout/PageHeader';
import Button from '../components/common/Button';
import Select from '../components/common/Select';
import StatusBadge from '../components/common/StatusBadge';
import PageSkeleton from '../components/common/PageSkeleton';
import ErrorState from '../components/common/ErrorState';
import Toast from '../components/common/Toast';
import styles from './AdminPage.module.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

const ROLES = [
  { value: 'customer', label: 'Customer' },
  { value: 'agent', label: 'Delivery Agent' },
  { value: 'admin', label: 'Administrator' },
];

export default function AdminPage() {
  const { customer, token, logout } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [parcels, setParcels] = useState([]);
  const [hubs, setHubs] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState({});
  const [toast, setToast] = useState(null);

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

      if (
        [statsRes, customersRes, parcelsRes, hubsRes].some(
          (res) => res.status === 401
        )
      ) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      const [statsData, customersData, parcelsData, hubsData] = await Promise.all([
        statsRes.json(),
        customersRes.json(),
        parcelsRes.json(),
        hubsRes.json(),
      ]);

      if (!statsRes.ok) throw new Error(statsData.message || 'Failed to load stats');
      if (!customersRes.ok) throw new Error(customersData.message || 'Failed to load users');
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
  }, [token, logout, navigate]);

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
        prev.map((user) => (user._id === id ? data.customer : user))
      );
      setToast({
        type: 'success',
        message: `${data.customer.name} is now ${data.customer.role}.`,
      });

      const statsRes = await fetch(`${API}/admin/stats`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (statsRes.ok) {
        const statsData = await statsRes.json();
        setStats(statsData.stats);
      }
    } catch (err) {
      setToast({ type: 'error', message: err.message });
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

      setHubs((prev) => prev.map((hub) => (hub._id === id ? data.hub : hub)));
      setToast({
        type: 'success',
        message: `${data.hub.name} is now ${
          data.hub.isOperational ? 'operational' : 'not operational'
        }.`,
      });
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    } finally {
      setBusy((prev) => ({ ...prev, [id]: false }));
    }
  }

  const summary = [
    {
      label: 'Users',
      value: stats?.users.total ?? 0,
      meta: `${stats?.users.customers ?? 0} customers · ${stats?.users.agents ?? 0} agents · ${
        stats?.users.admins ?? 0
      } admins`,
      icon: Users,
      tone: 'info',
    },
    {
      label: 'Parcels',
      value: stats?.parcels.total ?? 0,
      meta: `${stats?.parcels.byStatus.booked ?? 0} booked · ${
        stats?.parcels.byStatus.delivered ?? 0
      } delivered`,
      icon: Package,
      tone: 'success',
    },
    {
      label: 'Hubs',
      value: stats?.hubs.total ?? 0,
      meta: `${stats?.hubs.operational ?? 0} operational · ${
        stats?.hubs.nonOperational ?? 0
      } offline`,
      icon: Warehouse,
      tone: 'warning',
    },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Extension"
        title="Admin dashboard"
        description={`Optional management workspace for ${customer?.name || 'administrators'}.`}
        actions={
          <Button variant="secondary" onClick={loadDashboard} loading={loading}>
            <RefreshCw size={15} aria-hidden="true" />
            Refresh
          </Button>
        }
      />

      {loading && <PageSkeleton variant="table" count={6} />}

      {!loading && error && <ErrorState message={error} onRetry={loadDashboard} />}

      {!loading && !error && (
        <>
          <div className={styles.summary}>
            {summary.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.label} className={styles.statCard}>
                  <span className={`${styles.statIcon} ${styles[item.tone]}`}>
                    <Icon size={18} aria-hidden="true" />
                  </span>
                  <div className={styles.statText}>
                    <span className={styles.statValue}>{item.value}</span>
                    <span className={styles.statLabel}>{item.label}</span>
                    <span className={styles.statMeta}>{item.meta}</span>
                  </div>
                </div>
              );
            })}
          </div>

          <section className={styles.section}>
            <div className={styles.sectionHead}>
              <div>
                <h2 className={styles.sectionTitle}>Customers &amp; roles</h2>
                <p className={styles.sectionSubtitle}>
                  Promote or demote users. Passwords are never exposed.
                </p>
              </div>
              <span className={styles.count}>{customers.length} users</span>
            </div>

            <div className={styles.tableWrapper}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Phone</th>
                    <th>Role</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map((user) => (
                    <tr key={user._id}>
                      <td>
                        <span className={styles.userName}>{user.name}</span>
                        <span className={styles.userEmail}>{user.email}</span>
                      </td>
                      <td>{user.phone || '—'}</td>
                      <td>
                        <Select
                          value={user.role}
                          onChange={(event) =>
                            handleRoleChange(user._id, event.target.value)
                          }
                          options={ROLES}
                          disabled={Boolean(busy[user._id]) || user._id === customer?._id}
                          aria-label={`Role for ${user.name}`}
                          className={styles.roleSelect}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {customers.length === 0 && (
                <p className={styles.empty}>No users found.</p>
              )}
            </div>
          </section>

          <section className={styles.section}>
            <div className={styles.sectionHead}>
              <div>
                <h2 className={styles.sectionTitle}>Hub availability</h2>
                <p className={styles.sectionSubtitle}>
                  Toggle operational state for each hub.
                </p>
              </div>
              <span className={styles.count}>{hubs.length} hubs</span>
            </div>

            <div className={styles.tableWrapper}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Hub</th>
                    <th>City</th>
                    <th>Pincode</th>
                    <th>State</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {hubs.map((hub) => (
                    <tr key={hub._id}>
                      <td className={styles.strong}>{hub.name}</td>
                      <td>{hub.city}</td>
                      <td className={styles.mono}>{hub.pincode}</td>
                      <td>
                        <span
                          className={`${styles.hubStatus} ${
                            hub.isOperational ? styles.online : styles.offline
                          }`}
                        >
                          {hub.isOperational ? 'Operational' : 'Not operational'}
                        </span>
                      </td>
                      <td>
                        <Button
                          size="sm"
                          variant={hub.isOperational ? 'dangerGhost' : 'secondary'}
                          loading={Boolean(busy[hub._id])}
                          onClick={() => handleHubToggle(hub._id)}
                        >
                          {hub.isOperational ? 'Turn off' : 'Turn on'}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {hubs.length === 0 && <p className={styles.empty}>No hubs found.</p>}
            </div>
          </section>

          <section className={styles.section}>
            <div className={styles.sectionHead}>
              <div>
                <h2 className={styles.sectionTitle}>All parcels</h2>
                <p className={styles.sectionSubtitle}>
                  Read-only overview of every booking in the system.
                </p>
              </div>
              <span className={styles.count}>{parcels.length} parcels</span>
            </div>

            <div className={styles.tableWrapper}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Tracking ID</th>
                    <th>Customer</th>
                    <th>Destination</th>
                    <th>Service</th>
                    <th>Charge</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {parcels.map((parcel) => (
                    <tr key={parcel._id}>
                      <td className={styles.mono}>{parcel.trackingId}</td>
                      <td>{parcel.customerId?.name || parcel.customerId?.email || '—'}</td>
                      <td>{parcel.destinationCity}</td>
                      <td className={styles.capitalize}>{parcel.serviceType}</td>
                      <td className={styles.strong}>₹{parcel.charge}</td>
                      <td>
                        <StatusBadge status={parcel.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {parcels.length === 0 && (
                <p className={styles.empty}>No parcels found.</p>
              )}
            </div>
          </section>
        </>
      )}

      <Toast
        message={toast?.message}
        type={toast?.type}
        onClose={() => setToast(null)}
      />
    </div>
  );
}
