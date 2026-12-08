import styles from './LoadingSpinner.module.css';

export default function LoadingSpinner({ size = 'md', label = 'Loading' }) {
  return (
    <span
      className={`${styles.spinner} ${styles[size]}`}
      role="status"
      aria-label={label}
    />
  );
}
