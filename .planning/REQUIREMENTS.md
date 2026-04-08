# Requirements: Asesor de Dólar Cripto

**Defined:** 2026-04-08
**Core Value:** El usuario abre la app y en segundos sabe si conviene comprar dólar cripto ahora o esperar — sin fricción, sin jerga técnica.

## v1 Requirements

### Infrastructure

- [x] **INFRA-01**: El proyecto tiene estructura monorepo con `/backend` (Node.js/TS) y `/frontend` (React/Vite) ✓ Plan 1.1
- [ ] **INFRA-02**: Un `docker-compose.yml` en la raíz levanta backend + Redis con `docker-compose up`
- [x] **INFRA-03**: El backend compila y ejecuta TypeScript sin errores ✓ Plan 1.1
- [x] **INFRA-04**: Redis está accesible desde el backend como servicio de cache ✓ Plan 1.1

### Market Data

- [ ] **MARKET-01**: El backend tiene un servicio que consulta el precio ARS/USDT desde una API pública (CryptoMKT o Binance P2P)
- [ ] **MARKET-02**: El precio obtenido se almacena en Redis con TTL de 1 hora
- [ ] **MARKET-03**: Si la API pública falla, el servicio retorna el último precio cacheado en Redis

### Prediction

- [x] **PRED-01**: El backend tiene un adaptador de TimesFM que recibe una serie de precios y retorna `{ trend: "up" | "down", confidence: number, horizon_hours: number }`
- [x] **PRED-02**: El adaptador de TimesFM está mockeado: genera una respuesta realista basada en la variación del último precio (no llama a ningún endpoint externo)
- [x] **PRED-03**: Un cronjob se ejecuta cada 1 hora, obtiene precio de mercado, llama al adaptador TimesFM, y guarda el resultado en Redis
- [x] **PRED-04**: El resultado de la predicción persiste en Redis con clave `market:status` y TTL de 2 horas

### API

- [x] **API-01**: `GET /api/market-status` retorna `{ trend, confidence, price_ars_usdt, copy, updated_at }` con el estado actual
- [x] **API-02**: `GET /api/market-status` retorna el copy adaptado al trend: mensaje de alza o mensaje de corrección
- [x] **API-03**: `GET /api/simulate?trend=up|down` fuerza el estado en Redis y retorna el objeto de estado resultante (para QA y demos)
- [x] **API-04**: `GET /health` retorna `{ status: "ok", redis: "ok" | "error" }` para verificar el estado del sistema

### Frontend

- [ ] **UI-01**: La app React muestra el indicador de tendencia: flecha arriba verde (UP) o flecha abajo roja (DOWN)
- [ ] **UI-02**: La app muestra el copy correspondiente al trend debajo del indicador
- [ ] **UI-03**: La app muestra el precio actual ARS/USDT y el timestamp de la última actualización
- [ ] **UI-04**: La app tiene un toggle "Modo Demo" que alterna el estado entre UP y DOWN usando el endpoint `/api/simulate`
- [x] **UI-05**: La UI hace polling al endpoint `/api/market-status` cada 60 segundos para refrescar el estado

## v2 Requirements

### Production TimesFM

- **TIMEFM-01**: Integración real con TimesFM vía Vertex AI o instancia propia
- **TIMEFM-02**: Series históricas reales de ARS/USDT como input al modelo (no solo el último precio)
- **TIMEFM-03**: Ventanas de predicción configurables (12h, 24h, 48h)

### UX Avanzada

- **UX-01**: Indicador tipo termómetro animado además de la flecha
- **UX-02**: Gráfico mini de tendencia de las últimas 24 horas
- **UX-03**: Historial de predicciones con aciertos/errores

### Alertas

- **ALERT-01**: Notificación push cuando el trend cambia de DOWN a UP
- **ALERT-02**: Configuración de umbral de precio para alertas personalizadas

## Out of Scope

| Feature | Reason |
|---------|--------|
| Autenticación de usuarios | Demo público; autenticación agrega complejidad innecesaria |
| Procesamiento de órdenes o pagos | Capa de visualización solamente |
| Base de datos persistente (PostgreSQL, etc.) | Redis es suficiente para el demo; persistencia histórica es v2 |
| Tests automatizados | Prioridad es demostrar el flujo completo, no cobertura de tests |
| CI/CD pipeline | Fuera del alcance del demo |
| Internacionalización | Demo en español solamente |

## Traceability

| Requirement | Phase | Status | Plan |
|-------------|-------|--------|------|
| INFRA-01 | Phase 1 | Complete | 1.1 |
| INFRA-02 | Phase 1 | Pending | 1.2 |
| INFRA-03 | Phase 1 | Complete | 1.1 |
| INFRA-04 | Phase 1 | Complete | 1.1 |
| MARKET-01 | Phase 2 | Pending |
| MARKET-02 | Phase 2 | Pending |
| MARKET-03 | Phase 2 | Pending |
| PRED-01 | Phase 2 | Complete |
| PRED-02 | Phase 2 | Complete |
| PRED-03 | Phase 2 | Complete |
| PRED-04 | Phase 2 | Complete |
| API-01 | Phase 2 | Complete |
| API-02 | Phase 2 | Complete |
| API-03 | Phase 2 | Complete |
| API-04 | Phase 2 | Complete |
| UI-01 | Phase 3 | Pending |
| UI-02 | Phase 3 | Pending |
| UI-03 | Phase 3 | Pending |
| UI-04 | Phase 3 | Pending |
| UI-05 | Phase 3 | Complete |

**Coverage:**
- v1 requirements: 20 total
- Mapped to phases: 20
- Unmapped: 0 ✓

---
*Requirements defined: 2026-04-08*
*Last updated: 2026-04-08 after initial definition*
