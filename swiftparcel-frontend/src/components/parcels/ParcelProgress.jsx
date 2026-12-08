import { Check } from 'lucide-react';
import styles from './ParcelProgress.module.css';

const STEPS = [
  { key: 'booked', label: 'Booked' },
  { key: 'in-transit', label: 'In Transit' },
  { key: 'out-for-delivery', label: 'Out for Delivery' },
  { key: 'delivered', label: 'Delivered' },
];

export default function ParcelProgress({ status }) {
  if (status === 'cancelled') {
    return (
      <div className={styles.cancelled}>
        <span className={styles.cancelledDot} aria-hidden="true" />
        Cancelled — this parcel is no longer in transit.
      </div>
    );
  }

  const currentIndex = STEPS.findIndex((step) => step.key === status);

  return (
    <ol
      className={styles.progress}
      aria-label={`Parcel progress: ${STEPS[currentIndex]?.label || status}`}
    >
      {STEPS.map((step, index) => {
        const state =
          index < currentIndex
            ? 'complete'
            : index === currentIndex
              ? 'current'
              : 'upcoming';

        return (
          <li key={step.key} className={`${styles.step} ${styles[state]}`}>
            <span className={styles.marker} aria-hidden="true">
              {index < currentIndex ? (
                <Check size={12} strokeWidth={3} />
              ) : (
                index + 1
              )}
            </span>
            <span className={styles.label}>{step.label}</span>
          </li>
        );
      })}
    </ol>
  );
}
