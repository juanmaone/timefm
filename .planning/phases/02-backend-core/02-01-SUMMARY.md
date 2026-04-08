---
phase: 02-backend-core
plan: "01"
subsystem: backend-services
tags: [market-price, redis, caching, cryptomkt, binance, axios]
dependency_graph:
  requires:
    - backend/src/redis.ts (Redis singleton)
    - axios (HTTP client, already installed)
  provides:
    - backend/src/services/marketPrice.ts (getMarketPrice function)
    - market:price Redis cache key
  affects:
    - Plan 02-02 (prediction job will consume getMarketPrice)
    - Plan 02-03 (market status API will consume getMarketPrice)
tech_stack:
  added: []
  patterns:
    - "Fallback chain: primary API -> secondary API -> Redis cache"
    - "Redis cache with EX TTL using ioredis set(key, value, 'EX', ttl)"
    - "ESM imports with .js extension for local modules"
    - "TypeScript strict mode with no implicit any"
key_files:
  created:
    - backend/src/services/marketPrice.ts
  modified: []
decisions:
  - "Used CryptoMKT USDTARS ticker endpoint (response is a map keyed by symbol, not nested under .data)"
  - "Binance P2P fallback uses ARS/USDT pair to match primary source semantics"
  - "MarketPriceError interface extends Error to carry per-source error details"
metrics:
  duration: "5 minutes"
  completed_date: "2026-04-08"
  tasks_completed: 1
  files_created: 1
  files_modified: 0
---

# Phase 02 Plan 01: Market Price Service Summary

**One-liner:** Market price fetching service with CryptoMKT -> Binance P2P -> Redis cache fallback chain for ARS/USDT rate.

## What Was Built

`backend/src/services/marketPrice.ts` — A TypeScript service module that reliably provides the current ARS/USDT exchange price by chaining three data sources in priority order.

## How It Works

**Fallback chain:**

1. **CryptoMKT API** (`GET https://api.exchange.cryptomkt.com/api/3/public/ticker/USDTARS`) — primary source; extracts `response.data['USDTARS'].last` and validates it is a positive finite number.
2. **Binance P2P API** (`GET https://p2p.binance.com/bapi/c2c/v2/friendly/c2corder/queryAdLatestPrice?takerAsset=ARS&makerAsset=USDT`) — secondary source; extracts `response.data.data[0].adv.price`.
3. **Redis cache** (`GET market:price`) — last resort when both live APIs fail; returns whatever was stored in a previous successful fetch.

Any successful fetch (from either live API) writes the price to Redis with a 3600-second TTL before returning it.

If all three sources fail, the function throws a `MarketPriceError` containing per-source error messages.

## Key Exports

```typescript
// Primary export — used by cron job and API routes
export async function getMarketPrice(): Promise<number>

// Testing/monitoring helpers
export async function getCachedPrice(): Promise<number | null>
export async function clearPriceCache(): Promise<void>

// Extended error type
export interface MarketPriceError extends Error {
  cryptomktError: string;
  binanceError: string;
}
```

## Integration Points

| Dependency | Usage |
|------------|-------|
| `redis` (ioredis singleton) | `redis.get(CACHE_KEY)` / `redis.set(CACHE_KEY, price, 'EX', CACHE_TTL)` |
| `axios` | HTTP GET requests with 5-second timeout |
| Redis key `market:price` | Shared cache key written by this service, readable by other services |

## Configuration Constants

| Constant | Value | Purpose |
|----------|-------|---------|
| `CACHE_KEY` | `'market:price'` | Redis key for cached price |
| `CACHE_TTL` | `3600` | Cache TTL in seconds (1 hour) |
| `REQUEST_TIMEOUT` | `5000` | HTTP request timeout in milliseconds |

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Corrected CryptoMKT API response structure**
- **Found during:** Task 1 implementation
- **Issue:** Plan template assumed the price was at `response.data.data.last` (nested under a `.data` wrapper). The actual CryptoMKT ticker v3 API returns a map keyed by symbol: `{ "USDTARS": { "last": "...", ... } }`, so the correct access path is `response.data['USDTARS'].last`.
- **Fix:** Updated interface and access path to use `CryptoMktResponse` as a map type and access `response.data['USDTARS'].last`.
- **Files modified:** `backend/src/services/marketPrice.ts`
- **Commit:** ba3e1b4

**2. [Rule 2 - Missing validation] Added null check for Redis get return value**
- **Found during:** Task 1 implementation
- **Issue:** `redis.get()` returns `null` (not `undefined` or empty string) when key is absent. The plan's pseudocode checked `if (cachedPrice)` which is falsy for `null` but also for `"0"`. Changed to explicit `!== null` check for correctness.
- **Fix:** Used `if (cachedPrice !== null)` guard before parsing.
- **Files modified:** `backend/src/services/marketPrice.ts`
- **Commit:** ba3e1b4

## Known Stubs

None — all functionality is fully implemented with live API calls and Redis persistence.

## Self-Check: PASSED

- [x] `backend/src/services/marketPrice.ts` exists
- [x] `getMarketPrice`, `getCachedPrice`, `clearPriceCache` all exported
- [x] `CACHE_KEY = 'market:price'` and `CACHE_TTL = 3600` set
- [x] TypeScript compilation passes (`tsc --noEmit` clean)
- [x] Commit ba3e1b4 exists in git log
