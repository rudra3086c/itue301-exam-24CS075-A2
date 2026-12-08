import { MapPin, Package, ShieldCheck, Sparkles } from 'lucide-react';
import styles from './AuthLayout.module.css';

export default function AuthLayout({ children }) {
  return (
    <div className={styles.page}>
      <aside className={styles.brandPanel}>
        <div className={styles.brandTop}>
          <span className={styles.logo}>
            <Package size={22} aria-hidden="true" />
          </span>
          <span className={styles.wordmark}>SwiftParcel</span>
        </div>

        <div className={styles.hero}>
          <span className={styles.eyebrow}>Logistics, refined</span>
          <h1 className={styles.headline}>
            Move every parcel with total clarity.
          </h1>
          <p className={styles.lead}>
            Book shipments, follow delivery progress, and keep hubs running —
            all from one calm workspace.
          </p>

          <ul className={styles.features}>
            <li className={styles.feature}>
              <span className={styles.featureIcon}>
                <MapPin size={16} aria-hidden="true" />
              </span>
              <div>
                <strong>Live-aware tracking</strong>
                <span>Follow each parcel from hub to doorstep.</span>
              </div>
            </li>
            <li className={styles.feature}>
              <span className={styles.featureIcon}>
                <ShieldCheck size={16} aria-hidden="true" />
              </span>
              <div>
                <strong>Role-safe workspaces</strong>
                <span>Customers, agents, and admins see only their tools.</span>
              </div>
            </li>
            <li className={styles.feature}>
              <span className={styles.featureIcon}>
                <Sparkles size={16} aria-hidden="true" />
              </span>
              <div>
                <strong>Clear, instant charges</strong>
                <span>Know the price before you confirm the booking.</span>
              </div>
            </li>
          </ul>
        </div>

        <div className={styles.artwork} aria-hidden="true">
          <svg viewBox="0 0 460 240" className={styles.routeSvg}>
            <path
              d="M28 198 C 120 60, 210 250, 432 44"
              fill="none"
              stroke="rgba(255,255,255,0.22)"
              strokeWidth="2"
              strokeDasharray="7 10"
              className={styles.routeLine}
            />
            <circle cx="28" cy="198" r="8" fill="#FF7849" />
            <circle cx="432" cy="44" r="8" fill="#FF7849" />
            <circle cx="148" cy="128" r="6" fill="#FFFFFF" opacity="0.6" />
            <circle cx="272" cy="170" r="6" fill="#FFFFFF" opacity="0.6" />
          </svg>
          <span className={styles.glow} />
          <span className={styles.glowTwo} />
        </div>

        <p className={styles.brandFooter}>SwiftParcel courier platform</p>
      </aside>

      <main className={styles.content}>
        <div className={styles.mobileBrand}>
          <span className={styles.mobileLogo}>
            <Package size={18} aria-hidden="true" />
          </span>
          <span>SwiftParcel</span>
        </div>
        <div className={styles.card}>{children}</div>
      </main>
    </div>
  );
}
