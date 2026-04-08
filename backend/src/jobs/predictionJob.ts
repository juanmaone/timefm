import cron from 'node-cron';
import { getMarketPrice } from '../services/marketPrice.js';
import { generatePrediction } from '../services/timefmAdapter.js';
import { cachePrediction, getCachedPrediction } from '../services/predictionCache.js';
import type { CachedStatus } from '../services/predictionCache.js';

// Copy strings (exact from spec)
const COPY_UP =
  'El dólar cripto está en alza. Históricamente, este es un buen momento para refugiar tus pesos.';
const COPY_DOWN =
  'El mercado está corrigiendo a la baja. Quizás te convenga esperar unas horas para conseguir un mejor precio.';

/**
 * Main prediction job: fetch price, generate prediction, cache result.
 * This is called both on-demand (startup) and via cron schedule.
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
      // Don't crash on API failure — wait for next scheduled run
      return;
    }

    // Step 2: Get previous price from cache for variation calculation
    let previousPrice = currentPrice;
    try {
      const cached = await getCachedPrediction();
      if (cached && cached.price_ars_usdt) {
        previousPrice = cached.price_ars_usdt;
        console.log(`[PredictionJob] Previous cached price: ${previousPrice} ARS/USDT`);
      } else {
        console.log(`[PredictionJob] No previous cached price, using current as baseline`);
      }
    } catch (error) {
      console.warn(
        `[PredictionJob] Could not retrieve previous price: ${error instanceof Error ? error.message : 'unknown'}, using current`
      );
    }

    // Step 3: Generate prediction based on price variation
    let prediction;
    try {
      prediction = generatePrediction(currentPrice, previousPrice);
      console.log(
        `[PredictionJob] Prediction generated: trend=${prediction.trend}, confidence=${prediction.confidence}`
      );
    } catch (error) {
      console.error(
        `[PredictionJob] Prediction generation failed: ${error instanceof Error ? error.message : 'unknown error'}`
      );
      return;
    }

    // Step 4: Build full status object with copy
    const copy = prediction.trend === 'up' ? COPY_UP : COPY_DOWN;
    const timestamp = new Date().toISOString();

    const status: CachedStatus = {
      trend: prediction.trend,
      confidence: prediction.confidence,
      price_ars_usdt: currentPrice,
      timestamp,
      copy,
      updated_at: timestamp,
    };

    // Step 5: Cache the status
    try {
      await cachePrediction(status);
      console.log(`[PredictionJob] Prediction cached successfully`);
    } catch (error) {
      console.error(
        `[PredictionJob] Failed to cache prediction: ${error instanceof Error ? error.message : 'unknown error'}`
      );
      // Log but don't crash — demo doesn't require persistence guarantees
    }

    const jobEndTime = new Date();
    const duration = jobEndTime.getTime() - jobStartTime.getTime();
    console.log(`[PredictionJob] Completed in ${duration}ms`);
  } catch (error) {
    console.error(
      `[PredictionJob] Unexpected error: ${error instanceof Error ? error.message : 'unknown'}`
    );
  }
}

/**
 * Start the prediction job scheduler.
 * Runs immediately on startup, then schedules cron job for every hour.
 *
 * Schedule: "0 * * * *" = every hour at minute 0
 */
export function startPredictionJobSchedule(): void {
  console.log('[PredictionJob] Initializing prediction job scheduler');

  // Run immediately (warm start)
  runPredictionJob().catch((error) => {
    console.error(
      `[PredictionJob] Startup run failed: ${error instanceof Error ? error.message : 'unknown'}`
    );
  });

  // Schedule hourly execution
  cron.schedule('0 * * * *', () => {
    console.log('[PredictionJob] Cron triggered, starting scheduled job');
    runPredictionJob().catch((error) => {
      console.error(
        `[PredictionJob] Scheduled run failed: ${error instanceof Error ? error.message : 'unknown'}`
      );
    });
  });

  console.log('[PredictionJob] Scheduler started: will run at top of every hour');
}
