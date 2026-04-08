# Asesor de Dólar Cripto

## What This Is

Demo funcional B2C que convierte la cotización ARS/USDT en una recomendación de acción para el usuario final. Un cronjob consulta (o simula) TimesFM cada hora para predecir la tendencia del día; el resultado se expone como un "estado del clima financiero" (UP / DOWN) que el frontend de React muestra con copy y visuales adaptados al contexto. El objetivo no es procesar transacciones sino generar retención diaria y confianza en la plataforma Midatopay.

## Core Value

El usuario abre la app y en segundos sabe si conviene comprar dólar cripto ahora o esperar — sin fricción, sin jerga técnica.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] Cronjob cada 1 hora que obtiene precio ARS/USDT desde API pública (CryptoMKT / Binance P2P) y llama al adaptador de TimesFM para generar predicción de tendencia (ventana 12-24 h)
- [ ] Respuesta de TimesFM mockeada con estructura real (trend: "up" | "down", confidence: number, timestamp)
- [ ] Redis cachea el resultado de la predicción entre ejecuciones del cronjob
- [ ] Endpoint GET /api/market-status devuelve el estado actual (trend + precio + timestamp + copy sugerido)
- [ ] Endpoint GET /api/simulate?trend=up|down permite forzar el estado para testing/QA
- [ ] Frontend React + Vite muestra indicador visual (flecha / termómetro) + copy adaptado al trend
- [ ] Toggle en el frontend para alternar entre estados UP y DOWN en modo demo
- [ ] Proyecto levanta con un único `docker-compose up` (backend Node.js/TS + Redis)

### Out of Scope

- Autenticación de usuarios — es un demo de consulta pública, no una app transaccional
- Integración real con TimesFM en producción — mockeado para el ejemplo; la integración real requiere infraestructura de ML separada
- Procesamiento de órdenes o pagos — esto es solo capa de visualización/asesoramiento
- Notificaciones push o alertas — fuera del alcance del demo
- Histórico de predicciones / analytics — no requerido para demostrar el flujo

## Context

- **Dominio**: Fintech argentina, par ARS/USDT, mercado P2P (Binance, CryptoMKT)
- **TimesFM**: Modelo de series temporales de Google. En este demo se mockea la respuesta; en producción requeriría un servicio ML separado (Vertex AI o instancia propia)
- **Audiencia del demo**: Desarrolladores de Midatopay y stakeholders que evalúan el concepto B2C
- **Árbol de decisión UX**:
  - UP → "El dólar cripto está en alza. Históricamente, este es un buen momento para refugiar tus pesos." (FOMO)
  - DOWN → "El mercado está corrigiendo a la baja. Quizás te convenga esperar unas horas para conseguir un mejor precio." (confianza)

## Constraints

- **Tech Stack**: Node.js + TypeScript + Redis en backend; React + Vite en frontend — sin negociación, es el stack del ejemplo
- **TimesFM**: Mock por ahora — la integración real queda fuera de scope de este demo
- **Precio de mercado**: API pública gratuita (sin autenticación ni costos de API)
- **Simplicidad**: El demo debe correr con `docker-compose up` sin configuración compleja

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Mockear TimesFM | Integración real requiere infra ML separada; el demo demuestra el flujo completo sin esa dependencia | — Pending |
| Redis como cache de predicciones | Evita llamar al modelo en cada request; el cronjob es la única fuente de escritura | — Pending |
| Endpoint /api/simulate para override | Permite QA y demos en vivo sin depender del estado real del mercado | — Pending |
| React + Vite (no Next.js) | Máxima simplicidad para un demo; no se necesita SSR | — Pending |

## Evolution

Este documento evoluciona en cada transición de fase y milestone.

**Después de cada fase:**
1. ¿Requisitos invalidados? → Mover a Out of Scope con razón
2. ¿Requisitos validados? → Mover a Validated con referencia de fase
3. ¿Nuevos requisitos? → Agregar a Active
4. ¿Decisiones nuevas? → Agregar a Key Decisions
5. ¿"What This Is" sigue siendo preciso? → Actualizar si hay drift

---
*Last updated: 2026-04-08 after initialization*
