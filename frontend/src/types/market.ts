/**
 * Market status shape returned by GET /api/market-status.
 * Mirrors backend CachedStatus (backend/src/services/predictionCache.ts).
 * confidence is received but NOT displayed in v1 (deferred to v2 per REQUIREMENTS.md).
 */
export interface MarketStatus {
  trend: 'up' | 'down';
  confidence: number;      // received, not displayed in v1
  price_ars_usdt: number;
  copy: string;
  updated_at: string;      // ISO 8601
  timestamp: string;       // ISO 8601
}

/** State shape used by useMarketStatus hook */
export interface MarketStatusState {
  data: MarketStatus | null;
  loading: boolean;
  error: string | null;
}

/** Single price point in the historical series */
export interface PricePoint {
  price: number;
  timestamp: string; // ISO 8601
}

/** Response from GET /api/price-history */
export interface PriceHistoryResponse {
  history: PricePoint[];       // last 6h, oldest → newest
  projections: PricePoint[];   // next 60 minutes
  trend: 'up' | 'down';
  confidence: number;
  totalStored: number;
}
