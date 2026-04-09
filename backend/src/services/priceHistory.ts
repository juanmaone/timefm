import redis from '../redis.js';

export interface PricePoint {
  price: number;
  timestamp: string;
}

const HISTORY_KEY = 'market:price:history';
const MAX_STORED = 10_000; // keep up to ~7 days at 1-min granularity

/**
 * Pushes a price point to the front of the history list and trims to MAX_STORED.
 * List is stored newest-first (LPUSH).
 */
export async function pushPricePoint(price: number, timestamp?: string): Promise<void> {
  const point: PricePoint = {
    price,
    timestamp: timestamp ?? new Date().toISOString(),
  };
  await redis.lpush(HISTORY_KEY, JSON.stringify(point));
  await redis.ltrim(HISTORY_KEY, 0, MAX_STORED - 1);
}

/**
 * Returns the last `count` price points ordered oldest → newest.
 */
export async function getPriceHistory(count: number): Promise<PricePoint[]> {
  const raw = await redis.lrange(HISTORY_KEY, 0, count - 1);
  return raw.reverse().map((s) => JSON.parse(s) as PricePoint);
}

/**
 * Returns the total number of stored price points.
 */
export async function getPriceHistoryCount(): Promise<number> {
  return redis.llen(HISTORY_KEY);
}

/**
 * Clears all price history (used by seed reset).
 */
export async function clearPriceHistory(): Promise<void> {
  await redis.del(HISTORY_KEY);
}
