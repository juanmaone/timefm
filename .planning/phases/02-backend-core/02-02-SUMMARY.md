---
phase: 02-backend-core
plan: "02"
subsystem: api
tags: [timefm, prediction, redis, cache, typescript]

# Dependency graph
requires:
  - phase: 01-foundation
    provides: TypeScript monorepo structure, Redis singleton (redis.ts), docker-compose setup

provides:
  - Prediction interface (trend, confidence, horizon_hours) for use by orchestration layer
  - analyzePriceTrend() function with threshold-based mock prediction logic
  - generatePrediction() convenience wrapper
  - CachedStatus interface with full market state shape
  - cachePrediction() / getCachedPrediction() for Redis persistence
  - clearPredictionCache() and updateCachedCopy() utilities

affects:
  - 02-03 (cronjob orchestration will import both services)
  - API layer (market-status endpoint will call getCachedPrediction)

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Threshold-based mock prediction: variation > 0.5% = high confidence, < 0.5% = low confidence random"
    - "Redis cache pattern: JSON serialize/deserialize with TTL via redis.set(key, json, 'EX', ttl)"
    - "Service module pattern: typed exports with no any, .js extension imports"

key-files:
  created:
    - backend/src/services/timefmAdapter.ts
    - backend/src/services/predictionCache.ts
  modified: []

key-decisions:
  - "Confidence values hardcoded to 0.85 (strong signal) and 0.3 (weak signal) as specified"
  - "horizon_hours always 24 — mock implementation, not variable"
  - "getCachedPrediction returns null on error (not throw) to allow graceful fallback in cronjob"
  - "cachePrediction throws on error to ensure cronjob knows when persistence fails"
  - "updateCachedCopy included for future API use — allows copy refresh without full prediction re-run"

patterns-established:
  - "Threshold pattern: ((lastPrice - prevPrice) / prevPrice) * 100 for variation calculation"
  - "Cache TTL: 7200 seconds (2 hours) matching cronjob cadence (1 hour = always fresh)"

requirements-completed:
  - PRED-01
  - PRED-02
  - PRED-04

# Metrics
duration: 2min
completed: 2026-04-08
---

# Phase 02 Plan 02: TimesFM Adapter and Prediction Cache Summary

**Threshold-based mock prediction adapter (±0.5% variation bands) with Redis JSON cache at market:status key with 7200s TTL.**

## Performance

- **Duration:** 2 min
- **Started:** 2026-04-08T17:21:57Z
- **Completed:** 2026-04-08T17:23:23Z
- **Tasks:** 2/2 completed
- **Files modified:** 2

## Accomplishments

- Created timefmAdapter.ts with Prediction interface and analyzePriceTrend() implementing variation threshold logic
- Created predictionCache.ts with CachedStatus interface and full CRUD operations for Redis persistence
- Both services use strict TypeScript with .js ESM imports, no any types

## Task Commits

Each task was committed atomically:

1. **Task 1: Create timefmAdapter.ts with mock prediction logic** - `c785c8c` (feat)
2. **Task 2: Create predictionCache.ts for Redis persistence** - `314e131` (feat)

## Files Created/Modified

- `backend/src/services/timefmAdapter.ts` - Mock TimesFM adapter with Prediction interface and threshold-based trend analysis
- `backend/src/services/predictionCache.ts` - Redis cache service for CachedStatus with 7200s TTL persistence

## Key Exports

### timefmAdapter.ts

```typescript
interface Prediction { trend: 'up' | 'down'; confidence: number; horizon_hours: number; }
function analyzePriceTrend(prices: number[]): Prediction
function generatePrediction(currentPrice: number, previousPrice: number): Prediction
```

### predictionCache.ts

```typescript
interface CachedStatus { trend: 'up' | 'down'; confidence: number; price_ars_usdt: number; timestamp: string; copy: string; updated_at: string; }
function cachePrediction(status: CachedStatus): Promise<void>
function getCachedPrediction(): Promise<CachedStatus | null>
function clearPredictionCache(): Promise<void>
function updateCachedCopy(newCopy: string): Promise<void>
```

## Prediction Logic

- Variation = ((lastPrice - prevPrice) / prevPrice) * 100
- > 0.5% → trend: 'up', confidence: 0.85
- < -0.5% → trend: 'down', confidence: 0.85
- Between ±0.5% → trend: random (Math.random() > 0.5), confidence: 0.3
- horizon_hours always 24

## Cache Specification

- Redis key: `market:status`
- TTL: 7200 seconds (2 hours)
- Stored as JSON string
- getCachedPrediction() returns null on cache miss or error (graceful fallback)
- cachePrediction() throws on error (cronjob must know if persistence fails)

## Deviations from Plan

None - plan executed exactly as written.

## Self-Check: PASSED

- [x] backend/src/services/timefmAdapter.ts exists
- [x] backend/src/services/predictionCache.ts exists
- [x] Commit c785c8c exists
- [x] Commit 314e131 exists
