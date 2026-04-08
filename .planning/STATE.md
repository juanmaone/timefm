---
gsd_state_version: 1.0
milestone: v1.0
milestone_name: milestone
status: Executing Phase 03
last_updated: "2026-04-08T16:42:00Z"
progress:
  total_phases: 3
  completed_phases: 2
  total_plans: 7
  completed_plans: 6
---

# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-04-08)

**Core value:** El usuario abre la app y en segundos sabe si conviene comprar dólar cripto ahora o esperar.
**Current focus:** Phase 03 — frontend

## Completed Work

### Phase 1 Progress

- [x] Plan 01-01: Foundation — Monorepo Structure and TypeScript
  - Status: COMPLETE (2026-04-08)
  - Tasks: 5/5 completed
  - Commits: 4 (e033655, df6830b, bbb8ba3, 9da44ba)
  - Summary: .planning/phases/01-foundation/01-01-SUMMARY.md

- [x] Plan 01-02: Docker Compose and Health Endpoint
  - Status: COMPLETE (2026-04-08)
  - Tasks: 6/6 completed
  - Commits: 5 (349a78e, f549300, a6eae97, 19fc402, 5d3ec21)
  - Summary: .planning/phases/01-foundation/01-02-SUMMARY.md

## Completed Requirements

- [x] INFRA-01: El proyecto tiene estructura monorepo
- [x] INFRA-02: Backend y Redis se pueden orquestar con docker-compose
- [x] INFRA-03: El backend compila TypeScript sin errores
- [x] INFRA-04: GET /health verifica conexión Redis

### Phase 2 Progress

- [x] Plan 02-01: Market Price Service (CryptoMKT + Redis cache)
  - Status: COMPLETE (2026-04-08)
  - Tasks: 1/1 completed
  - Commits: 1 (ba3e1b4)
  - Summary: .planning/phases/02-backend-core/02-01-SUMMARY.md

## Completed Requirements

- [x] INFRA-01: El proyecto tiene estructura monorepo
- [x] INFRA-02: Backend y Redis se pueden orquestar con docker-compose
- [x] INFRA-03: El backend compila TypeScript sin errores
- [x] INFRA-04: GET /health verifica conexión Redis
- [x] MARKET-01: Service queries CryptoMKT API for ARS/USDT price
- [x] MARKET-02: Price cached in Redis with 3600s TTL under 'market:price' key
- [x] MARKET-03: Service returns cached price on API failure

## Decisions

- CryptoMKT ticker v3 API returns map keyed by symbol (not nested .data), access via response.data['USDTARS'].last
- MarketPriceError extends Error to carry per-source error context for debugging

- [x] Plan 02-02: TimesFM Adapter and Prediction Cache
  - Status: COMPLETE (2026-04-08)
  - Tasks: 2/2 completed
  - Commits: 2 (c785c8c, 314e131)
  - Summary: .planning/phases/02-backend-core/02-02-SUMMARY.md

- [x] Plan 02-03: Cronjob Orchestration and Market Status API
  - Status: COMPLETE (2026-04-08)
  - Tasks: 3/3 completed
  - Commits: 3 (fed8ade, 2e93ea4, 327312a)
  - Summary: .planning/phases/02-backend-core/02-03-SUMMARY.md

## Completed Requirements

- [x] INFRA-01: El proyecto tiene estructura monorepo
- [x] INFRA-02: Backend y Redis se pueden orquestar con docker-compose
- [x] INFRA-03: El backend compila TypeScript sin errores
- [x] INFRA-04: GET /health verifica conexión Redis
- [x] MARKET-01: Service queries CryptoMKT API for ARS/USDT price
- [x] MARKET-02: Price cached in Redis with 3600s TTL under 'market:price' key
- [x] MARKET-03: Service returns cached price on API failure
- [x] PRED-01: Adapter receives array of prices and returns trend, confidence, horizon_hours
- [x] PRED-02: Mock logic based on ±0.5% variation thresholds
- [x] PRED-03: Cronjob runs hourly (schedule 0 * * * *) and on startup
- [x] PRED-04: Prediction persists in Redis with 7200s TTL under 'market:status'
- [x] API-01: GET /api/market-status returns trend, price, copy, timestamp
- [x] API-02: Copy adapted to trend (UP/DOWN messages)
- [x] API-03: GET /api/simulate overrides trend for QA/demos
- [x] API-04: Returns 400 if trend param invalid or missing

## Decisions

- CryptoMKT ticker v3 API returns map keyed by symbol (not nested .data), access via response.data['USDTARS'].last
- MarketPriceError extends Error to carry per-source error context for debugging
- Confidence values hardcoded to 0.85 (strong signal) and 0.3 (weak signal) as spec requires
- getCachedPrediction returns null on error to allow graceful fallback in cronjob
- cachePrediction throws on error so cronjob knows when persistence fails
- [Phase 02-backend-core]: startPredictionJobSchedule() called before app.listen for warm-start; simulate endpoint overrides Redis cache directly for consistency

### Phase 3 Progress

- [x] Plan 03-01: Frontend Scaffold and Data Layer
  - Status: COMPLETE (2026-04-08)
  - Tasks: 3/3 completed
  - Commits: 4 (b4a7266, 6633555, 11acdbe, 0a2a3bb)
  - Summary: .planning/phases/03-frontend/03-01-SUMMARY.md

## Completed Requirements

- [x] UI-05: useMarketStatus hook polls /api/market-status every 60 seconds

## Decisions

- Vite scaffold generated React 19 + Vite 8 (newer than plan examples) — accepted, fully compatible
- Named internal fetch function `doFetch` to avoid shadowing global fetch built-in
- package-lock.json committed for reproducible installs

## Next Action

Execute Plan 03-02: UI Components (MarketCard, TrendIndicator, DemoToggle).

---
*Last updated: 2026-04-08 after Plan 03-01 completion*
