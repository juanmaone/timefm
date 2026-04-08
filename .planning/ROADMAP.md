# Roadmap: Asesor de Dólar Cripto

**Created:** 2026-04-08
**Milestone:** v1 — Demo funcional B2C

## Overview

3 fases para llegar de repositorio vacío a demo corriendo con `docker-compose up`.

```
Phase 1 → Foundation         (estructura, Docker, TypeScript, Redis)
Phase 2 → Backend Core       (precio, predicción mock, cronjob, API REST)
Phase 3 → Frontend           (React UI, indicadores, toggle demo)
```

---

## Phase 1: Foundation

**Goal:** Monorepo estructurado con backend TypeScript + Redis levantando via Docker Compose.

**Success criteria:**
- `docker-compose up` levanta backend y Redis sin errores
- `GET /health` responde `{ status: "ok", redis: "ok" }`
- El backend compila sin errores de TypeScript

**Requirements covered:** INFRA-01, INFRA-02, INFRA-03, INFRA-04

### Plans

#### Plan 1.1 — Estructura del monorepo y configuración TypeScript

- Crear estructura: `/backend/src/`, `/frontend/`, `/docker-compose.yml`
- Inicializar `backend/package.json` con dependencias: `typescript`, `ts-node`, `express`, `ioredis`, `node-cron`, `axios`
- Configurar `backend/tsconfig.json` (strict mode, ESM output)
- Crear `backend/src/index.ts` con servidor Express básico
- Crear `backend/src/redis.ts` — cliente Redis singleton con `ioredis`

#### Plan 1.2 — Docker Compose y endpoint de health

- Crear `docker-compose.yml` con servicios: `backend` (build desde `/backend`) y `redis` (imagen oficial)
- Crear `backend/Dockerfile` (multi-stage: build TS → run JS)
- Implementar `GET /health` en `backend/src/routes/health.ts` que verifica conexión Redis
- Agregar `.env.example` con variables: `PORT`, `REDIS_URL`

---

## Phase 2: Backend Core

**Goal:** Cronjob funcionando cada hora que obtiene precio ARS/USDT, genera predicción mockeada y la expone via API REST.

**Success criteria:**
- `GET /api/market-status` retorna JSON con trend, price, copy y timestamp
- `GET /api/simulate?trend=up` cambia el estado y retorna el resultado
- El cronjob ejecuta al iniciar el servidor y luego cada hora
- El estado persiste en Redis entre reinicios del cronjob

**Requirements covered:** MARKET-01, MARKET-02, MARKET-03, PRED-01, PRED-02, PRED-03, PRED-04, API-01, API-02, API-03, API-04

### Plans

#### Plan 2.1 — Servicio de precio de mercado

- Crear `backend/src/services/marketPrice.ts`
- Integrar con API pública de CryptoMKT (`GET https://api.exchange.cryptomkt.com/api/3/public/ticker/USDTARS`) o Binance P2P como fallback
- Cachear precio en Redis con clave `market:price` y TTL de 3600 segundos
- Si la API falla, retornar precio cacheado; si no hay cache, lanzar error descriptivo

#### Plan 2.2 — Adaptador TimesFM mock y lógica de predicción

- Crear `backend/src/services/timefmAdapter.ts`
- Recibe array de precios recientes; calcula variación porcentual
- Retorna `{ trend: "up" | "down", confidence: number (0-1), horizon_hours: 24 }`
- Lógica mock: variación > 0.5% → up con alta confianza; variación < -0.5% → down; else → trend aleatorio con baja confianza
- Crear `backend/src/services/predictionCache.ts` — guarda/lee `market:status` en Redis con TTL de 7200 segundos

#### Plan 2.3 — Cronjob y endpoints API

- Crear `backend/src/jobs/predictionJob.ts` con `node-cron` (schedule `0 * * * *`)
- El job: obtiene precio → llama adapter → guarda en Redis → loguea resultado
- Ejecutar el job una vez al iniciar el servidor (warm start)
- Crear `backend/src/routes/marketStatus.ts`:
  - `GET /api/market-status` — lee `market:status` de Redis, genera copy según trend, retorna JSON
  - `GET /api/simulate` — valida query param `trend`, escribe override en Redis, retorna estado resultante
- Registrar rutas en `backend/src/index.ts`
- Copy strings:
  - UP: "El dólar cripto está en alza. Históricamente, este es un buen momento para refugiar tus pesos."
  - DOWN: "El mercado está corrigiendo a la baja. Quizás te convenga esperar unas horas para conseguir un mejor precio."

---

## Phase 3: Frontend

**Goal:** App React que muestra el estado del mercado con visual adaptado al trend y toggle para modo demo.

**Success criteria:**
- La app muestra flecha verde/roja + copy según el trend actual
- El toggle "Modo Demo" alterna entre UP y DOWN llamando a `/api/simulate`
- La UI refresca el estado cada 60 segundos automáticamente
- Se puede correr con `npm run dev` en `/frontend`

**Requirements covered:** UI-01, UI-02, UI-03, UI-04, UI-05

**Plans:** 1/2 plans executed

Plans:
- [x] 03-01-PLAN.md — Vite scaffold, API service, useMarketStatus polling hook
- [ ] 03-02-PLAN.md — TrendIndicator, MarketCard, DemoToggle components and App assembly

### Plans

#### Plan 3.1 — Setup React + Vite y componente raíz

- Inicializar proyecto con `npm create vite@latest frontend -- --template react-ts`
- Agregar servicio `frontend/src/services/api.ts` — wrapper de fetch para `/api/market-status` y `/api/simulate`
- Crear hook `useMarketStatus()` con polling cada 60 segundos (useEffect + setInterval)
- Configurar proxy en `vite.config.ts` para redirigir `/api/*` al backend en desarrollo

#### Plan 3.2 — UI del asesor: indicador visual y copy

- Crear `frontend/src/components/TrendIndicator.tsx` — flecha animada (↑ verde / ↓ roja) según `trend`
- Crear `frontend/src/components/MarketCard.tsx` — tarjeta principal con:
  - Indicador de trend (TrendIndicator)
  - Copy del asesor
  - Precio actual ARS/USDT
  - Timestamp "Actualizado hace X minutos"
- Crear `frontend/src/components/DemoToggle.tsx` — switch "Modo Demo" que llama a `/api/simulate`
- Estilos con CSS modules o Tailwind (lo que esté disponible via Vite); diseño mobile-first
- Ensamblar en `frontend/src/App.tsx`

---

## Plan Progress

### Phase 1: Foundation

| Plan | Goal | Status | Completion |
|------|------|--------|------------|
| 1.1 | Estructura del monorepo y configuración TypeScript | ✓ Complete | 2026-04-08 |
| 1.2 | Docker Compose y endpoint de health | Pending | — |

### Phase 2: Backend Core

| Plan | Goal | Status | Completion |
|------|------|--------|------------|
| 2.1 | Servicio de precio de mercado | ✓ Complete | 2026-04-08 |
| 2.2 | Adaptador TimesFM mock y lógica de predicción | ✓ Complete | 2026-04-08 |
| 2.3 | Cronjob y endpoints API | ✓ Complete | 2026-04-08 |

### Phase 3: Frontend

| Plan | Goal | Status | Completion |
|------|------|--------|------------|
| 3.1 | Vite scaffold, API service, useMarketStatus hook | Pending | — |
| 3.2 | TrendIndicator, MarketCard, DemoToggle, App assembly | Pending | — |

## Dependencies

```
Phase 1 → Phase 2 (backend necesita estructura e infraestructura)
Phase 2 → Phase 3 (frontend necesita API funcionando)
```

---
*Roadmap created: 2026-04-08*
*Last updated: 2026-04-08 after Phase 3 planning*
