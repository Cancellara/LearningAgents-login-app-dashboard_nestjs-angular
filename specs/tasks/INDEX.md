# tasks/INDEX.md — Índice de subtareas

> 23 tareas pequeñas y verificables. Cada una es implementable en una sesión de trabajo independiente. **Estado**: `pendiente` → `en curso` → `hecho`. La spec de cada tarea está en `T<ID>-<slug>.md`.

## Índice

| ID | Título | Depende de | Tipo | Tamaño | Estado |
|----|--------|------------|------|--------|--------|
| T01 | Base del monorepo: limpieza, git, docker-compose, .gitignore | — | infra | S | pendiente |
| T02 | Backend: bootstrap, ConfigModule+Zod, prefijo /api, Helmet | T01 | infra | S | pendiente |
| T03 | Frontend: base, Tailwind 4, Font Awesome, proxy, estilos tema | T01 | infra | M | pendiente |
| T04 | CI: GitHub Actions (backend + frontend) | T02, T03 | infra | S | pendiente |
| T05 | TypeORM + módulo users: entidad, migración M0001, repos | T02 | datos | M | pendiente |
| T06 | refresh_tokens + TypeOrmRefreshTokenStore, migración M0002 | T05 | datos | M | pendiente |
| T07 | Tablas de negocio (sales, activity, performance), migración M0004 | T05 | datos | M | pendiente |
| T08 | Auth sobre PostgreSQL: register/login/refresh/revoke + throttler | T06 | API | M | pendiente |
| T09 | Endpoints de stats: public/overview + 3 summaries | T07, T08 | API | M | pendiente |
| T10 | Recuperar contraseña: forgot/reset + @nestjs/mail (Ethereal/log) + M0003 | T08 | API | M | pendiente |
| T11 | Admin: stats, listado paginado, role/status, soft delete + authorization | T07, T08 | API | M | pendiente |
| T12 | Seed idempotente: usuarios demo + datos de negocio deterministas | T07, T08 | datos | S | pendiente |
| T13 | NgRx base + feature auth (store/effects/selectors) + AuthApiService | T03 | dominio | M | pendiente |
| T14 | Interceptor con refresh silencioso + guards (auth, admin) | T13 | dominio | S | pendiente |
| T15 | Layout: Shell + Topbar + Sidebar + rutas privadas lazy | T13, T14 | UI | M | pendiente |
| T16 | Shared: KpiCard, Alert, FormField, Spinner + wrappers de charts | T03 | UI | M | pendiente |
| T17 | Páginas auth: login, register, forgot-password, reset-password | T13, T16 | UI | M | pendiente |
| T18 | Home público: 4 gráficos + feature overview | T09, T16 | UI | M | pendiente |
| T19 | Dashboards privados: Ventas + Rendimiento | T09, T15, T16 | UI | M | pendiente |
| T20 | Dashboard privado: Usuarios/Actividad | T09, T15, T16 | UI | S | pendiente |
| T21 | Frontend admin: Dashboard Admin + gestión de usuarios | T11, T15, T16 | UI | M | pendiente |
| T22 | Integración transversal: flujo completo + accesibilidad final | T12, T17–T21 | test | M | pendiente |
| T23 | Documentación final: README raíz + guías de arranque | T22 | docs | S | pendiente |

## Paralelismo (oleadas de ejecución recomendadas)

```mermaid
flowchart LR
    T01[T01] --> T02[T02 backend base] & T03[T03 frontend base]
    T02 --> T04[T04 CI] & T05[T05 users]
    T03 --> T04
    T05 --> T06[T06 refresh store] & T07[T07 tablas negocio]
    T06 --> T08[T08 auth API]
    T07 --> T09[T09 stats API] & T11[T11 admin API]
    T08 --> T09 & T10[T10 reset pwd] & T11 & T12[T12 seed]
    T03 -. paralelo backend .-> T13[T13 NgRx auth]
    T13 --> T14[T14 interceptor+guards]
    T14 --> T15[T15 layout]
    T03 --> T16[T16 shared+charts]
    T13 & T16 --> T17[T17 páginas auth]
    T09 & T16 --> T18[T18 home]
    T15 & T16 --> T19[T19 dash ventas+perf] & T20[T20 dash usuarios] & T21[T21 admin FE]
    T09 --> T19 & T20
    T11 --> T21
    T12 & T17 & T18 & T19 & T20 & T21 --> T22[T22 integración+a11y]
    T22 --> T23[T23 docs]
```

- **Oleada 1** (en serie): T01.
- **Oleada 2**: T02 ∥ T03 (backend ∥ frontend).
- **Oleada 3**: T05 ∥ T16 ∥ T13 (datos backend ∥ componentes ∥ store); T04 cuando existan T02+T03.
- **Oleada 4**: T06 ∥ T07 ∥ T14 (tras T05/T13).
- **Oleada 5**: T08 ∥ T15 ∥ T17.
- **Oleada 6**: T09 ∥ T10 ∥ T11 ∥ T12 ∥ T18 (tras backend auth/stats).
- **Oleada 7**: T19 ∥ T20 ∥ T21.
- **Oleada 8**: T22 → T23.

## Notas de dependencias

- **Blandas**: las tareas de frontend (T18–T21) pueden desarrollarse contra mocks con `HttpTestingController` usando `04-api-contracts.md`; la dependencia del endpoint real (T09/T11) solo es para verificación con la BBDD corriendo.
- **T06 y T07 son paralelas** (tablas distintas); T08 necesita ambas por orden: store de tokens (T06) y usuarios (T05).
- **T12 (seed)** requiere T08 para reutilizar `CredentialsService` (hashes scrypt reales de los usuarios demo).
- Ninguna tarea L (todas S/M). Si alguna crece durante la implementación, se divide y se anota aquí.
- Cada tarea incluye sus migraciones y tests; CI en verde es parte del DoD desde T04 en adelante.
