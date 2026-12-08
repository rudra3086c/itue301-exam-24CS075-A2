import { AlertTriangle, RefreshCw } from 'lucide-react';
import Button from './Button';
import styles from './ErrorState.module.css';

export default function ErrorState({
  title = 'Something went wrong',
  message = 'We could not load this information. Please try again.',
  onRetry,
  retryLabel = 'Try again',
}) {
  return (
    <div className={styles.wrapper} role="alert">
      <div className={styles.icon}>
        <AlertTriangle size={22} aria-hidden="true" />
      </div>
      <h3 className={styles.title}>{title}</h3>
      <p className={styles.message}>{message}</p>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry} className={styles.retry}>
          <RefreshCw size={15} aria-hidden="true" />
          {retryLabel}
        </Button>
      )}
    </div>
  );
}
