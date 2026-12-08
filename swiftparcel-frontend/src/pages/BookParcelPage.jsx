import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Calculator,
  CheckCircle2,
  PackagePlus,
  RefreshCw,
  Zap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/layout/PageHeader';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import Select from '../components/common/Select';
import EmptyState from '../components/common/EmptyState';
import LoadingSpinner from '../components/common/LoadingSpinner';
import styles from './BookParcelPage.module.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

function calcCharge(weightKg, serviceType) {
  const weight = parseFloat(weightKg);
  if (!Number.isFinite(weight) || weight < 0.1 || weight > 30) return null;
  const base = 50 + 20 * weight;
  const total = serviceType === 'express' ? base * 1.5 : base;
  return Math.round(total);
}

export default function BookParcelPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [hubsError, setHubsError] = useState('');

  const [originHub, setOriginHub] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [serviceType, setServiceType] = useState('standard');

  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(null);

  const loadHubs = useCallback(async () => {
    setHubsLoading(true);
    setHubsError('');
    try {
      const res = await fetch(`${API}/hubs`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to load hubs');
      setHubs((data.hubs || []).filter((hub) => hub.isOperational));
    } catch {
      setHubsError('We could not load the hub list. Please try again.');
    } finally {
      setHubsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadHubs();
  }, [loadHubs]);

  const weight = parseFloat(weightKg);
  const weightValid = Number.isFinite(weight) && weight >= 0.1 && weight <= 30;
  const estimate = calcCharge(weightKg, serviceType);
  const canSubmit =
    Boolean(originHub) &&
    destinationCity.trim().length >= 2 &&
    weightValid &&
    !submitting;

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');

    const nextErrors = {};
    if (!originHub) nextErrors.originHub = 'Select an origin hub.';
    if (destinationCity.trim().length < 2) {
      nextErrors.destinationCity = 'Enter a destination city (min 2 characters).';
    }
    if (!weightValid) {
      nextErrors.weightKg = 'Enter a weight between 0.1 and 30 kg.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${API}/parcels`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          originHubId: originHub,
          destinationCity: destinationCity.trim(),
          weightKg: weight,
          serviceType,
        }),
      });

      if (res.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Booking failed');

      setSuccess(data.parcel);
      setOriginHub('');
      setDestinationCity('');
      setWeightKg('');
      setServiceType('standard');
      setErrors({});
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function resetForm() {
    setSuccess(null);
    setFormError('');
    setErrors({});
  }

  const hubOptions = hubs.map((hub) => ({
    value: hub._id,
    label: `${hub.name} (${hub.city})`,
  }));

  return (
    <div>
      <PageHeader
        title="Book a parcel"
        description="Enter shipment details to calculate your delivery charge."
      />

      <div className={styles.layout}>
        <section className={styles.formCard}>
          {success ? (
            <div className={styles.success}>
              <span className={styles.successIcon}>
                <CheckCircle2 size={26} aria-hidden="true" />
              </span>
              <h2 className={styles.successTitle}>Parcel booked</h2>
              <p className={styles.successText}>
                Your shipment is confirmed. Keep this tracking ID handy.
              </p>

              <div className={styles.trackingBox}>
                <span className={styles.trackingLabel}>Tracking ID</span>
                <span className={styles.trackingValue}>{success.trackingId}</span>
              </div>

              <div className={styles.successMeta}>
                <div>
                  <span className={styles.metaLabel}>Destination</span>
                  <span className={styles.metaValue}>{success.destinationCity}</span>
                </div>
                <div>
                  <span className={styles.metaLabel}>Charge</span>
                  <span className={styles.metaValue}>₹{success.charge}</span>
                </div>
              </div>

              <div className={styles.successActions}>
                <Button onClick={() => navigate('/my-parcels')}>
                  View my parcels
                  <ArrowRight size={16} aria-hidden="true" />
                </Button>
                <Button variant="secondary" onClick={resetForm}>
                  Book another
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className={styles.formHead}>
                <h2 className={styles.formTitle}>Shipment details</h2>
                <p className={styles.formSubtitle}>
                  All fields are required. Charges are confirmed by the server.
                </p>
              </div>

              {hubsLoading ? (
                <div className={styles.loadingHubs}>
                  <LoadingSpinner label="Loading hubs" />
                  Loading hubs…
                </div>
              ) : hubsError ? (
                <div className={styles.hubError} role="alert">
                  <span>
                    <AlertCircle size={16} aria-hidden="true" />
                    {hubsError}
                  </span>
                  <Button variant="secondary" size="sm" onClick={loadHubs}>
                    <RefreshCw size={14} aria-hidden="true" />
                    Retry
                  </Button>
                </div>
              ) : hubs.length === 0 ? (
                <EmptyState
                  icon={<AlertCircle size={22} aria-hidden="true" />}
                  title="No operational hubs available"
                  description="All hubs are currently offline. Please try again shortly."
                  action={
                    <Button variant="secondary" onClick={loadHubs}>
                      <RefreshCw size={14} aria-hidden="true" />
                      Refresh hubs
                    </Button>
                  }
                />
              ) : (
                <form className={styles.form} onSubmit={handleSubmit} noValidate>
                  <Select
                    label="Origin hub"
                    value={originHub}
                    onChange={(event) => {
                      setOriginHub(event.target.value);
                      setErrors((prev) => ({ ...prev, originHub: undefined }));
                    }}
                    options={hubOptions}
                    placeholder="Select a hub"
                    error={errors.originHub}
                    required
                  />

                  <Input
                    label="Destination city"
                    type="text"
                    value={destinationCity}
                    onChange={(event) => {
                      setDestinationCity(event.target.value);
                      setErrors((prev) => ({ ...prev, destinationCity: undefined }));
                    }}
                    placeholder="e.g. Mumbai"
                    error={errors.destinationCity}
                    required
                  />

                  <Input
                    label="Weight (kg)"
                    type="number"
                    value={weightKg}
                    onChange={(event) => {
                      setWeightKg(event.target.value);
                      setErrors((prev) => ({ ...prev, weightKg: undefined }));
                    }}
                    placeholder="e.g. 2.5"
                    min="0.1"
                    max="30"
                    step="0.1"
                    hint="Minimum 0.1 kg, maximum 30 kg."
                    error={errors.weightKg}
                    required
                  />

                  <fieldset className={styles.serviceField}>
                    <legend className={styles.serviceLegend}>Service type</legend>
                    <div className={styles.serviceGroup}>
                      <button
                        type="button"
                        className={`${styles.serviceOption} ${
                          serviceType === 'standard' ? styles.serviceActive : ''
                        }`}
                        onClick={() => setServiceType('standard')}
                        aria-pressed={serviceType === 'standard'}
                      >
                        <span className={styles.serviceName}>Standard</span>
                        <span className={styles.serviceMeta}>Reliable everyday delivery</span>
                      </button>
                      <button
                        type="button"
                        className={`${styles.serviceOption} ${
                          serviceType === 'express' ? styles.serviceActive : ''
                        }`}
                        onClick={() => setServiceType('express')}
                        aria-pressed={serviceType === 'express'}
                      >
                        <span className={styles.serviceName}>
                          <Zap size={13} aria-hidden="true" />
                          Express
                        </span>
                        <span className={styles.serviceMeta}>Priority handling · 1.5×</span>
                      </button>
                    </div>
                  </fieldset>

                  {formError && (
                    <div className={styles.formError} role="alert">
                      <AlertCircle size={16} aria-hidden="true" />
                      <span>{formError}</span>
                    </div>
                  )}

                  <Button
                    type="submit"
                    size="lg"
                    loading={submitting}
                    disabled={!canSubmit}
                    className={styles.submit}
                  >
                    {submitting ? 'Booking…' : (
                      <>
                        <PackagePlus size={16} aria-hidden="true" />
                        Book parcel
                      </>
                    )}
                  </Button>
                </form>
              )}
            </>
          )}
        </section>

        <aside className={styles.summary}>
          <div className={styles.estimateCard}>
            <div className={styles.estimateHead}>
              <span>Estimated charge</span>
              <span className={styles.calcIcon}>
                <Calculator size={16} aria-hidden="true" />
              </span>
            </div>

            <div className={styles.amountRow}>
              <span key={estimate ?? 'empty'} className={styles.amount}>
                {estimate !== null ? `₹${estimate}` : '₹—'}
              </span>
              {serviceType === 'express' && (
                <span className={styles.expressTag}>
                  <Zap size={11} aria-hidden="true" />
                  Express
                </span>
              )}
            </div>

            <dl className={styles.breakdown}>
              <div className={styles.breakdownRow}>
                <dt>Base fare</dt>
                <dd>₹50</dd>
              </div>
              <div className={styles.breakdownRow}>
                <dt>Weight</dt>
                <dd>{weightValid ? `₹${Math.round(20 * weight)}` : '—'}</dd>
              </div>
              <div className={styles.breakdownRow}>
                <dt>Service</dt>
                <dd>{serviceType === 'express' ? '× 1.5' : '× 1'}</dd>
              </div>
              <div className={`${styles.breakdownRow} ${styles.totalRow}`}>
                <dt>Total</dt>
                <dd>{estimate !== null ? `₹${estimate}` : '—'}</dd>
              </div>
            </dl>

            <p className={styles.note}>
              Final charge is calculated by the server when you submit the booking.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
