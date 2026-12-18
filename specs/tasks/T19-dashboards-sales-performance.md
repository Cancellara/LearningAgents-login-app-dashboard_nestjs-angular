# T19 · Dashboards privados: Ventas + Rendimiento

## Objetivo
Dos de los tres dashboards privados del sidebar: `/dashboard/ventas` (KPIs + línea por día + barras por región + doughnut top productos) y `/dashboard/rendimiento` (KPIs + radar/barras por página + línea de uptime), con sus features NgRx.

## Contexto
- `specs/04-api-contracts.md` §3 (shapes de `sales/summary` y `performance/summary`); ADR-009; rutas hijas ya definidas en T15; `specs/05-cross-cutting.md` §6.
- **Depende de**: T09 (endpoint real; blanda — mocks del contrato), T15 (shell/rutas), T16 (charts/KpiCard). Paralela con T20.

## Alcance
- **Incluye**: `core/models/stats.models.ts` ampliado (`SalesSummaryDto`, `PerformanceSummaryDto`), `StatsApiService.getSalesSummary()/getPerformanceSummary()`, `store/sales/` y `store/performance/` (features NgRx), `features/dashboards/sales-dashboard/` y `performance-dashboard/`, sustitución de placeholders de ruta, tests.
- **No incluye**: dashboard Usuarios (T20), admin (T21).

## Requisitos
1. `/dashboard/ventas`: al entrar → dispatch `loadSalesSummary`; muestra 3 `KpiCard` (`totalRevenue` €, `totalUnits`, `avgTicket` €) + `LineChart` (`byDay`) + `BarChart` (`byRegion`) + `DoughnutChart` (`byProductTop`, top 5 por total); títulos castellanos con `PageTitle` («Panel de ventas», descripción).
2. `/dashboard/rendimiento`: dispatch `loadPerformanceSummary`; 3 KPIs (`avgLoadMs` ms, `avgErrorRate` %, `avgUptime` %) + `RadarChart` con `byPage` (ejes: páginas; series: carga y errores — comentario explicando la elección) + `LineChart` (`uptimeDaily`).
3. Features NgRx idénticas en patrón a `overview` de T18 (`loadX/Success/Failure`, selectors loading/error/data, efecto con api service).
4. Estados: loading (skeletons), error (`Alert` + reintento), vacío («Sin datos» de los wrappers).
5. Los dashboards **no conocen** HTTP: solo dispatch + selectors (capas limpias).
6. Accesibilidad: cada chart con `ariaLabel`; KPIs con `<dl>` semántica (término/definición) o equivalente.
7. Comentarios castellano; formatos numéricos con `DecimalPipe` (es-ES: `formatNumber`/`currency`) para € y %.

## Diseño
- **Ficheros**: `store/sales/*`, `store/performance/*` (+ registro en `store/index.ts`); `stats-api.service.ts` extendido; `features/dashboards/sales-dashboard/sales-dashboard.ts/.html` (+spec); `performance-dashboard/…`; `app.routes.ts` actualiza los children `ventas` y `rendimiento`.
- **Errores y límites**: carga solo al entrar (no polling); si el usuario cambia de dashboard y vuelve, se re-dispara (efecto de `loadX` idempotente).

## Criterios de aceptación
- Dado sesión activa, cuando se navega a `/dashboard/ventas`, entonces 3 KPIs con valores del endpoint y 3 charts renderizados con `aria-label`.
- Dado sesión activa, cuando `/dashboard/rendimiento`, entonces KPIs + radar por página + línea uptime.
- Dado endpoint caído (mock), cuando falla, entonces `Alert` con reintento.
- Dado tokens expirados durante la estancia, cuando un summary da 401, entonces el interceptor de T14 refresca y el summary se recibe (test con la cadena completa mockeada).

## Plan de pruebas
- **Unit**: efectos de ambas features (success/failure); páginas: dispatch al init, KPIs renderizados con fixture, charts con inputs correctos, reintento en fallo.

## Riesgos y preguntas abiertas
- Radar con dos series de magnitudes distintas (ms vs %): si la escala molesta, alternativa documentada: dos `BarChart` (decisión libre anotada en comentario).

## Definición de hecho
- [ ] 2 dashboards operativos con KPIs + 5 charts.
- [ ] 2 features NgRx con patrón idéntico a overview.
- [ ] Unit tests en verde; build/CI verdes.
