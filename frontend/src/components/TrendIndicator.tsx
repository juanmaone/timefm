import styles from './TrendIndicator.module.css';

interface TrendIndicatorProps {
  trend: 'up' | 'down' | null;
}

/**
 * Displays a ↑ or ↓ arrow glyph colored and animated per the current trend.
 * Loading state: static gray dash glyph, no animation.
 * Per UI-SPEC Component Inventory > TrendIndicator.
 */
export function TrendIndicator({ trend }: TrendIndicatorProps) {
  if (trend === null) {
    return <div className={styles.loading}>—</div>;
  }

  return (
    <div
      className={`${styles.arrow} ${trend === 'up' ? styles.up : styles.down}`}
      aria-label={trend === 'up' ? 'Tendencia al alza' : 'Tendencia a la baja'}
    >
      {trend === 'up' ? '↑' : '↓'}
    </div>
  );
}
