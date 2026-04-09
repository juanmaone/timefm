import { useState, useEffect, useCallback } from 'react';
import {
  ComposedChart,
  Line,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { fetchPriceHistory } from '../services/api';
import type { PriceHistoryResponse } from '../types/market';
import styles from './PriceChart.module.css';

interface ChartPoint {
  time: string;       // short label for X axis
  fullTime: string;   // full ISO for tooltip
  history?: number;
  projection?: number;
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false });
}

function formatPrice(price: number): string {
  return '$' + new Intl.NumberFormat('es-AR', { minimumFractionDigits: 0 }).format(price);
}

/**
 * Sub-sample an array to at most `max` points, keeping first + last.
 */
function subsample<T>(arr: T[], max: number): T[] {
  if (arr.length <= max) return arr;
  const step = arr.length / max;
  const result: T[] = [];
  for (let i = 0; i < max - 1; i++) {
    result.push(arr[Math.round(i * step)]);
  }
  result.push(arr[arr.length - 1]);
  return result;
}

const HISTORY_DISPLAY_POINTS = 120; // show last 2h in chart (readable)
const POLL_INTERVAL_MS = 60_000;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  const entry = payload[0];
  const isProjection = entry.name === 'Proyección';
  return (
    <div className={styles.tooltip}>
      <p className={styles.tooltipTime}>{label}</p>
      <p className={`${styles.tooltipPrice} ${isProjection ? styles.tooltipProjection : ''}`}>
        {isProjection ? '~ ' : ''}{formatPrice(entry.value)}
      </p>
      <p className={styles.tooltipLabel}>{entry.name}</p>
    </div>
  );
}

export function PriceChart() {
  const [data, setData] = useState<PriceHistoryResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetchPriceHistory();
      setData(res);
      setError(null);
    } catch {
      setError('No se pudo cargar el historial de precios.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(load, POLL_INTERVAL_MS);
    return () => clearInterval(id);
  }, [load]);

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await fetch('/api/seed-demo', { method: 'POST' });
      await load();
    } finally {
      setSeeding(false);
    }
  };

  if (loading) {
    return (
      <div className={styles.container}>
        <p className={styles.loading}>Cargando historial...</p>
      </div>
    );
  }

  if (error || !data || data.history.length < 2) {
    return (
      <div className={styles.container}>
        <p className={styles.errorMsg}>{error ?? 'Sin datos históricos.'}</p>
        <button
          className={styles.seedBtn}
          onClick={handleSeed}
          disabled={seeding}
        >
          {seeding ? 'Generando datos...' : 'Generar datos de demo (7000 puntos)'}
        </button>
      </div>
    );
  }

  // Build chart data: subsample history + all projections
  const historySlice = data.history.slice(-HISTORY_DISPLAY_POINTS);
  const sampledHistory = subsample(historySlice, 80);

  const historyPoints: ChartPoint[] = sampledHistory.map((p) => ({
    time: formatTime(p.timestamp),
    fullTime: p.timestamp,
    history: p.price,
  }));

  // Connector: last history point also gets a projection value so the bar starts there
  const lastHistoryPrice = data.history[data.history.length - 1].price;

  const projectionPoints: ChartPoint[] = data.projections.map((p) => ({
    time: formatTime(p.timestamp),
    fullTime: p.timestamp,
    projection: p.price,
  }));

  // Attach last history price as a bridge point at the join
  if (projectionPoints.length > 0) {
    projectionPoints.unshift({
      time: formatTime(data.history[data.history.length - 1].timestamp),
      fullTime: data.history[data.history.length - 1].timestamp,
      projection: lastHistoryPrice,
    });
  }

  const chartData = [...historyPoints, ...projectionPoints];

  const allPrices = [...sampledHistory.map((p) => p.price), ...data.projections.map((p) => p.price)];
  const minPrice = Math.min(...allPrices) * 0.998;
  const maxPrice = Math.max(...allPrices) * 1.002;

  const trendColor = data.trend === 'up' ? '#22c55e' : '#ef4444';
  const trendLabel = data.trend === 'up' ? '↑ Alza' : '↓ Baja';
  const confidencePct = Math.round(data.confidence * 100);

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h2 className={styles.title}>Historial de precios</h2>
          <p className={styles.subtitle}>
            Últimas 6 horas · {data.totalStored.toLocaleString('es-AR')} registros almacenados
          </p>
        </div>
        <div className={styles.badge} style={{ borderColor: trendColor, color: trendColor }}>
          {trendLabel} · {confidencePct}% confianza
        </div>
      </div>

      <ResponsiveContainer width="100%" height={300}>
        <ComposedChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
          <XAxis
            dataKey="time"
            tick={{ fill: '#888', fontSize: 11 }}
            interval="preserveStartEnd"
            minTickGap={40}
          />
          <YAxis
            domain={[minPrice, maxPrice]}
            tick={{ fill: '#888', fontSize: 11 }}
            tickFormatter={(v: number) => formatPrice(v)}
            width={72}
          />
          <Tooltip content={<CustomTooltip />} />
          <ReferenceLine
            x={formatTime(data.history[data.history.length - 1].timestamp)}
            stroke="#555"
            strokeDasharray="4 4"
            label={{ value: 'Ahora', fill: '#888', fontSize: 11 }}
          />
          <Line
            type="monotone"
            dataKey="history"
            name="Historial"
            stroke="#60a5fa"
            strokeWidth={2}
            dot={false}
            connectNulls={false}
          />
          <Bar
            dataKey="projection"
            name="Proyección"
            fill={trendColor}
            opacity={0.5}
            radius={[2, 2, 0, 0]}
          />
        </ComposedChart>
      </ResponsiveContainer>

      <div className={styles.legend}>
        <span className={styles.legendHistory}>— Historial real</span>
        <span className={styles.legendProjection} style={{ color: trendColor }}>
          ▪ Proyección próx. hora
        </span>
      </div>
    </div>
  );
}
