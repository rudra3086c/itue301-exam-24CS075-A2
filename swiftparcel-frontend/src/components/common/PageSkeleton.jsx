import styles from './PageSkeleton.module.css';

export default function PageSkeleton({ variant = 'cards', count = 6 }) {
  const items = Array.from({ length: count });

  if (variant === 'table') {
    return (
      <div className={styles.table} aria-hidden="true">
        {items.map((_, index) => (
          <div key={index} className={styles.row}>
            <span className={styles.line} />
            <span className={styles.line} />
            <span className={styles.line} />
            <span className={styles.lineShort} />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className={styles.grid} aria-hidden="true">
      {items.map((_, index) => (
        <div key={index} className={styles.card}>
          <div className={styles.cardTop}>
            <span className={styles.lineShort} />
            <span className={styles.pill} />
          </div>
          <span className={styles.line} />
          <span className={styles.line} />
          <span className={styles.lineShort} />
          <div className={styles.footer}>
            <span className={styles.pill} />
            <span className={styles.button} />
          </div>
        </div>
      ))}
    </div>
  );
}
