import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Package,
  PackageOpen,
  Truck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/layout/PageHeader';
import ParcelCard from '../components/ParcelCard';
import Select from '../components/common/Select';
import Button from '../components/common/Button';
import PageSkeleton from '../components/common/PageSkeleton';
import EmptyState from '../components/common/EmptyState';
import ErrorState from '../components/common/ErrorState';
import ConfirmDialog from '../components/common/ConfirmDialog';
import Toast from '../components/common/Toast';
import styles from './MyParcelsPage.module.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

const STATUS_OPTIONS = [
  { value: 'all', label: 'All parcels' },
  { value: 'booked', label: 'Booked' },
  { value: 'in-transit', label: 'In Transit' },
  { value: 'out-for-delivery', label: 'Out for Delivery' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
];

export default function MyParcelsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);
  const [toast, setToast] = useState(null);

  const fetchParcels = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API}/parcels/my`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Request failed');
      setParcels(data.parcels || []);
    } catch {
      setError('Unable to load your parcels. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [token, logout, navigate]);

  useEffect(() => {
    fetchParcels();
  }, [fetchParcels]);

  async function handleConfirmCancel() {
    if (!confirmTarget) return;
    const trackingId = confirmTarget;
    setCancellingId(trackingId);

    try {
      const res = await fetch(`${API}/parcels/${trackingId}/cancel`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Cancel failed');

      setParcels((prev) =>
        prev.map((parcel) =>
          parcel.trackingId === trackingId ? { ...parcel, ...data.parcel } : parcel
        )
      );
      setToast({
        type: 'success',
        message: `Parcel ${trackingId} has been cancelled.`,
      });
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    } finally {
      setCancellingId(null);
      setConfirmTarget(null);
    }
  }

  const displayed =
    statusFilter === 'all'
      ? parcels
      : parcels.filter((parcel) => parcel.status === statusFilter);

  const inTransit = parcels.filter(
    (parcel) => parcel.status === 'in-transit'
  ).length;
  const delivered = parcels.filter((parcel) => parcel.status === 'delivered').length;

  const summary = [
    {
      label: 'Total parcels',
      value: parcels.length,
      icon: Package,
      tone: 'info',
    },
    {
      label: 'In transit',
      value: inTransit,
      icon: Truck,
      tone: 'warning',
    },
    {
      label: 'Delivered',
      value: delivered,
      icon: CheckCircle2,
      tone: 'success',
    },
  ];

  return (
    <div>
      <PageHeader
        title="My parcels"
        description="Track your shipments and manage eligible bookings."
        actions={
          <Select
            label="Filter by status"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            options={STATUS_OPTIONS}
            className={styles.filter}
          />
        }
      />

      {!loading && !error && parcels.length > 0 && (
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
      )}

      {loading && <PageSkeleton count={6} />}

      {!loading && error && (
        <ErrorState message={error} onRetry={fetchParcels} />
      )}

      {!loading && !error && displayed.length === 0 && (
        <EmptyState
          icon={<PackageOpen size={24} aria-hidden="true" />}
          title={
            statusFilter === 'all'
              ? "You haven't booked any parcels yet."
              : 'No parcels match this status.'
          }
          description={
            statusFilter === 'all'
              ? 'Your bookings and their delivery progress will appear here.'
              : 'Try a different status filter to see more parcels.'
          }
          action={
            statusFilter === 'all' ? (
              <Button onClick={() => navigate('/book')}>Book a parcel</Button>
            ) : (
              <Button variant="secondary" onClick={() => setStatusFilter('all')}>
                Clear filter
              </Button>
            )
          }
        />
      )}

      {!loading && !error && displayed.length > 0 && (
        <div className={styles.grid} key={statusFilter}>
          {displayed.map((parcel, index) => (
            <ParcelCard
              key={parcel._id}
              trackingId={parcel.trackingId}
              destinationCity={parcel.destinationCity}
              weightKg={parcel.weightKg}
              serviceType={parcel.serviceType}
              status={parcel.status}
              charge={parcel.charge}
              onCancel={setConfirmTarget}
              cancelling={cancellingId === parcel.trackingId}
              style={{ animationDelay: `${index * 40}ms` }}
            />
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        title="Cancel this parcel?"
        message={`Parcel ${confirmTarget || ''} will be cancelled. This cannot be undone.`}
        confirmLabel="Cancel parcel"
        cancelLabel="Keep parcel"
        loading={Boolean(cancellingId)}
        onConfirm={handleConfirmCancel}
        onCancel={() => {
          if (!cancellingId) setConfirmTarget(null);
        }}
      />

      <Toast
        message={toast?.message}
        type={toast?.type}
        onClose={() => setToast(null)}
      />
    </div>
  );
}
