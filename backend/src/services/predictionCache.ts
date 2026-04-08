import redis from '../redis.js';
import type { Prediction } from './timefmAdapter.js';

// Types
export interface CachedStatus {
  trend: 'up' | 'down';
  confidence: number;
  price_ars_usdt: number;
  timestamp: string;
  copy: string;
  updated_at: string;
}

// Constants
const CACHE_KEY = 'market:status';
const CACHE_TTL = 7200; // 2 hours

/**
 * Caches a prediction result with full market status.
 * Persists in Redis as JSON string under 'market:status' key with 2-hour TTL.
 *
 * @param status - Full status object including trend, price, copy, timestamps
 */
export async function cachePrediction(status: CachedStatus): Promise<void> {
  try {
    const statusJson = JSON.stringify(status);
    await redis.set(CACHE_KEY, statusJson, 'EX', CACHE_TTL);
    console.log(`Cached market status: trend=${status.trend}, confidence=${status.confidence}, price=${status.price_ars_usdt}`);
  } catch (error) {
    throw new Error(
      `Failed to cache prediction: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

/**
 * Retrieves cached market status from Redis.
 *
 * @returns Cached status object if available, null if not cached or expired
 */
export async function getCachedPrediction(): Promise<CachedStatus | null> {
  try {
    const cached = await redis.get(CACHE_KEY);

    if (!cached) {
      return null;
    }

    const status = JSON.parse(cached) as CachedStatus;
    console.log(`Retrieved cached market status: trend=${status.trend}, updated_at=${status.updated_at}`);
    return status;
  } catch (error) {
    console.warn(
      `Error retrieving cached prediction: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
    return null;
  }
}

/**
 * Clears the cached market status (for testing or manual reset).
 */
export async function clearPredictionCache(): Promise<void> {
  await redis.del(CACHE_KEY);
  console.log('Cleared prediction cache');
}

/**
 * Updates only the copy field in cached status (used by API to display different copy).
 *
 * @param newCopy - New copy string to set
 */
export async function updateCachedCopy(newCopy: string): Promise<void> {
  const current = await getCachedPrediction();

  if (!current) {
    throw new Error('Cannot update copy: no cached prediction exists');
  }

  current.copy = newCopy;
  current.updated_at = new Date().toISOString();

  await cachePrediction(current);
}

// Re-export Prediction type for consumers that need both types
export type { Prediction };
