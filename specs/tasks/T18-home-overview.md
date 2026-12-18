# T18 · Home público: 4 gráficos + feature overview

## Objetivo
Página pública `/home` con la pizarra de 4 gráficos (línea de ventas 30 días, doughnut ventas por producto, barra de usuarios activos, línea de uptime), alimentada por `GET /api/public/overview` vía feature NgRx `overview`.

## Contexto
- Requisitos de producto (pizarra con 4 gráficos en el home); `specs/04-api-contracts.md` §2 (shape exacto); ADR-009 (wrappers); `specs/02-architecture.md` §3 (features).
- **Depende de**: T16 (charts) y blanda de T09 (endpoint real; desarrollable con mocks del contrato). Ruta ya definida en T15.

## Alcance
- **Incluye**: `store/overview/` (feature NgRx completa), `core/api/stats-api.service.ts` (método `getPublicOverview()`), `features/home/` (página con grid 2×2), sustitución del placeholder `/home`, tests.
- **No incluye**: topbar/sidebar (T15 ya existentes y presentes en la ruta pública), dashboards privados (T19/T20).

## Diseño adicional del requisito visual
- Grid responsive: 1 columna en móvil, 2 columnas desde `lg:`; cada gráfico dentro de una tarjeta `bg-white/70 dark:bg-night-soft` con sombra suave, título de sección castellano y esquinas redondeadas; encabezado del home con título grande + subtítulo.

## Requisitos
1. Al entrar a `/home` (visitante o autenticado) se despacha `loadOverview` y se muestran los 4 gráficos con datos del endpoint.
2. **Asignación exacta**: `salesLast30Days` → `LineChart`; `salesByProduct` → `DoughnutChart`; `activeUsersLast30Days` → `BarChart`; `uptimeLast30Days` → `LineChart`.
3. Cada gráfico con `ariaLabel` descriptivo en castellano (p. ej. «Ventas de los últimos 30 días en euros»).
4. Estado de carga: 4 skeletons/spinner; error de red → `Alert` con reintento (botón que re-dispacha).
5. Sin datos (arrays vacíos): cada chart muestra su mensaje «Sin datos» del wrapper (no rompe).
6. Feature NgRx `overview`: `loadOverview`, `loadOverviewSuccess(payload: PublicOverviewDto)`, `loadOverviewFailure`; selectors `selectOverview`, `selectOverviewLoading`, `selectOverviewError`; efecto con `StatsApiService`.
7. `StatsApiService` se crea aquí con `getPublicOverview(): Observable<PublicOverviewDto>` tipado (luego lo extienden T19/T20 con summaries).
8. Comentarios en castellano en página y feature.

## Diseño
- **Ficheros**: `frontend/src/app/store/overview/{overview.actions.ts, overview.state.ts, overview.reducer.ts, overview.effects.ts, overview.selectors.ts}`; registro en `store/index.ts`; `core/api/stats-api.service.ts`; `core/models/stats.models.ts` (`PublicOverviewDto` y `SeriesDto { labels: string[]; values: number[] }`); `features/home/home.ts/.html`; `app.routes.ts` actualiza `/home` con `loadComponent`.
- **Errores y límites**: efecto con `catchError` → `loadOverviewFailure` («No se pudo cargar el panel público»); re-dispatch permitido.

## Criterios de aceptación
- Dado `/home` con endpoint operativo (T09), cuando carga, entonces 4 canvas con `role="img"` y `aria-label`, con datos del endpoint.
- Dado endpoint caído (mock 0), cuando carga, entonces `Alert` con botón reintentar.
- Dado arrays vacíos, cuando carga, entonces 4 mensajes «Sin datos» y sin excepciones.
- Dado móvil (viewport <lg), cuando se visualiza, entonces los gráficos apilados en 1 columna.

## Plan de pruebas
- **Unit**: `overview.effects.spec.ts` (HttpTestingController: success/failure); `home.spec.ts` (dispatch al init; renderiza 4 charts con datos fixture; alert con reintento en fallo).

## Riesgos y preguntas abiertas
- Rendimiento del canvas en móvil: tamaños responsivos por CSS; Chart.js `maintainAspectRatio` configurado en wrappers.

## Definición de hecho
- [ ] Home con 4 gráficos operativos + estados de carga/error.
- [ ] Feature overview + api service tipados.
- [ ] Unit tests en verde; build/CI verdes.
