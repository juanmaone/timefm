---
phase: 02-backend-core
verified: 2026-04-08T00:00:00Z
status: passed
score: 9/9 must-haves verified
re_verification: false
---

# Phase 02: Backend Core Verification Report

**Phase Goal:** Cronjob funcionando cada hora que obtiene precio ARS/USDT, genera prediccion mockeada y la expone via API REST.
**Verified:** 2026-04-08
**Status:** PASSED
**Re-verification:** No — initial verification

---

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Market price service fetches ARS/USDT from CryptoMKT API | VERIFIED | `getMarketPrice()` calls `axios.get(CRYPTOMKT_API)` → `response.data['USDTARS'].last` |
| 2 | Fetched price is cached in Redis under `market:price` with 3600s TTL | VERIFIED | `redis.set(CACHE_KEY, price.toString(), 'EX', CACHE_TTL)` where CACHE_KEY='market:price', CACHE_TTL=3600 |
| 3 | On API failure, service returns last cached price from Redis | VERIFIED | Both API blocks catch errors and fall through to `redis.get(CACHE_KEY)` with `!== null` guard |
| 4 | On total failure (no cache), service throws descriptive error | VERIFIED | Throws `MarketPriceError` with `cryptomktError` and `binanceError` fields |
| 5 | TimesFM adapter calculates variation and returns trend/confidence/horizon_hours | VERIFIED | `analyzePriceTrend()` computes `((lastPrice - prevPrice) / prevPrice) * 100`; returns `{trend, confidence, horizon_hours: 24}` |
| 6 | Prediction is cached in Redis under `market:status` with 7200s TTL | VERIFIED | `predictionCache.ts`: CACHE_KEY='market:status', CACHE_TTL=7200, stored as JSON via `redis.set(key, json, 'EX', 7200)` |
| 7 | Cronjob executes on startup and then every hour via `0 * * * *` | VERIFIED | `startPredictionJobSchedule()` calls `runPredictionJob()` immediately, then `cron.schedule('0 * * * *', ...)` |
| 8 | GET /api/market-status returns JSON with trend, price, copy, and timestamp | VERIFIED | Route reads `getCachedPrediction()` and returns full `CachedStatus` object; returns 503 if no cache yet |
| 9 | GET /api/simulate?trend=up|down overrides Redis state and returns updated status | VERIFIED | Route validates param, reads cache, overrides trend+copy, writes back via `cachePrediction()`, returns updated object |

**Score:** 9/9 truths verified

---

### Required Artifacts

| Artifact | Exists | Substantive | Wired | Status |
|----------|--------|-------------|-------|--------|
| `backend/src/services/marketPrice.ts` | Yes | 142 lines, full fallback chain | Imported by `predictionJob.ts` | VERIFIED |
| `backend/src/services/timefmAdapter.ts` | Yes | 71 lines, threshold logic + both exports | Imported by `predictionJob.ts` | VERIFIED |
| `backend/src/services/predictionCache.ts` | Yes | 88 lines, full CRUD ops | Imported by `predictionJob.ts` and `marketStatus.ts` | VERIFIED |
| `backend/src/jobs/predictionJob.ts` | Yes | 127 lines, full orchestration | Imported and called in `index.ts` via `startPredictionJobSchedule()` | VERIFIED |
| `backend/src/routes/marketStatus.ts` | Yes | 121 lines, two routes | Registered in `index.ts` via `app.use('/api', marketStatusRoutes)` | VERIFIED |
| `backend/src/index.ts` | Yes | Modified — imports job + routes, calls scheduler | Entry point — wires everything | VERIFIED |

---

### Key Link Verification

| From | To | Via | Status | Evidence |
|------|----|-----|--------|----------|
| `predictionJob.ts` | `marketPrice.ts` | `getMarketPrice()` import + call | WIRED | Line 2 import, line 26 call |
| `predictionJob.ts` | `timefmAdapter.ts` | `generatePrediction()` import + call | WIRED | Line 3 import, line 55 call |
| `predictionJob.ts` | `predictionCache.ts` | `cachePrediction()` import + call | WIRED | Line 4 import, line 81 call |
| `marketStatus.ts` | `predictionCache.ts` | `getCachedPrediction()` import + call | WIRED | Line 2 import, lines 33 and 84 calls |
| `marketStatus.ts` | copy logic | `trend === 'up'` branch selects copy string | WIRED | Line 95: `trend === 'up' ? COPY_UP : COPY_DOWN` |
| `index.ts` | `predictionJob.ts` | `startPredictionJobSchedule()` call | WIRED | Line 4 import, line 15 call before `app.listen` |
| `index.ts` | `marketStatus.ts` | `app.use('/api', marketStatusRoutes)` | WIRED | Line 5 import, line 19 registration |
| `marketPrice.ts` | `redis.ts` | `redis.get/set` for `market:price` | WIRED | Lines 69, 95, 105 use redis with 'market:price' key |
| `predictionCache.ts` | `redis.ts` | `redis.get/set` for `market:status` | WIRED | Lines 27, 43 use redis with 'market:status' key |

---

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|--------------------|--------|
| `marketStatus.ts` `/market-status` | `status` | `getCachedPrediction()` → `redis.get('market:status')` → JSON.parse | Yes — Redis reads live JSON written by cronjob | FLOWING |
| `marketStatus.ts` `/simulate` | `overrideStatus` | reads `getCachedPrediction()`, spreads and overrides, writes back via `cachePrediction()` | Yes — mutates real Redis state | FLOWING |
| `predictionJob.ts` | `currentPrice` | `getMarketPrice()` → CryptoMKT/Binance HTTP calls → `redis.set` | Yes — live API with Redis fallback | FLOWING |
| `predictionJob.ts` | `prediction` | `generatePrediction(current, previous)` → `analyzePriceTrend([prev, curr])` | Yes — computed from real price data | FLOWING |

---

### Behavioral Spot-Checks

| Behavior | Check | Status |
|----------|-------|--------|
| TypeScript compilation clean | `npx tsc --noEmit` in backend/ | PASS (zero output) |
| `predictionJob.ts` exports `runPredictionJob` and `startPredictionJobSchedule` | Verified by reading file lines 17 and 106 | PASS |
| `node-cron` dependency present | `backend/package.json` line 17: `"node-cron": "^3.0.2"`, `@types/node-cron` in devDependencies | PASS |
| Cron schedule string correct | `cron.schedule('0 * * * *', ...)` at line 117 of predictionJob.ts | PASS |
| COPY_UP/COPY_DOWN strings identical in job and routes | Both files define identical Spanish copy strings | PASS |
| Commits exist in git log | All 6 feature commits verified (ba3e1b4, c785c8c, 314e131, fed8ade, 2e93ea4, 327312a) | PASS |

---

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|----------|
| MARKET-01 | 02-01 | Backend service queries CryptoMKT/Binance for ARS/USDT price | SATISFIED | `getMarketPrice()` in `marketPrice.ts` — CryptoMKT primary, Binance P2P fallback |
| MARKET-02 | 02-01 | Price stored in Redis with 1-hour TTL | SATISFIED | `redis.set('market:price', price, 'EX', 3600)` in `marketPrice.ts` |
| MARKET-03 | 02-01 | On API failure, returns last cached Redis price | SATISFIED | Both catch blocks fall through to `redis.get(CACHE_KEY)` before throwing |
| PRED-01 | 02-02 | Adapter receives prices, returns `{trend, confidence, horizon_hours}` | SATISFIED | `analyzePriceTrend(prices: number[]): Prediction` in `timefmAdapter.ts` |
| PRED-02 | 02-02 | Adapter is mocked (no external calls), based on price variation | SATISFIED | Pure computation using `((lastPrice - prevPrice) / prevPrice) * 100` |
| PRED-03 | 02-03 | Cronjob runs every hour, fetches price, calls adapter, caches result | SATISFIED | `predictionJob.ts` orchestrates full flow on `cron.schedule('0 * * * *', ...)` plus startup |
| PRED-04 | 02-02 | Prediction persists in Redis under `market:status` with 2-hour TTL | SATISFIED | `predictionCache.ts` CACHE_KEY='market:status', CACHE_TTL=7200 |
| API-01 | 02-03 | `GET /api/market-status` returns `{trend, confidence, price_ars_usdt, copy, updated_at}` | SATISFIED | Route returns full `CachedStatus` object containing all required fields |
| API-02 | 02-03 | Copy adapted to trend: up message or down message | SATISFIED | Both `predictionJob.ts` and `marketStatus.ts` select copy based on `prediction.trend` |
| API-03 | 02-03 | `GET /api/simulate?trend=up|down` forces Redis state | SATISFIED | Route validates param, overrides cache, returns updated object |
| API-04 | 02-03 (declared) | `GET /health` returns `{status, redis}` | SATISFIED | `health.ts` from Phase 1 implements this; registered in `index.ts` at `app.use('/', healthRoutes)` |

**Note — REQUIREMENTS.md documentation inconsistency:** The checkbox list at lines 17-19 of REQUIREMENTS.md shows MARKET-01, MARKET-02, MARKET-03 as `[ ]` (unchecked), and the Traceability table also shows them as "Pending". This is a stale documentation state — the implementation fully satisfies all three requirements. The traceability table should be updated to mark them Complete. This is a docs gap, not an implementation gap; no code is missing.

---

### Anti-Patterns Found

No blocking or warning-level anti-patterns found.

| File | Pattern Checked | Result |
|------|-----------------|--------|
| All 5 service/job/route files | TODO/FIXME/PLACEHOLDER | None found |
| All 5 files | `return null`, `return {}`, `return []` stub returns | None in non-test paths |
| `predictionCache.ts` | Unused `import type { Prediction }` | Not a stub — intentionally re-exported at line 87 for consumers |
| `predictionJob.ts` | `getCachedPrice` not imported (plan spec listed it) | Not a gap — job correctly uses `getCachedPrediction()` to read `price_ars_usdt` from cached status instead |

---

### Human Verification Required

#### 1. Live API connectivity

**Test:** Start the backend (`npm run dev`) with Redis running. Check server logs on startup — the warm-start job should run immediately.
**Expected:** Logs show `[PredictionJob] Starting at ...`, then `Market price fetched from CryptoMKT API: NNNN ARS/USDT`, then `[PredictionJob] Completed in NNNms`.
**Why human:** Requires live network access to CryptoMKT and Binance P2P APIs; cannot verify without starting services.

#### 2. GET /api/market-status response shape

**Test:** With server running, `curl http://localhost:3000/api/market-status`.
**Expected:** HTTP 200 with JSON body containing `trend` ("up" or "down"), `confidence` (0.85 or 0.3), `price_ars_usdt` (a large number like 1200), `copy` (Spanish text), `updated_at` (ISO timestamp).
**Why human:** Requires live server + Redis + network.

#### 3. GET /api/simulate endpoint override

**Test:** `curl "http://localhost:3000/api/simulate?trend=up"` followed by `curl http://localhost:3000/api/market-status`.
**Expected:** Both return `trend: "up"` and `copy` contains the alza text. Second call to simulate with `trend=down` should immediately change both.
**Why human:** Requires live server.

#### 4. Hourly cron re-execution

**Test:** Observe server logs at the top of the hour (minute 00).
**Expected:** `[PredictionJob] Cron triggered, starting scheduled job` followed by full job execution log sequence.
**Why human:** Requires waiting for clock and a running server.

---

### Gaps Summary

No gaps found. All phase goal requirements are satisfied:

- Market price fetching service is fully implemented with primary (CryptoMKT), fallback (Binance P2P), and Redis cache layers.
- TimesFM mock adapter implements the specified threshold logic exactly (+-0.5% bands, 0.85/0.3 confidence values, horizon_hours=24).
- Prediction cache persists full CachedStatus under `market:status` with 7200s TTL.
- Cronjob orchestrates all services, runs on startup and every hour, with non-fatal error handling throughout.
- REST API exposes market status and simulate endpoints, both correctly wired to Redis cache.
- All services wired together in `index.ts`.
- TypeScript compilation is clean.
- All 6 feature commits present in git history.

The only outstanding item is a documentation inconsistency: REQUIREMENTS.md still marks MARKET-01/02/03 as "Pending" in both the checkbox list and the Traceability table. The code fully satisfies these requirements and this should be updated in a documentation commit.

---

_Verified: 2026-04-08_
_Verifier: Claude (gsd-verifier)_
