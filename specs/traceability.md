# traceability.md — Matriz requisito → tareas

> Verificación de Fase 5: todo requisito del descubrimiento y de las specs generales está cubierto por al menos una tarea. RF = requisito funcional, RNF = no funcional, INF = infraestructura/decisión.

## 1 · Matriz de cobertura

| Requisito | Fuente | Cubierto por |
|---|---|---|
| RF-1 Home público con pizarra de 4 gráficos | producto | T07 (agregaciones), T09 (endpoint), T18 (página) |
| RF-2 Barra superior con login/register (visitante) | producto | T15 (topbar), T17 (páginas destino) |
| RF-3 Barra superior muestra el nombre al loguearse | producto | T13 (selectUser), T15 |
| RF-4 Menú lateral con dashboards privados | producto | T15 (sidebar+rutas+guards), T19, T20 |
| RF-5 Auth JWT (register/login/refresh/logout revocado) | producto | T05, T06, T08, T13, T14 |
| RF-6 `GET /auth/me` (restaurar sesión) | ADR-016 | T08 (endpoint), T13 (loadSession), T14 (guard) |
| RF-7 Roles user/admin; menús extra admin | producto/bloque 2 | T08 (claims), T11 (policies+API), T15 (sidebar), T21 (vistas), T12 (seed admin) |
| RF-8 Recuperar contraseña (email Ethereal/log) | bloque 2 | T10 (backend), T17 (UI), T03 (no aplica) |
| RF-9 Gestión de usuarios (rol, estado, soft delete) | bloque 2 | T05 (repo), T11 (API), T21 (tabla UI) |
| RF-10 Dashboard Admin con métricas de usuarios | bloque 2 | T09/T07 (activity), T11 (stats), T21 |
| RF-11 Contraseñas 8+/Aa1 (registro y reset) | bloque 2 | T08, T10 (Zod), T17 (form), T12 (demo) |
| RF-12 Borrado lógico de usuarios | bloque 2 | T05 (`@DeleteDateColumn`), T11 (DELETE) |
| RF-13 Seed con admin@demo.com + user@demo.com | bloque 2 | T12 |
| RF-14 Datos de dashboards desde PostgreSQL con seed | bloque 4 | T07, T09, T12 |
| RF-15 Tablas de negocio (sales/activity/performance) | bloque 4 | T07, T12 |
| RF-16 Migraciones + seed idempotente | bloque 4 | T05, T06, T07, T10, T12 |
| RNF-1 UI castellana | bloque 1 | T15, T16, T17–T21 (todos los textos), T23 |
| RNF-2 Responsive completo | bloque 3 | T15 (hamburguesa), T18–T21 (grids), T16 |
| RNF-3 WCAG AA + paleta pastel como fondo | bloque 3 | T03 (`@theme` ink/moon), T15–T21 (a11y por componente), T22 (verificación) |
| RNF-4 Tema claro + oscuro persistido | bloque 3 | T03 (`@custom-variant`), T15 (feature theme + toggle), T16 (charts dark) |
| RNF-5 Navegadores evergreen | bloque 3 | T03 (build Angular 22) |
| RNF-6 Comentarios castellano / código inglés | global | DoD de todas las tareas |
| RNF-7 Reutilización de componentes | global | T16 (biblioteca), T18–T21 (composición) |
| RNF-8 Accesibilidad (skip-link, aria, teclado) | global | T15, T16, T17, T22 (auditoría) |
| INF-1 Monorepo + git + docker-compose | harness | T01 |
| INF-2 NestJS en /backend con capas SOLID | harness | T02, T05–T11 |
| INF-3 PostgreSQL local (docker) + TypeORM | harness | T01, T05 |
| INF-4 Angular + Tailwind 4 | harness | T03 |
| INF-5 Chart.js + ng2-charts | bloque 1 | T16, T18–T21 |
| INF-6 Font Awesome free | producto | T03, T15, T16, T21 |
| INF-7 NgRx (estado global) | bloque 5 | T13, T14, T15, T18–T21 |
| INF-8 Proxy Angular → Nest + prefijo /api | bloque 6 | T02 (prefix), T03 (proxy) |
| INF-9 Throttler en auth | bloque 7 | T08 |
| INF-10 Vitest backend / Karma frontend | bloque 9 | DoD de todas; e2e en T05–T11 |
| INF-11 git init + GitHub Actions CI | bloque 10 | T01, T04, T22 (verde final) |
| INF-12 Mail Ethereal con fallback log | bloque 6 | T10, T02 (env) |
| INF-13 README/docs finales | global | T01 (stub), T23 (completo) |
| INF-14 Integración + auditoría final | cierre | T22 |

Sin requisitos huérfanos ni tareas sin requisito (T01–T23 todas trazan a INF/RF/RNF anteriores).

## 2 · Verificación de coherencia de nombres

| Concepto | Nombre canónico | Aparece idéntico en |
|---|---|---|
| Tablas BD | `users`, `refresh_tokens`, `password_reset_tokens`, `sales`, `user_activity`, `performance_metrics` | 03-data-model, T05, T06, T07, T10, T12 |
| Endpoints auth | `/api/auth/{register,login,token/refresh,token/revoke,me,forgot-password,reset-password}` | 04-contracts, T08, T10, T13, T17 |
| Endpoints stats | `/api/public/overview`, `/api/{sales,activity,performance}/summary` | 04-contracts, T09, T18–T20 |
| Endpoints admin | `/api/admin/{stats,users}`, `PATCH /api/admin/users/:id/{role,status}`, `DELETE /api/admin/users/:id` | 04-contracts, T11, T21 |
| DTOs | `UserDto`, `AuthResponse`, `RefreshResponse`, `PublicOverviewDto`, `SalesSummaryDto`, `ActivitySummaryDto`, `PerformanceSummaryDto`, `AdminStatsDto` | 04-contracts, T13, T18–T21 |
| Rutas frontend | `/home`, `/login`, `/register`, `/forgot-password`, `/reset-password`, `/dashboard/{ventas,usuarios,rendimiento}`, `/dashboard/admin`, `/dashboard/admin/usuarios` | T15, T17–T21 |
| Componentes layout/shared | `ShellComponent`, `TopbarComponent`, `SidebarComponent`, `KpiCardComponent`, `AlertComponent`, `FormFieldComponent`, `SpinnerComponent`, `{Line,Bar,Doughnut,Radar}ChartComponent` | T15, T16, T18–T21 |
| Features NgRx | `auth`, `theme`, `overview`, `sales`, `activity`, `performance`, `admin` (stats), `admin-users` | T13, T15, T18–T21, 02-architecture §3 |
| Constantes storage | `login_app_tokens`, `login_app_theme` | T13, T15 |
| Tokens DI backend | `USERS_REPOSITORY`, `SALES_REPOSITORY`, … (patrón) | T05, T07 |

## 3 · Dependencias circulares

Verificado el grafo de `tasks/INDEX.md` (oleadas 1–8): **no hay ciclos**. Cadena crítica: T01→T02→T05→T06→T08→(T09–T12)→(T18–T21)→T22→T23. El frontend solo depende de T03 + contratos (mocks) hasta su integración en T22.

## 4 · Inconsistencias y riesgos detectados (con resolución)

| # | Hallazgo | Resolución |
|---|---|---|
| I-1 | Responsabilidad de navegación post-login ambigua entre T13 (efectos no navegan) y T17 («efecto o suscripción») | **Decisión fijada**: login/register navegan desde la página (suscripción a `loginSuccess/registerSuccess` con `takeUntilDestroyed`, T17); `logout` navega desde el efecto de T13 a `/home` (T15 ya lo asume). Anotado aquí como decisión de detalle. |
| I-2 | Nombres de migración M0003 (reset, creada en T10) y M0004 (stats, creada en T07) no siguen el orden de creación de tareas | Sin impacto: TypeORM aplica migraciones por **timestamp** de generación, no por nombre. Los nombres son solo referenciales; anotado en T07/T10 implícitamente. |
| I-3 | `@nestjs/authorization` (policy exacta) no verificada a fondo en Fase 2 | T11 exige verificar la doc oficial antes de implementar y registrar ajuste en `01-decisions.md` (ya avisado en riesgos de T11). |
| I-4 | Riesgo de versión ng2-charts ↔ Angular 22 | T16 ya exige verificación (riesgos) del registro global (`provideCharts` o equivalente) al implementar. |
| I-5 | Invariante «único admin» no cubierto (riesgo heredado de T11) | Registrado como tarea futura opcional en riesgos de T22 si se materializa en la verificación final. |
| I-6 | Supuesto A4 (Docker disponible) sin confirmar físicamente | T01 lo detecta en el primer paso y define el fallback (PostgreSQL como servicio de Windows + actualización de `00-assumptions.md`). |

## 5 · Estado final

- 23 tareas, 0 huérfanas, 0 ciclos, 6 riesgos/inconsistencias documentados con resolución.
- Cambios de contrato registrados: ADR-016 (`GET /auth/me`).
- Proximo paso recomendado: ejecutar **oleada 1 (T01)** y avanzar por oleadas.
