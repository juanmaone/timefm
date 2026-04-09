import cron from 'node-cron';
import { getMarketPrice } from '../services/marketPrice.js';
import { analyzeAndProject } from '../services/timefmAdapter.js';
import { cachePrediction, getCachedPrediction } from '../services/predictionCache.js';
import { pushPricePoint, getPriceHistory } from '../services/priceHistory.js';
import type { CachedStatus } from '../services/predictionCache.js';

// Copy strings
const COPY_UP =
  'El dólar cripto está en alza. Históricamente, este es un buen momento para refugiar tus pesos.';
const COPY_DOWN =
  'El mercado está corrigiendo a la baja. Quizás te convenga esperar unas horas para conseguir un mejor precio.';

// Minimum history points needed for full analysis
const MIN_HISTORY_FOR_ANALYSIS = 10;
// How many recent points to feed to the analyzer (last ~2 hours)
const ANALYSIS_WINDOW = 120;

/**
 * Main prediction job: fetch price, store in history, run TimeFM analysis, cache result.
 */
export async function runPredictionJob(): Promise<void> {
  const jobStartTime = new Date();

  try {
    console.log(`[PredictionJob] Starting at ${jobStartTime.toISOString()}`);

    // Step 1: Get current market price
    let currentPrice: number;
    try {
      currentPrice = await getMarketPrice();
      console.log(`[PredictionJob] Current price: ${currentPrice} ARS/USDT`);
    } catch (error) {
      console.error(
        `[PredictionJob] Failed to fetch market price: ${error instanceof Error ? error.message : 'unknown error'}`
      );
      return;
    }

    // Step 2: Push to history list
    await pushPricePoint(currentPrice);

    // Step 3: Load recent history window for analysis
    const history = await getPriceHistory(ANALYSIS_WINDOW);
    const prices = history.map((p) => p.price);

    let trend: 'up' | 'down';
    let confidence: number;

    if (prices.length >= MIN_HISTORY_FOR_ANALYSIS) {
      // Full TimeFM-style analysis
      const result = analyzeAndProject(prices, 60);
      trend = result.trend;
      confidence = result.confidence;
      console.log(
        `[PredictionJob] TimeFM analysis: trend=${trend}, confidence=${confidence}, window=${prices.length}pts`
      );
    } else {
      // Fallback: simple two-point comparison
      const prevCached = await getCachedPrediction();
      const previousPrice = prevCached?.price_ars_usdt ?? currentPrice;
      const variation = (currentPrice - previousPrice) / previousPrice;
      trend = variation >= 0 ? 'up' : 'down';
      confidence = 0.3;
      console.log(`[PredictionJob] Fallback (insufficient history): trend=${trend}`);
    }

    // Step 4: Build and cache status
    const copy = trend === 'up' ? COPY_UP : COPY_DOWN;
    const timestamp = new Date().toISOString();

    const status: CachedStatus = {
      trend,
      confidence,
      price_ars_usdt: currentPrice,
      timestamp,
      copy,
      updated_at: timestamp,
    };

    await cachePrediction(status);

    const duration = Date.now() - jobStartTime.getTime();
    console.log(`[PredictionJob] Completed in ${duration}ms`);
  } catch (error) {
    console.error(
      `[PredictionJob] Unexpected error: ${error instanceof Error ? error.message : 'unknown'}`
    );
  }
}

/**
 * Starts the prediction scheduler.
 * Runs immediately on startup, then every minute.
 */
export function startPredictionJobSchedule(): void {
  console.log('[PredictionJob] Initializing prediction job scheduler');

  // Warm start
  runPredictionJob().catch((error) => {
    console.error(
      `[PredictionJob] Startup run failed: ${error instanceof Error ? error.message : 'unknown'}`
    );
  });

  // Every minute
  cron.schedule('* * * * *', () => {
    runPredictionJob().catch((error) => {
      console.error(
        `[PredictionJob] Scheduled run failed: ${error instanceof Error ? error.message : 'unknown'}`
      );
    });
  });

  console.log('[PredictionJob] Scheduler started: will run every minute');
}
