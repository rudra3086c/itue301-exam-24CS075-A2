import { IndianRupee, MapPin, Scale, Truck, Zap } from 'lucide-react';
import Button from './common/Button';
import StatusBadge from './common/StatusBadge';
import ParcelProgress from './parcels/ParcelProgress';
import styles from './ParcelCard.module.css';

export default function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
  cancelling = false,
  style,
}) {
  return (
    <article className={styles.card} style={style}>
      <div className={styles.header}>
        <div className={styles.idBlock}>
          <span className={styles.label}>Tracking ID</span>
          <span className={styles.trackingId}>{trackingId}</span>
        </div>
        <div className={styles.tags}>
          {serviceType === 'express' && (
            <span className={styles.express}>
              <Zap size={11} aria-hidden="true" />
              Express
            </span>
          )}
          <StatusBadge status={status} />
        </div>
      </div>

      <div className={styles.details}>
        <div className={styles.detail}>
          <span className={styles.label}>
            <MapPin size={12} aria-hidden="true" />
            Destination
          </span>
          <span className={styles.value}>{destinationCity}</span>
        </div>
        <div className={styles.detail}>
          <span className={styles.label}>
            <Scale size={12} aria-hidden="true" />
            Weight
          </span>
          <span className={styles.value}>{weightKg} kg</span>
        </div>
        <div className={styles.detail}>
          <span className={styles.label}>
            <Truck size={12} aria-hidden="true" />
            Service
          </span>
          <span className={`${styles.value} ${styles.capitalize}`}>
            {serviceType}
          </span>
        </div>
        <div className={styles.detail}>
          <span className={styles.label}>
            <IndianRupee size={12} aria-hidden="true" />
            Charge
          </span>
          <span className={styles.charge}>₹{charge}</span>
        </div>
      </div>

      <div className={styles.progress}>
        <ParcelProgress status={status} />
      </div>

      {status === 'booked' && onCancel && (
        <div className={styles.footer}>
          <Button
            variant="dangerGhost"
            size="sm"
            onClick={() => onCancel(trackingId)}
            loading={cancelling}
          >
            {cancelling ? 'Cancelling…' : 'Cancel booking'}
          </Button>
        </div>
      )}
    </article>
  );
}
