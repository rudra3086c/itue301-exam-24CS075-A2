import styles from './ParcelCard.module.css';

/** Colour-map for status badges */
const STATUS_COLOURS = {
  booked: '#3b82f6',         // blue
  'in-transit': '#f97316',   // orange
  'out-for-delivery': '#a855f7', // purple
  delivered: '#22c55e',      // green
  cancelled: '#6b7280',      // grey
};

/**
 * Presentational component – never calls the API itself.
 * Props:
 *   trackingId, destinationCity, weightKg, serviceType, status, charge, onCancel
 */
export default function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
}) {
  const badgeColour = STATUS_COLOURS[status] || '#6b7280';

  return (
    <div className={styles.card}>
      {/* Header row */}
      <div className={styles.header}>
        <span className={styles.trackingId}>#{trackingId}</span>
        <div className={styles.tags}>
          {serviceType === 'express' && (
            <span className={styles.expressTag}>EXPRESS</span>
          )}
          <span
            className={styles.statusBadge}
            style={{ backgroundColor: badgeColour }}
          >
            {status}
          </span>
        </div>
      </div>

      {/* Details grid */}
      <div className={styles.details}>
        <div className={styles.row}>
          <span className={styles.label}>Destination</span>
          <span>{destinationCity}</span>
        </div>
        <div className={styles.row}>
          <span className={styles.label}>Weight</span>
          <span>{weightKg} kg</span>
        </div>
        <div className={styles.row}>
          <span className={styles.label}>Service</span>
          <span className={styles.serviceType}>{serviceType}</span>
        </div>
        <div className={styles.row}>
          <span className={styles.label}>Charge</span>
          <span className={styles.charge}>₹{charge}</span>
        </div>
      </div>

      {/* Cancel button – only when status is booked */}
      {status === 'booked' && (
        <button
          className={styles.cancelBtn}
          onClick={() => onCancel(trackingId)}
        >
          Cancel
        </button>
      )}
    </div>
  );
}
