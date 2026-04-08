import { useState } from 'react';
import type { MarketStatus } from '../types/market';
import { simulate } from '../services/api';
import styles from './DemoToggle.module.css';

interface DemoToggleProps {
  /** Called with the fresh MarketStatus after simulate succeeds */
  onSimulated: (status: MarketStatus) => void;
}

/**
 * Checkbox toggle that calls /api/simulate to alternate UP/DOWN trend.
 * First activation → UP, second → DOWN, third → UP... (binary toggle).
 * While request in flight: disables toggle, sets opacity 0.6.
 * On error: shows "Error al cambiar modo. Reintentá."
 * Per UI-SPEC Component Inventory > DemoToggle and Interaction Contract > DemoToggle interaction.
 */
export function DemoToggle({ onSimulated }: DemoToggleProps) {
  const [active, setActive] = useState(false);
  const [currentTrend, setCurrentTrend] = useState<'up' | 'down'>('up');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleChange() {
    setLoading(true);
    setError(null);

    // Next trend to simulate: if not yet active or last was down, next is up; if last was up, next is down
    const nextTrend: 'up' | 'down' = !active ? 'up' : currentTrend === 'up' ? 'down' : 'up';

    try {
      const status = await simulate(nextTrend);
      setActive(true);
      setCurrentTrend(nextTrend);
      onSimulated(status);
    } catch {
      setError('Error al cambiar modo. Reintentá.');
    } finally {
      setLoading(false);
    }
  }

  // Label: "Modo Demo" when inactive, "Modo Demo (↑ ALZA)" or "Modo Demo (↓ BAJA)" when active
  const labelText = active
    ? currentTrend === 'up'
      ? 'Modo Demo (↑ ALZA)'
      : 'Modo Demo (↓ BAJA)'
    : 'Modo Demo';

  return (
    <div className={styles.container}>
      <label
        className={`${styles.toggle} ${loading ? styles.disabled : ''}`}
      >
        <span className={styles.label}>{labelText}</span>
        <input
          type="checkbox"
          checked={active && currentTrend !== undefined}
          onChange={handleChange}
          disabled={loading}
          aria-label="Modo Demo"
          className={styles.checkbox}
        />
        <span
          className={`${styles.track} ${active ? styles.trackOn : styles.trackOff}`}
          aria-hidden="true"
        />
      </label>
      {error && <p className={styles.error}>{error}</p>}
    </div>
  );
}
