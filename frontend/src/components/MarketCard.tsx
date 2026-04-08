import { TrendIndicator } from './TrendIndicator';
import type { MarketStatus } from '../types/market';
import styles from './MarketCard.module.css';

interface MarketCardProps {
  data: MarketStatus | null;
  loading: boolean;
  error: string | null;
}

/**
 * Formats price as "$XX,XXX.XX ARS/USDT" using Argentine locale.
 * Per UI-SPEC API Contract: new Intl.NumberFormat('es-AR', { minimumFractionDigits: 2 }).format(price)
 */
function formatPrice(price: number): string {
  return (
    '$' +
    new Intl.NumberFormat('es-AR', { minimumFractionDigits: 2 }).format(price) +
    ' ARS/USDT'
  );
}

/**
 * Formats relative timestamp from ISO 8601 updated_at.
 * Per UI-SPEC: "Actualizado hace X minutos". If < 1 min: "Actualizado hace menos de un minuto".
 * On error: "Error al actualizar — reintentando..."
 */
function formatTimestamp(updatedAt: string, error: string | null): string {
  if (error) return 'Error al actualizar — reintentando...';
  if (!updatedAt) return '';
  const diffMs = Date.now() - new Date(updatedAt).getTime();
  const diffMin = Math.floor(diffMs / 60_000);
  if (diffMin < 1) return 'Actualizado hace menos de un minuto';
  return `Actualizado hace ${diffMin} minutos`;
}

/**
 * Main card layout (top to bottom, centered):
 * 1. TrendIndicator
 * 2. Copy paragraph
 * 3. Price heading
 * 4. Timestamp label
 *
 * Loading skeleton: dash arrow, "Consultando el mercado...", "—" price, empty timestamp.
 * Per UI-SPEC Component Inventory > MarketCard.
 */
export function MarketCard({ data, loading, error }: MarketCardProps) {
  const isLoading = loading && !data;

  const trend = isLoading ? null : (data?.trend ?? null);
  const copy = isLoading
    ? 'Consultando el mercado...'
    : (data?.copy ?? 'No hay datos disponibles. Volvé a intentar en unos minutos.');
  const price = isLoading ? '—' : data ? formatPrice(data.price_ars_usdt) : '—';
  const timestamp = isLoading ? '' : data ? formatTimestamp(data.updated_at, error) : '';

  return (
    <div className={styles.card}>
      <TrendIndicator trend={trend} />

      <p
        className={styles.copy}
        aria-live="polite"
      >
        {copy}
      </p>

      <p
        className={`${styles.price} ${data?.trend === 'up' ? styles.priceUp : data?.trend === 'down' ? styles.priceDown : ''}`}
      >
        {price}
      </p>

      <p
        className={styles.timestamp}
        role="status"
      >
        {timestamp}
      </p>
    </div>
  );
}
