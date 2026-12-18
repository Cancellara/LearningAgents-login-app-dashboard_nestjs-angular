# T21 · Frontend admin: Dashboard Admin + gestión de usuarios

## Objetivo
Las dos vistas exclusivas del rol admin: `/dashboard/admin` (métricas de usuarios con KPIs y charts) y `/dashboard/admin/usuarios` (tabla paginada con búsqueda, cambio de rol y activar/desactivar), conectadas a la API de T11.

## Contexto
- `specs/04-api-contracts.md` §4 (endpoints admin, paginación, reglas de no-auto-modificación); ADR-011 (menú por rol — el sidebar de T15 ya filtra); rutas con `adminGuard` de T15; modelos de T05 (`UserDto`).
- **Depende de**: T11 (endpoint real; blanda con mocks), T15, T16. Paralela con T19/T20.

## Alcance
- **Incluye**: `AdminStatsDto`/`AdminUsersPageDto` en models, `core/api/users-api.service.ts` (stats, list, updateRole, updateStatus), `store/admin/` (stats) y `store/admin-users/` (tabla), `features/admin/admin-dashboard/` y `users-management/`, sustitución de placeholders, tests.
- **No incluye**: DELETE de usuarios en UI (endpoint existe en T11; botón queda documentado como opcional — decisión MVP: solo activar/desactivar).

## Requisitos
1. **Dashboard Admin** (`/dashboard/admin`): dispatch `loadAdminStats`; KPIs de `userTotals` (total, activos, admins) + `BarChart` de `newUsersDaily` + `LineChart` de `sessionsDaily`; título «Panel de administración».
2. **Gestión de usuarios** (`/dashboard/admin/usuarios`):
   - Al entrar → dispatch `loadAdminUsers({ page: 1, pageSize: 10, q: '' })`.
   - Tabla accesible (`<table>` con `<caption>`, `<th scope="col">`): Nombre, Email, Rol, Estado, Acciones.
   - Buscador con debounce (300 ms) sobre `q` → re-dispatch con `page: 1`.
   - Paginación: anterior/siguiente + contador «Página X de Y» (según `total`/`pageSize`); deshabilitados en los extremos con `aria-disabled`.
   - Acciones por fila: select de rol (`user`/`admin`) → dispatch `updateUserRole({ id, roles })`; switch de estado → dispatch `updateUserStatus({ id, isActive })`.
   - Reglas de UI: la fila del propio admin marca las acciones deshabilitadas con tooltip/nota «Eres tú» (el backend devuelve 400 — la UI lo previene).
   - Confirmación inline para desactivar (texto de confirmación con `role="alertdialog"` o doble clic confirmado — decisión accesible simple documentada).
3. Feedback: `Alert` success/error tras cada acción (ej. «Rol actualizado» / error del backend); refresco de la página actual tras éxito.
4. Ambas vistas requieren `adminGuard` (ya en rutas de T15 — solo sustituir placeholders).
5. Comentarios castellano; sin lógica de HTTP en componentes (dispatch + selectors).

## Diseño
- **Ficheros**: `core/api/users-api.service.ts`; `core/models/admin.models.ts`; `store/admin/*` (stats) y `store/admin-users/*` (items/total/page/pageSize/q/status/error + actions list/updateRole/updateStatus) con registro en `store/index.ts`; `features/admin/admin-dashboard/…` y `users-management/…` (+specs); `app.routes.ts` actualiza `/dashboard/admin` y `/dashboard/admin/usuarios`.
- **Errores y límites**: error 400 «No puedes cambiar tu propio rol» mostrado si la prevención de UI falla; pérdida de página al quedar sin items → re-dispatch a `page-1`.

## Criterios de aceptación
- Dado admin autenticado, cuando `/dashboard/admin`, entonces KPIs + 2 charts con datos de `GET /api/admin/stats`.
- Dado admin, cuando busca `demo` en gestión, entonces la tabla llama a `/api/admin/users?q=demo&page=1` (mock verificado) y muestra resultados.
- Dado admin que cambia el rol de otro usuario, cuando éxito, entonces `Alert` success y la fila refleja el nuevo rol.
- Dado admin que pulsa su propia fila, entonces las acciones están deshabilitadas con «Eres tú».
- Dado user (no admin) navegando directo a `/dashboard/admin/usuarios`, entonces redirige al dashboard de ventas (guard de T14/T15).
- Dado paginación en página 2, cuando «Anterior», entonces re-dispatch con `page: 1`.

## Plan de pruebas
- **Unit**: efectos de ambas features (mocks HttpTestingController); `users-management.spec.ts`: render de tabla con fixture, debounce del buscador (fakeAsync), dispatch de acciones con payload correcto, prevención self, paginación; `admin-dashboard.spec.ts`: KPIs + charts.

## Riesgos y preguntas abiertas
- Debounce: implementación con `toObservable` de un signal/form control + `debounceTime` — sin librería extra.

## Definición de hecho
- [ ] 2 vistas admin operativas contra API real o mocks de contrato.
- [ ] Tabla accesible + buscador + paginación + acciones.
- [ ] Unit tests en verde; build/CI verdes.
