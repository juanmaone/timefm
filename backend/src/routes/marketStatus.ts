import express from 'express';
import { getCachedPrediction, cachePrediction } from '../services/predictionCache.js';
import type { CachedStatus } from '../services/predictionCache.js';

const router = express.Router();

// Copy strings (exact from spec)
const COPY_UP =
  'El dólar cripto está en alza. Históricamente, este es un buen momento para refugiar tus pesos.';
const COPY_DOWN =
  'El mercado está corrigiendo a la baja. Quizás te convenga esperar unas horas para conseguir un mejor precio.';

/**
 * GET /api/market-status
 *
 * Returns current market prediction status from cache.
 * Includes: trend, confidence, price, copy, timestamp.
 *
 * Response (200):
 * {
 *   "trend": "up" | "down",
 *   "confidence": number,
 *   "price_ars_usdt": number,
 *   "copy": string,
 *   "updated_at": ISO string,
 *   "timestamp": ISO string
 * }
 *
 * Error (503): If no cached prediction available
 */
router.get('/market-status', async (req, res) => {
  try {
    const status = await getCachedPrediction();

    if (!status) {
      return res.status(503).json({
        error: 'Market status not yet available',
        message: 'Prediction job has not run yet. Please try again in a moment.',
        timestamp: new Date().toISOString(),
      });
    }

    // Return the cached status directly
    res.json(status);
  } catch (error) {
    console.error(
      'Error fetching market status:',
      error instanceof Error ? error.message : 'unknown error'
    );
    res.status(500).json({
      error: 'Internal server error',
      timestamp: new Date().toISOString(),
    });
  }
});

/**
 * GET /api/simulate?trend=up|down
 *
 * Simulation endpoint for QA and demos: overrides the current trend.
 * Updates the cached status with the specified trend and generates appropriate copy.
 *
 * Query Params:
 *   - trend (required): "up" or "down"
 *
 * Response (200): Updated status object with overridden trend
 * Error (400): If trend param is invalid or missing
 * Error (503): If no cached prediction to override
 */
router.get('/simulate', async (req, res) => {
  try {
    // Validate query parameter
    const trend = req.query.trend as string | undefined;

    if (!trend || !['up', 'down'].includes(trend)) {
      return res.status(400).json({
        error: 'Invalid trend parameter',
        message: "Query parameter 'trend' must be 'up' or 'down'",
        timestamp: new Date().toISOString(),
      });
    }

    // Get current cached status
    const current = await getCachedPrediction();

    if (!current) {
      return res.status(503).json({
        error: 'Cannot simulate: no cached prediction',
        message: 'Market status not yet available. Try GET /api/market-status first.',
        timestamp: new Date().toISOString(),
      });
    }

    // Create override status
    const copy = trend === 'up' ? COPY_UP : COPY_DOWN;
    const overrideStatus: CachedStatus = {
      ...current,
      trend: trend as 'up' | 'down',
      copy,
      updated_at: new Date().toISOString(),
    };

    // Cache the override
    await cachePrediction(overrideStatus);

    console.log(`[Simulate] Overrode trend to ${trend} via /api/simulate`);

    res.json(overrideStatus);
  } catch (error) {
    console.error(
      'Error in simulate endpoint:',
      error instanceof Error ? error.message : 'unknown error'
    );
    res.status(500).json({
      error: 'Internal server error',
      timestamp: new Date().toISOString(),
    });
  }
});

export default router;
