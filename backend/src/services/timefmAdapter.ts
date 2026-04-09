/**
 * TimeFM-inspired time series adapter.
 *
 * Implements a multi-signal analysis pipeline that approximates the kind of
 * features a foundation time-series model (Google TimeFM) would extract:
 *   - Exponential Moving Averages (fast + slow) for trend direction
 *   - Rate-of-Change momentum for acceleration
 *   - Rolling volatility (std-dev) for confidence estimation
 *   - Soft mean-reversion dampening for long-horizon projections
 *
 * generateProjections() produces 60 future price points (next 60 minutes)
 * with realistic noise calibrated to recent volatility.
 */

// Types for prediction
export interface Prediction {
  trend: 'up' | 'down';
  confidence: number;
  horizon_hours: number;
}

export interface ProjectionResult {
  trend: 'up' | 'down';
  confidence: number;
  horizon_minutes: number;
  projections: number[]; // 60 price points, 1 per minute
  projectionTimestamps: string[];
}

// ── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Exponential moving average over an array.
 * alpha = 2 / (period + 1)
 */
function ema(prices: number[], period: number): number[] {
  if (prices.length === 0) return [];
  const alpha = 2 / (period + 1);
  const result: number[] = [prices[0]];
  for (let i = 1; i < prices.length; i++) {
    result.push(alpha * prices[i] + (1 - alpha) * result[i - 1]);
  }
  return result;
}

/**
 * Rolling standard deviation over a window.
 */
function rollingStdDev(prices: number[], window: number): number {
  const slice = prices.slice(-window);
  if (slice.length < 2) return 0;
  const mean = slice.reduce((a, b) => a + b, 0) / slice.length;
  const variance = slice.reduce((sum, v) => sum + (v - mean) ** 2, 0) / slice.length;
  return Math.sqrt(variance);
}

/**
 * Rate of change over `period` steps (as a fraction).
 */
function rateOfChange(prices: number[], period: number): number {
  if (prices.length < period + 1) return 0;
  const prev = prices[prices.length - 1 - period];
  const last = prices[prices.length - 1];
  if (prev === 0) return 0;
  return (last - prev) / prev;
}

// ── Public API ────────────────────────────────────────────────────────────────

/**
 * Legacy two-price analysis kept for backward compatibility.
 */
export function analyzePriceTrend(prices: number[]): Prediction {
  if (!prices || prices.length < 2) {
    throw new Error('analyzePriceTrend requires at least 2 price points');
  }

  const lastPrice = prices[prices.length - 1];
  const prevPrice = prices[prices.length - 2];

  if (prevPrice <= 0) throw new Error('Invalid price value');

  const variationPercent = ((lastPrice - prevPrice) / prevPrice) * 100;

  let trend: 'up' | 'down';
  let confidence: number;

  if (variationPercent > 0.5) {
    trend = 'up';
    confidence = 0.85;
  } else if (variationPercent < -0.5) {
    trend = 'down';
    confidence = 0.85;
  } else {
    trend = Math.random() > 0.5 ? 'up' : 'down';
    confidence = 0.3;
  }

  return { trend, confidence, horizon_hours: 24 };
}

export function generatePrediction(currentPrice: number, previousPrice: number): Prediction {
  return analyzePriceTrend([previousPrice, currentPrice]);
}

/**
 * Full TimeFM-style analysis using a window of recent prices.
 *
 * @param prices  Array of prices ordered oldest → newest (minimum 10 required)
 * @param horizon Number of future points to project (default: 60 minutes)
 */
export function analyzeAndProject(prices: number[], horizon = 60): ProjectionResult {
  if (prices.length < 10) {
    throw new Error('analyzeAndProject requires at least 10 price points');
  }

  // ── Signal extraction ───────────────────────────────────────────────────
  const fastEma = ema(prices, 12);
  const slowEma = ema(prices, 26);

  const lastFast = fastEma[fastEma.length - 1];
  const lastSlow = slowEma[slowEma.length - 1];
  const emaSpread = (lastFast - lastSlow) / lastSlow; // positive = bullish

  const roc5 = rateOfChange(prices, 5);   // 5-min momentum
  const roc15 = rateOfChange(prices, 15); // 15-min momentum

  // Volatility as % of price
  const volWindow = Math.min(30, prices.length);
  const stdDev = rollingStdDev(prices, volWindow);
  const lastPrice = prices[prices.length - 1];
  const volPct = lastPrice > 0 ? stdDev / lastPrice : 0;

  // ── Trend decision ──────────────────────────────────────────────────────
  // Combine EMA spread + short-term ROC + medium-term ROC
  const bullishScore =
    (emaSpread > 0 ? 1 : 0) * 0.4 +
    (roc5 > 0 ? 1 : 0) * 0.35 +
    (roc15 > 0 ? 1 : 0) * 0.25;

  const trend: 'up' | 'down' = bullishScore >= 0.5 ? 'up' : 'down';

  // Confidence: stronger signal = higher confidence, dampened by volatility
  const signalStrength = Math.abs(emaSpread) / (volPct + 1e-6);
  const rawConfidence = 0.5 + Math.min(signalStrength * 50, 0.45);
  const confidence = parseFloat(Math.min(rawConfidence, 0.95).toFixed(3));

  // ── Projection ──────────────────────────────────────────────────────────
  // Per-step drift = weighted average of recent ROCs
  const driftPerStep = (roc5 * 0.6 + roc15 * 0.4) / 15; // normalize to per-minute
  // Mean reversion strength
  const longMean = prices.slice(-Math.min(120, prices.length)).reduce((a, b) => a + b, 0) /
    Math.min(120, prices.length);

  const now = Date.now();
  const projections: number[] = [];
  const projectionTimestamps: string[] = [];

  let projectedPrice = lastPrice;

  for (let i = 1; i <= horizon; i++) {
    // Drift component
    const drift = projectedPrice * driftPerStep;
    // Mean-reversion component (pulls price toward the 120-min average)
    const reversion = (longMean - projectedPrice) * 0.003;
    // Noise scaled to recent volatility (dampened over horizon)
    const noiseScale = stdDev * Math.max(1 - i / (horizon * 2), 0.3);
    const u1 = Math.random();
    const u2 = Math.random();
    const noise = Math.sqrt(-2 * Math.log(u1 + 1e-9)) * Math.cos(2 * Math.PI * u2) * noiseScale;

    projectedPrice = Math.max(projectedPrice + drift + reversion + noise, 1);
    projections.push(parseFloat(projectedPrice.toFixed(2)));
    projectionTimestamps.push(new Date(now + i * 60_000).toISOString());
  }

  return {
    trend,
    confidence,
    horizon_minutes: horizon,
    projections,
    projectionTimestamps,
  };
}
