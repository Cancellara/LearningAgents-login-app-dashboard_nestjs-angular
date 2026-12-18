# T09 · Endpoints de stats: public/overview + 3 summaries

## Objetivo
Exponer por HTTP los datos de los dashboards: el endpoint público del home (`GET /api/public/overview`) y los tres summaries privados (ventas, actividad, rendimiento), reutilizando los servicios de T07.

## Contexto
- `specs/04-api-contracts.md` §2 (overview) y §3 (summaries con shapes JSON exactos); `specs/02-architecture.md` §2 (StatsModule); ADR-006 (prefijo), ADR-003 (`@Public`).
- **Depende de**: T07 (services) y T08 (auth funcionando para probar la parte protegida). Paralela con T10/T11.

## Alcance
- **Incluye**: `stats/public/public.controller.ts` (`GET /api/public/overview`), `stats/sales/sales.controller.ts`, `stats/activity/activity.controller.ts`, `stats/performance/performance.controller.ts` (summaries), `@SkipThrottle({ auth: true })` en los cuatro, tests e2e.
- **No incluye**: seed (T12), frontend (T18–T20).

## Requisitos
1. `GET /api/public/overview` — **200** con el shape exacto de `04-api-contracts.md` §2 (`salesLast30Days`, `salesByProduct`, `activeUsersLast30Days`, `uptimeLast30Days`, cada uno `{ labels, values }`); **sin token** (público).
2. `GET /api/sales/summary` — **200** shape §3 (`kpis: { totalRevenue, totalUnits, avgTicket }`, `byDay`, `byRegion`, `byProductTop`); requiere access token.
3. `GET /api/activity/summary` — **200** shape §3 (`kpis: { currentActiveUsers, newUsers30d, sessions30d }`, `daily` con las 3 series).
4. `GET /api/performance/summary` — **200** shape §3 (`kpis: { avgLoadMs, avgErrorRate, avgUptime }`, `byPage`, `uptimeDaily`).
5. Los tres summaries responden **401** sin token, y **401** con token de usuario desactivado.
6. Todos usan rango 30 días server-side; nadie puede pedir rangos arbitrarios por query (fuera de contrato).
7. Los controllers no contienen lógica: solo llaman al servicio del submódulo y devuelven su DTO (capas limpias).

## Diseño
- **Ficheros**: `backend/src/stats/public/public.controller.ts` (`@Public() @Controller('public')` — inyecta los tres services de los submódulos para componer `overview` en un solo response); controllers en cada submódulo con su service; se añaden a los `*.module.ts` existentes.
- **Errores y límites**: BD vacía → 200 con arrays vacíos (comportamiento de T07); 401 en summaries manejado por la infraestructura de auth.

## Criterios de aceptación
- Dado ningún token, cuando `GET /api/public/overview`, entonces **200** con las 4 series.
- Dado ningún token, cuando `GET /api/sales/summary`, entonces **401**.
- Dado token válido, cuando los tres summaries, entonces **200** con shapes idénticos al contrato (test compara claves).
- Dado usuario desactivado tras emitir su token, cuando pide un summary, entonces **401**.

## Plan de pruebas
- **e2e** (`test/stats-endpoints.e2e-spec.ts`, BD + fixture mínima): los 4 criterios; verificación de keys y de coherencia numérica (fixture de 3 días → `byDay` con 3 labels).
- **Unit**: `public.controller.spec.ts` — compone las 4 series llamando a los tres services (mockeados).

## Riesgos y preguntas abiertas
- Ninguna significativa (los servicios ya están probados en T07).

## Definición de hecho
- [ ] 4 endpoints operativos con contrato exacto.
- [ ] e2e + unit en verde; lint/build/CI verdes.
