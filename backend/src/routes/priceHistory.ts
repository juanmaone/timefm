import express from 'express';
import { getPriceHistory, getPriceHistoryCount, clearPriceHistory, pushPricePoint } from '../services/priceHistory.js';
import { analyzeAndProject } from '../services/timefmAdapter.js';

const router = express.Router();

const MINUTES_PER_HOUR = 60;
const VIEW_HOURS = 6;
const PROJECTION_MINUTES = 60;
const VIEW_POINTS = VIEW_HOURS * MINUTES_PER_HOUR; // 360

/**
 * GET /api/price-history
 *
 * Returns the last 6 hours of price data + 60-minute projection.
 *
 * Response:
 * {
 *   history: { price: number, timestamp: string }[],  // last 360 points, oldest→newest
 *   projections: { price: number, timestamp: string }[], // 60 future points
 *   trend: "up" | "down",
 *   confidence: number,
 *   totalStored: number
 * }
 */
router.get('/price-history', async (req, res) => {
  try {
    const [history, totalStored] = await Promise.all([
      getPriceHistory(VIEW_POINTS),
      getPriceHistoryCount(),
    ]);

    if (history.length < 2) {
      return res.status(503).json({
        error: 'Insufficient price history',
        message: 'Not enough data yet. Try seeding via POST /api/seed-demo.',
        totalStored,
      });
    }

    // Run TimeFM analysis on available data (up to 2 hours for analysis window)
    const analysisWindow = history.slice(-Math.min(120, history.length));
    const prices = analysisWindow.map((p) => p.price);

    let trend: 'up' | 'down' = 'up';
    let confidence = 0.5;
    let projections: { price: number; timestamp: string }[] = [];

    if (prices.length >= 10) {
      const result = analyzeAndProject(prices, PROJECTION_MINUTES);
      trend = result.trend;
      confidence = result.confidence;
      projections = result.projections.map((price, i) => ({
        price,
        timestamp: result.projectionTimestamps[i],
      }));
    } else {
      // Minimal fallback: flat projection
      const last = prices[prices.length - 1];
      const now = Date.now();
      projections = Array.from({ length: PROJECTION_MINUTES }, (_, i) => ({
        price: last,
        timestamp: new Date(now + (i + 1) * 60_000).toISOString(),
      }));
    }

    res.json({
      history,
      projections,
      trend,
      confidence,
      totalStored,
    });
  } catch (error) {
    console.error('Error in /api/price-history:', error instanceof Error ? error.message : error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/seed-demo
 *
 * Seeds Redis with 7000 synthetic ARS/USDT price points (≈ 4.86 days, 1-min intervals).
 * Safe to call multiple times — clears existing history first.
 */
router.post('/seed-demo', async (req, res) => {
  try {
    const TOTAL = 7_000;
    const BASE_PRICE = 1_050;
    const now = Date.now();

    await clearPriceHistory();

    // Generate points oldest→newest, insert newest-first via pushPricePoint
    let price = BASE_PRICE;
    const series: { price: number; timestamp: string }[] = [];

    for (let i = TOTAL - 1; i >= 0; i--) {
      const timestamp = new Date(now - i * 60_000).toISOString();
      const hourOfDay = new Date(now - i * 60_000).getUTCHours();
      const volMult = hourOfDay >= 12 && hourOfDay <= 20 ? 1.8 : 0.7;
      const meanRev = ((BASE_PRICE - price) / BASE_PRICE) * 0.002;
      const drift = 0.00005;
      const baseVol = 0.0008;
      const u1 = Math.random();
      const u2 = Math.random();
      const z = Math.sqrt(-2 * Math.log(u1 + 1e-9)) * Math.cos(2 * Math.PI * u2);
      price = Math.max(price * (1 + drift + meanRev + baseVol * volMult * z), 100);
      series.push({ price: parseFloat(price.toFixed(2)), timestamp });
    }

    // Insert newest-first (LPUSH semantics)
    for (let i = series.length - 1; i >= 0; i--) {
      await pushPricePoint(series[i].price, series[i].timestamp);
    }

    res.json({
      seeded: series.length,
      first: series[0].timestamp,
      last: series[series.length - 1].timestamp,
      firstPrice: series[0].price,
      lastPrice: series[series.length - 1].price,
    });
  } catch (error) {
    console.error('Error seeding demo data:', error instanceof Error ? error.message : error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
