# T20 · Dashboard privado: Usuarios/Actividad

## Objetivo
Tercer dashboard temático `/dashboard/usuarios`: KPIs de comunidad + gráfico de línea múltiple con las series diarias (usuarios activos, nuevos, sesiones) alimentado por `GET /api/activity/summary`.

## Contexto
- `specs/04-api-contracts.md` §3 (`activity/summary` shape); ADR-009; rutas de T15; patrón de features de T18/T19.
- **Depende de**: T09 (blanda, mocks del contrato), T15, T16. Paralela con T19.

## Alcance
- **Incluye**: `ActivitySummaryDto` en models, `StatsApiService.getActivitySummary()`, `store/activity/` (feature NgRx), `features/dashboards/activity-dashboard/`, sustitución del placeholder de ruta `usuarios`, tests.
- **No incluye**: admin (T21).

## Requisitos
1. Al entrar a `/dashboard/usuarios` → dispatch `loadActivitySummary`.
2. KPIs: `currentActiveUsers` («Usuarios activos»), `newUsers30d` («Nuevos (30 días)»), `sessions30d` («Sesiones (30 días)»).
3. Gráfico principal: `LineChart` con **tres datasets** (`activeUsers`, `newUsers`, `sessions`) sobre `daily.labels` — el wrapper de T16 soporta múltiples datasets; leyenda activable/ocultable (opciones por defecto con `legend.display: true`).
4. Estados loading/error/vacío idénticos al patrón de T18/T19 (skeleton, `Alert` + reintento, «Sin datos»).
5. Accesibilidad: `ariaLabel` del chart describe las tres series; los valores exactos también quedan en los KPIs (texto accesible).
6. Comentarios castellano; formato de números es-ES.

## Diseño
- **Ficheros**: `store/activity/*` (+ registro en `store/index.ts`), `stats-api.service.ts` extendido, `features/dashboards/activity-dashboard/activity-dashboard.ts/.html` (+spec), `app.routes.ts` actualiza child `usuarios`.
- **Errores y límites**: idéntico a T19.

## Criterios de aceptación
- Dado sesión activa, cuando se navega a `/dashboard/usuarios`, entonces 3 KPIs + 1 line chart con 3 series.
- Dado fallo de red (mock), cuando falla, entonces `Alert` con reintento.
- Dado arrays vacíos, cuando carga, entonces «Sin datos».

## Plan de pruebas
- **Unit**: efecto (success/failure); página: dispatch al init, KPIs y datasets correctos con fixture, reintento.

## Riesgos y preguntas abiertas
- Tres series en una escala (sesiones ~100–800 vs newUsers ~0–30): si la diferencia de escala oculta series, opción documentada: eje Y secundario o separar `newUsers` en su propio `BarChart` (decisión libre con comentario).

## Definición de hecho
- [ ] Dashboard operativo con KPIs + línea triple.
- [ ] Feature NgRx con el patrón común.
- [ ] Unit tests en verde; build/CI verdes.
