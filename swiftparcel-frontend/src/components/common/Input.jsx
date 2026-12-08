import { useId } from 'react';
import styles from './Input.module.css';

export default function Input({
  label,
  error,
  hint,
  id,
  rightSlot,
  className = '',
  ...props
}) {
  const autoId = useId();
  const inputId = id || autoId;
  const errorId = `${inputId}-error`;

  return (
    <div className={`${styles.field} ${className}`}>
      {label && (
        <label htmlFor={inputId} className={styles.label}>
          {label}
        </label>
      )}
      <div
        className={[
          styles.control,
          rightSlot ? styles.hasSlot : '',
          error ? styles.invalid : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <input
          id={inputId}
          className={styles.input}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? errorId : undefined}
          {...props}
        />
        {rightSlot && <span className={styles.slot}>{rightSlot}</span>}
      </div>
      {error ? (
        <p className={styles.error} id={errorId}>
          {error}
        </p>
      ) : hint ? (
        <p className={styles.hint}>{hint}</p>
      ) : null}
    </div>
  );
}
