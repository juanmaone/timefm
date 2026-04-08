---
phase: 02-backend-core
plan: "03"
subsystem: backend
tags: [cronjob, api, orchestration, node-cron, redis, market-status]
dependency_graph:
  requires:
    - 02-01 (marketPrice.ts - getMarketPrice)
    - 02-02 (timefmAdapter.ts - generatePrediction, predictionCache.ts - cachePrediction/getCachedPrediction)
  provides:
    - Hourly prediction cronjob (startPredictionJobSchedule)
    - GET /api/market-status endpoint
    - GET /api/simulate endpoint
  affects:
    - backend/src/index.ts (imports and wires all Phase 2 services)
    - Phase 3 frontend (consumes /api/market-status)
tech_stack:
  added:
    - "@types/node-cron@3.0.11 (devDependency, auto-added - Rule 3)"
  patterns:
    - "Cron schedule: '0 * * * *' via node-cron"
    - "Warm-start: runPredictionJob() called immediately before scheduling"
    - "Non-fatal error handling: log and return on fetch/adapter failure"
    - "Cache override pattern for simulate endpoint"
key_files:
  created:
    - backend/src/jobs/predictionJob.ts
    - backend/src/routes/marketStatus.ts
  modified:
    - backend/src/index.ts
    - backend/package.json (added @types/node-cron devDependency)
decisions:
  - "startPredictionJobSchedule() is called before app.listen() so the warm-start job fires during server init"
  - "simulate endpoint reads + overrides cached state rather than holding ephemeral state, ensuring consistency"
  - "getCachedPrediction in predictionJob provides previous price baseline; falls back to currentPrice on miss"
metrics:
  duration: "1m 53s"
  completed_date: "2026-04-08"
  tasks_completed: 3
  files_created: 2
  files_modified: 2
---

# Phase 2 Plan 03: Cronjob Orchestration and Market Status API Summary

**One-liner:** Hourly cron job orchestrates market price fetch, TimeFM mock prediction, and Redis cache; REST API exposes market status with adaptive Spanish copy and simulate override for QA/demos.

## What Was Built

### predictionJob.ts — Hourly Prediction Orchestrator

The `runPredictionJob()` function is the core orchestration step:

1. Fetches current ARS/USDT price via `getMarketPrice()` (CryptoMKT/Binance P2P with Redis fallback)
2. Retrieves previous price from `getCachedPrediction()` for variation calculation
3. Calls `generatePrediction(current, previous)` to determine trend and confidence
4. Builds a `CachedStatus` object with trend, confidence, price, copy, and timestamps
5. Persists result via `cachePrediction(status)`

The `startPredictionJobSchedule()` function starts the system:
- Runs `runPredictionJob()` immediately on server startup (warm start — no cold cache on first request)
- Schedules `cron.schedule('0 * * * *', ...)` for hourly execution

### marketStatus.ts — REST API Endpoints

**GET /api/market-status**
- Reads from Redis via `getCachedPrediction()`
- Returns full `CachedStatus` JSON on success
- Returns 503 with descriptive message if job has not run yet
- Returns 500 on unexpected error

**GET /api/simulate?trend=up|down**
- Validates `trend` query param (must be `'up'` or `'down'`, returns 400 otherwise)
- Reads current cached status, overrides `trend` and `copy`, writes back to Redis
- Returns 503 if no cached status exists to override
- Returns updated status object (immediately visible to GET /api/market-status)

### index.ts — Integration

Added two imports and wired the system:
```typescript
import { startPredictionJobSchedule } from './jobs/predictionJob.js';
import marketStatusRoutes from './routes/marketStatus.js';
```

`startPredictionJobSchedule()` is called during server initialization (before `app.listen`), and `marketStatusRoutes` is registered under `/api`.

## Copy Generation Logic

Copy strings are defined identically in both `predictionJob.ts` and `marketStatus.ts`:

- **UP:** "El dólar cripto está en alza. Históricamente, este es un buen momento para refugiar tus pesos."
- **DOWN:** "El mercado está corrigiendo a la baja. Quizás te convenga esperar unas horas para conseguir un mejor precio."

The job selects copy based on `prediction.trend`. The simulate endpoint selects copy based on the `trend` query parameter, ensuring the cached state always contains the correct copy for the active trend.

## Error Handling Strategy

The cronjob is designed to be resilient — it never crashes the server process:

| Failure point | Behavior |
|---|---|
| `getMarketPrice()` throws | Log error, `return` early (retry next hour) |
| `getCachedPrediction()` throws | Log warning, use `currentPrice` as previous baseline |
| `generatePrediction()` throws | Log error, `return` early (retry next hour) |
| `cachePrediction()` throws | Log error, continue (data loss acceptable for demo) |
| Unexpected error | Outer try/catch logs, never propagates |

API endpoints use `try/catch` to return appropriate HTTP error codes without crashing Express.

## Startup Sequence

```
app startup
  → app.use(express.json())
  → startPredictionJobSchedule()
      → runPredictionJob() [immediate warm start]
          → getMarketPrice() → generatePrediction() → cachePrediction()
      → cron.schedule('0 * * * *', ...) [registered for hourly runs]
  → app.use('/', healthRoutes)
  → app.use('/api', marketStatusRoutes)
  → app.listen(PORT)
```

## Integration Flow

```
GET /api/market-status
  → getCachedPrediction() → Redis 'market:status'

GET /api/simulate?trend=up
  → getCachedPrediction() → override → cachePrediction()

Cron (every hour / startup)
  → getMarketPrice() → getCachedPrediction() (for prev price)
  → generatePrediction(current, prev) → cachePrediction(status)
```

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Added @types/node-cron devDependency**
- **Found during:** Task 3 (typecheck)
- **Issue:** `tsc --noEmit` failed with TS7016 — no declaration file for `node-cron` module
- **Fix:** `npm install --save-dev @types/node-cron` — TypeScript now compiles cleanly
- **Files modified:** `backend/package.json`, `backend/package-lock.json`
- **Commit:** 327312a

## Known Stubs

None — all data flows are wired. The prediction logic in `generatePrediction()` (Plan 02-02) is a deliberate mock per project spec; this plan's integration is complete.

## Phase 2 Integration Complete

With Plan 02-03 complete, all Phase 2 services are wired into a working system:
- Market price fetching (Plan 02-01) feeds into the cronjob
- Prediction generation and caching (Plan 02-02) are orchestrated by the cronjob
- REST API exposes the cached state for Phase 3 frontend consumption

Phase 3 frontend can now `GET /api/market-status` to receive the full prediction state, and use `GET /api/simulate?trend=up|down` for demo mode.

## Self-Check: PASSED

All files verified present, all commits verified in git log:
- predictionJob.ts: FOUND
- marketStatus.ts: FOUND
- index.ts (modified): FOUND
- fed8ade (predictionJob): FOUND
- 2e93ea4 (marketStatus): FOUND
- 327312a (index.ts + package.json): FOUND
