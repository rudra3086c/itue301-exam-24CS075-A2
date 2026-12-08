import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import styles from './BookParcelPage.module.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

/** Charge rule: ₹50 + ₹20 × weightKg; ×1.5 for express; round to nearest rupee */
function calcCharge(weightKg, serviceType) {
  const w = parseFloat(weightKg);
  if (!w || w <= 0) return null;
  const base = 50 + 20 * w;
  const total = serviceType === 'express' ? base * 1.5 : base;
  return Math.round(total);
}

export default function BookParcelPage() {
  const { token } = useAuth();

  const [originHub, setOriginHub] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [serviceType, setServiceType] = useState('standard');

  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(null);
  const [error, setError] = useState('');

  // Derived – NOT stored in state
  const estimate = calcCharge(weightKg, serviceType);

  useEffect(() => {
    async function fetchHubs() {
      try {
        const res = await fetch(`${API}/hubs`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        setHubs((data.hubs || []).filter((h) => h.isOperational));
      } catch {
        // non-fatal; user can type manually
      } finally {
        setHubsLoading(false);
      }
    }
    fetchHubs();
  }, [token]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSuccess(null);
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
          destinationCity,
          weightKg: parseFloat(weightKg),
          serviceType,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Booking failed');
      setSuccess(data.parcel);
      // Reset form
      setOriginHub('');
      setDestinationCity('');
      setWeightKg('');
      setServiceType('standard');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <h2 className={styles.title}>Book a Parcel</h2>

        <form onSubmit={handleSubmit} className={styles.form}>
          {/* Origin Hub */}
          <label className={styles.label}>
            Origin Hub
            {hubsLoading ? (
              <span className={styles.loadingText}>Loading hubs…</span>
            ) : (
              <select
                className={styles.input}
                value={originHub}
                onChange={(e) => setOriginHub(e.target.value)}
                required
              >
                <option value="">— Select hub —</option>
                {hubs.map((h) => (
                  <option key={h._id} value={h._id}>
                    {h.name} ({h.city})
                  </option>
                ))}
              </select>
            )}
          </label>

          {/* Destination City */}
          <label className={styles.label}>
            Destination City
            <input
              type="text"
              className={styles.input}
              value={destinationCity}
              onChange={(e) => setDestinationCity(e.target.value)}
              placeholder="e.g. Mumbai"
              required
            />
          </label>

          {/* Weight */}
          <label className={styles.label}>
            Weight (kg)
            <input
              type="number"
              className={styles.input}
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              min="0.1"
              step="0.1"
              placeholder="e.g. 2.5"
              required
            />
          </label>

          {/* Service Type */}
          <label className={styles.label}>
            Service Type
            <select
              className={styles.input}
              value={serviceType}
              onChange={(e) => setServiceType(e.target.value)}
            >
              <option value="standard">Standard</option>
              <option value="express">Express</option>
            </select>
          </label>

          {/* Live charge estimate – derived value, NOT state */}
          <div className={styles.estimateBox}>
            Estimated charge:{' '}
            {estimate !== null ? (
              <strong>₹{estimate}</strong>
            ) : (
              <span className={styles.muted}>enter weight to calculate</span>
            )}
          </div>

          {error && <p className={styles.error}>{error}</p>}

          <button
            type="submit"
            className={styles.submitBtn}
            disabled={submitting}
          >
            {submitting ? 'Booking…' : 'Book Parcel'}
          </button>
        </form>

        {success && (
          <div className={styles.successBox}>
            <strong>Booked!</strong> Tracking ID:{' '}
            <span className={styles.trackingId}>{success.trackingId}</span>
            <br />
            Charge: ₹{success.charge}
          </div>
        )}
      </div>
    </div>
  );
}
