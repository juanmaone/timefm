import type { MarketStatus } from '../types/market';

/**
 * Fetches current market status from backend.
 * In development, Vite proxy forwards /api/* to http://localhost:3000.
 */
export async function fetchMarketStatus(): Promise<MarketStatus> {
  const res = await fetch('/api/market-status');
  if (!res.ok) {
    throw new Error(`Failed to fetch market status: ${res.status} ${res.statusText}`);
  }
  return res.json() as Promise<MarketStatus>;
}

/**
 * Calls simulate endpoint to override current trend.
 * @param trend - 'up' or 'down'
 */
export async function simulate(trend: 'up' | 'down'): Promise<MarketStatus> {
  const res = await fetch(`/api/simulate?trend=${trend}`);
  if (!res.ok) {
    throw new Error(`Failed to simulate trend: ${res.status} ${res.statusText}`);
  }
  return res.json() as Promise<MarketStatus>;
}
