import styles from './StatusBadge.module.css';

const STATUS = {
  booked: {
    label: 'Booked',
    bg: '#eff8ff',
    fg: '#175cd3',
    dot: '#2e90fa',
  },
  'in-transit': {
    label: 'In Transit',
    bg: '#fffaeb',
    fg: '#b54708',
    dot: '#f79009',
  },
  'out-for-delivery': {
    label: 'Out for Delivery',
    bg: '#f4f3ff',
    fg: '#5925dc',
    dot: '#7a5af8',
  },
  delivered: {
    label: 'Delivered',
    bg: '#ecfdf3',
    fg: '#027a48',
    dot: '#12b76a',
  },
  cancelled: {
    label: 'Cancelled',
    bg: '#f2f4f7',
    fg: '#475467',
    dot: '#98a2b3',
  },
};

export default function StatusBadge({ status }) {
  const config = STATUS[status] || STATUS.cancelled;

  return (
    <span
      className={styles.badge}
      style={{
        '--badge-bg': config.bg,
        '--badge-fg': config.fg,
        '--badge-dot': config.dot,
      }}
    >
      <span className={styles.dot} aria-hidden="true" />
      {config.label}
    </span>
  );
}
