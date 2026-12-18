# T07 · Tablas de negocio (sales, user_activity, performance_metrics) + repos de agregación

## Objetivo
Crear las tres tablas de datos que alimentan los dashboards y el home, con sus entidades, migración, repositorios abstractos con agregaciones (GROUP BY) y servicios que devuelven los DTOs de summary del contrato.

## Contexto
- `specs/03-data-model.md` §2 (tablas `sales`, `user_activity`, `performance_metrics`); `specs/04-api-contracts.md` §2–§3 (shapes de `overview` y summaries); ADR-002.
- **Depende de**: T05 (patrón módulo+repo). Los endpoints HTTP los crea T09; la seed T12.

## Alcance
- **Incluye**: migración `M0004_create_stats_tables`, entidades (`SaleEntity`, `UserActivityEntity`, `PerformanceMetricEntity`), repos abstractos + impl TypeORM con QueryBuilder, `SalesService`/`ActivityService`/`PerformanceService`, `StatsModule` con submódulos, tests unitarios.
- **No incluye**: controllers (T09), seed de datos (T12).

## Requisitos
1. Migración crea las tres tablas exactas de `specs/03-data-model.md` §2: `sales(sold_at date, region varchar(20), product varchar(50), amount numeric(10,2), units int)` con índices `sold_at`, `region`, `product`; `user_activity(occurred_at date UNIQUE, active_users int, new_users int, sessions int)`; `performance_metrics(measured_at date, page varchar(60), avg_load_ms int, error_rate numeric(5,2), uptime numeric(5,2))` con índices `measured_at`, `page`.
2. Contratos abstractos (con firma):
   ```
   SalesRepository:
     sumByDay(from, to): Promise<{ date: string; total: number }[]>
     sumByRegion(from, to): Promise<{ label: string; total: number }[]>
     sumByProduct(from, to): Promise<{ label: string; total: number }[]>
     totals(from, to): Promise<{ revenue: number; units: number; avgTicket: number }>
   ActivityRepository:
     daily(from, to): Promise<{ date: string; activeUsers: number; newUsers: number; sessions: number }[]>
     totals(from, to): Promise<{ activeUsers: number; newUsers: number; sessions: number }>
   PerformanceRepository:
     byPage(from, to): Promise<{ page: string; avgLoadMs: number; errorRate: number }[]>
     uptimeByDay(from, to): Promise<{ date: string; uptime: number }[]>
     averages(from, to): Promise<{ avgLoadMs: number; avgErrorRate: number; avgUptime: number }>
   ```
3. Los servicios devuelven los DTOs del contrato (`SalesSummaryDto`, `ActivitySummaryDto`, `PerformanceSummaryDto`, `PublicOverviewDto`) con rango de **30 días** por defecto; aceptan un rango explícito (`from`, `to` ISO date) para testabilidad.
4. Agregaciones con `QueryBuilder` + `GROUP BY` (día con `date_trunc('day', ...)` / `::date`), nunca cargando todas las filas en memoria.
5. `amount`, `error_rate`, `uptime` numéricos redondeados a 2 decimales en los DTOs.
6. Sin datos: respuestas con arrays vacíos y KPIs a 0 — nunca excepciones ni `null`.
7. Comentarios en castellano: explicar cada agregación (qué muestra el gráfico que la consume).

## Diseño
- **Ficheros** (bajo `backend/src/stats/`):
  - `stats/sales/sale.entity.ts`, `sales.repository.ts` (abstracto + token `SALES_REPOSITORY`), `typeorm-sales.repository.ts`, `sales.service.ts`, `sales.module.ts`.
  - `stats/activity/…` y `stats/performance/…` con el mismo patrón.
  - `stats/stats.module.ts` — importa los tres submódulos (los controllers públicos/privados se añaden en T09).
  - `backend/src/migrations/M0004_create_stats_tables.ts` — las tres tablas (una migración, un contexto coherente).
  - `backend/src/app.module.ts` — importa `StatsModule`.
- **Errores y límites**: rango invertido (`from > to`) → arrays vacíos (tolerante); `sumByRegion`/`sumByProduct` ordenados por total DESC.

## Criterios de aceptación
- Dado la migración aplicada, cuando se inspecciona la BD, entonces las tres tablas e índices existen.
- Dado un repo con filas de 3 días, cuando `SalesService.summary(últimos30)`, entonces `byDay` tiene 3 entradas ordenadas por fecha y `kpis` con revenue/units/ticket coherentes (verificable numéricamente en test).
- Dado BD vacía, cuando cualquier summary, entonces 200-shape con arrays vacíos y KPIs 0.
- Dado `sumByRegion`, entonces el resultado llega ordenado por total descendente.

## Plan de pruebas
- **Unitarios**: services con repos mockeados — composición de DTOs, redondeo, rango por defecto, orden. Impl TypeORM con mocks del QueryBuilder (verificar el GROUP BY usado).
- **Integración** (`test/stats.e2e-spec.ts` con BD): insertar filas fixture y validar cada agregación real (SQL), incluyendo `occurred_at` duplicado rechazado por UNIQUE.

## Riesgos y preguntas abiertas
- Rendimiento irrelevantes a este volumen; no se añade caché.

## Definición de hecho
- [ ] Migración M0004 aplicada.
- [ ] Tres módulos con repos abstractos + impl + services; DTOs idénticos al contrato.
- [ ] Unit + integración en verde; lint/build/CI verdes.
