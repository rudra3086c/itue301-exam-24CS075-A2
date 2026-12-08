import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  MapPin,
  Package,
  Warehouse,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/layout/PageHeader';
import Button from '../components/common/Button';
import StatusBadge from '../components/common/StatusBadge';
import PageSkeleton from '../components/common/PageSkeleton';
import EmptyState from '../components/common/EmptyState';
import ErrorState from '../components/common/ErrorState';
import Toast from '../components/common/Toast';
import styles from './AgentPanel.module.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

const STATUS_LABELS = {
  booked: 'Booked',
  'in-transit': 'In Transit',
  'out-for-delivery': 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

const NEXT_ACTION = {
  booked: 'Mark in transit',
  'in-transit': 'Mark out for delivery',
  'out-for-delivery': 'Mark delivered',
};

function getNextStatus(status) {
  const index = FLOW.indexOf(status);
  if (index === -1 || index === FLOW.length - 1) return null;
  return FLOW[index + 1];
}

export default function AgentPanel() {
  const { token, role, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [hubs, setHubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updating, setUpdating] = useState({});
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (role !== 'agent') {
      navigate('/my-parcels', { replace: true });
    }
  }, [role, navigate]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [parcelsRes, hubsRes] = await Promise.all([
        fetch(`${API}/parcels`, { headers }),
        fetch(`${API}/hubs`, { headers }),
      ]);

      if (parcelsRes.status === 401 || hubsRes.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      const [parcelsData, hubsData] = await Promise.all([
        parcelsRes.json(),
        hubsRes.json(),
      ]);

      if (!parcelsRes.ok) throw new Error(parcelsData.message || 'Failed to load parcels');
      if (!hubsRes.ok) throw new Error(hubsData.message || 'Failed to load hubs');

      setParcels(parcelsData.parcels || []);
      setHubs(hubsData.hubs || []);
    } catch {
      setError('Unable to load agent data. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [token, logout, navigate]);

  useEffect(() => {
    if (role !== 'agent') return;
    fetchData();
  }, [role, fetchData]);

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

      if (res.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Update failed');

      setParcels((prev) =>
        prev.map((parcel) =>
          parcel.trackingId === trackingId ? data.parcel : parcel
        )
      );
      setToast({
        type: 'success',
        message: `${trackingId} is now ${STATUS_LABELS[data.parcel.status]}.`,
      });
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    } finally {
      setUpdating((prev) => ({ ...prev, [trackingId]: false }));
    }
  }

  async function handleHubToggle(hub) {
    setUpdating((prev) => ({ ...prev, [hub._id]: true }));
    try {
      const res = await fetch(`${API}/hubs/${hub._id}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Hub update failed');

      setHubs((prev) =>
        prev.map((item) => (item._id === hub._id ? data.hub : item))
      );
      setToast({
        type: 'success',
        message: `${data.hub.name} is now ${
          data.hub.isOperational ? 'operational' : 'not operational'
        }.`,
      });
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    } finally {
      setUpdating((prev) => ({ ...prev, [hub._id]: false }));
    }
  }

  if (role !== 'agent') return null;

  const activeParcels = parcels.filter(
    (parcel) => parcel.status !== 'delivered' && parcel.status !== 'cancelled'
  ).length;
  const delivered = parcels.filter((parcel) => parcel.status === 'delivered').length;
  const operationalHubs = hubs.filter((hub) => hub.isOperational).length;

  const summary = [
    {
      label: 'Active parcels',
      value: activeParcels,
      icon: Package,
      tone: 'info',
    },
    {
      label: 'Delivered',
      value: delivered,
      icon: CheckCircle2,
      tone: 'success',
    },
    {
      label: 'Operational hubs',
      value: operationalHubs,
      icon: Warehouse,
      tone: 'warning',
    },
  ];

  return (
    <div>
      <PageHeader
        title="Agent operations"
        description="Update parcel progress and manage hub availability."
      />

      {loading && <PageSkeleton variant="table" count={5} />}

      {!loading && error && <ErrorState message={error} onRetry={fetchData} />}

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
                  <div>
                    <span className={styles.statValue}>{item.value}</span>
                    <span className={styles.statLabel}>{item.label}</span>
                  </div>
                </div>
              );
            })}
          </div>

          <section className={styles.section} aria-labelledby="status-heading">
            <div className={styles.sectionHead}>
              <div>
                <h2 className={styles.sectionTitle} id="status-heading">
                  Parcel status
                </h2>
                <p className={styles.sectionSubtitle}>
                  Only the next valid step is offered for each parcel.
                </p>
              </div>
              <span className={styles.count}>{activeParcels} active</span>
            </div>

            {parcels.length === 0 ? (
              <EmptyState
                icon={<Package size={24} aria-hidden="true" />}
                title="No parcels to manage"
                description="New customer bookings will appear here automatically."
              />
            ) : (
              <div className={styles.rows}>
                {parcels.map((parcel) => {
                  const next = getNextStatus(parcel.status);
                  return (
                    <div key={parcel._id} className={styles.row}>
                      <div className={styles.primaryCell}>
                        <span className={styles.tracking}>{parcel.trackingId}</span>
                        <span className={styles.meta}>
                          {parcel.destinationCity} · {parcel.weightKg} kg ·{' '}
                          <span className={styles.capitalize}>{parcel.serviceType}</span>
                        </span>
                      </div>
                      <div className={styles.statusCell}>
                        <StatusBadge status={parcel.status} />
                      </div>
                      <div className={styles.actionCell}>
                        {next ? (
                          <Button
                            size="sm"
                            variant="secondary"
                            loading={Boolean(updating[parcel.trackingId])}
                            onClick={() =>
                              handleStatusChange(parcel.trackingId, next)
                            }
                          >
                            {NEXT_ACTION[parcel.status]}
                            <ArrowRight size={14} aria-hidden="true" />
                          </Button>
                        ) : (
                          <span className={styles.complete}>
                            {parcel.status === 'cancelled' ? 'Cancelled' : 'Completed'}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section
            className={styles.section}
            id="hub-operations"
            aria-labelledby="hub-heading"
          >
            <div className={styles.sectionHead}>
              <div>
                <h2 className={styles.sectionTitle} id="hub-heading">
                  Hub operations
                </h2>
                <p className={styles.sectionSubtitle}>
                  Toggle hub availability. Changes invalidate the hub cache.
                </p>
              </div>
              <span className={styles.count}>
                {operationalHubs}/{hubs.length} operational
              </span>
            </div>

            {hubs.length === 0 ? (
              <EmptyState
                icon={<Warehouse size={24} aria-hidden="true" />}
                title="No hubs found"
                description="Hub data will appear here once it is configured."
              />
            ) : (
              <div className={styles.hubGrid}>
                {hubs.map((hub) => (
                  <article key={hub._id} className={styles.hubCard}>
                    <div className={styles.hubTop}>
                      <span className={styles.hubIcon}>
                        <Warehouse size={18} aria-hidden="true" />
                      </span>
                      <span
                        className={`${styles.hubStatus} ${
                          hub.isOperational ? styles.online : styles.offline
                        }`}
                      >
                        {hub.isOperational ? 'Operational' : 'Not operational'}
                      </span>
                    </div>
                    <h3 className={styles.hubName}>{hub.name}</h3>
                    <p className={styles.hubMeta}>
                      <MapPin size={13} aria-hidden="true" />
                      {hub.city} · {hub.pincode}
                    </p>
                    <div className={styles.hubFooter}>
                      <Button
                        size="sm"
                        variant={hub.isOperational ? 'dangerGhost' : 'secondary'}
                        loading={Boolean(updating[hub._id])}
                        onClick={() => handleHubToggle(hub)}
                      >
                        {hub.isOperational ? 'Turn off' : 'Turn on'}
                      </Button>
                    </div>
                  </article>
                ))}
              </div>
            )}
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
