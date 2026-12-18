# T11 · Admin: stats, listado paginado, role/status, soft delete + authorization

## Objetivo
API de administración protegida por rol `admin`: métricas para el Dashboard Admin, listado paginado y buscable de usuarios, cambio de rol, activar/desactivar y borrado lógico — con políticas de autorización del backend.

## Contexto
- `specs/04-api-contracts.md` §4 (endpoints admin, reglas de no-auto-modificación, paginación); `specs/03-data-model.md` §2 (users); ADR-011 (`@nestjs/authorization`), ADR-014 (soft delete + revocación al desactivar).
- **Depende de**: T08 (auth + claims con roles; `revokeUserRefreshTokens` del store de T06) y T07 (activity para admin stats). Paralela con T09/T10.

## Alcance
- **Incluye**: `admin/admin.module.ts`, `admin/admin.controller.ts` (5 endpoints), `admin/admin.schemas.ts` (Zod: role/status/uuid), policy de autorización `admin`, `@SkipThrottle({ auth: true })`, tests unit + e2e.
- **No incluye**: UI admin (T21), seed del usuario admin (T12).

## Requisitos
1. **Autorización**: todos los endpoints de `AdminController` exigen access token **y rol `admin`**; usuario `user` → **403** (Forbidden); sin token → **401**. Implementado con `@nestjs/authorization` (policy `admin` que evalúa el usuario del request y sus `roles`), según la doc oficial del paquete.
2. `GET /api/admin/stats` → **200** `{ userTotals: { total, active, admins }, newUsersDaily: { labels, values }, sessionsDaily: { labels, values } }` (30 días, desde `users` creado por día y `user_activity`).
3. `GET /api/admin/users?page=1&pageSize=10&q=...` → **200** `{ items: UserDto[], total, page, pageSize }`; `q` busca en email y name (ILIKE); excluye soft-deleted; orden `created_at DESC`; `pageSize` máx 50; `page` ≥ 1 (valores inválidos → defaults, no error).
4. `PATCH /api/admin/users/:id/role` con `{ roles }` (exactamente `['admin']` o `['user']`) → **200** `UserDto`; `id === usuario autenticado` → **400** «No puedes cambiar tu propio rol»; usuario objetivo inexistente/soft-deleted → **404**.
5. `PATCH /api/admin/users/:id/status` con `{ isActive }` → **200** `UserDto`; `id === usuario autenticado` → **400** «No puedes desactivar tu propia cuenta»; al poner `false` se revocan **todos** sus refresh tokens (store de T06).
6. `DELETE /api/admin/users/:id` → **204** soft delete (`deleted_at` fijado); inexistente → **404**; no se puede borrar a sí mismo → **400**.
7. UUID inválido en `:id` → **400** (Zod en `@Param`).
8. Comentarios en castellano; el controller delega toda la lógica en `UsersService`/repositorio.

## Diseño
- **Ficheros**:
  - `backend/src/admin/admin.module.ts` — importa `UsersModule` y el submódulo activity de stats; registra la policy.
  - `backend/src/admin/admin.policies.ts` — definición de la policy `admin` (lee el usuario adjunto por `JwtAuth` y sus roles). *Verificar la API exacta de `@nestjs/authorization` (policies/guards) contra https://docs.nestjs.com/security/authorization.md antes de implementar.*
  - `backend/src/admin/admin.controller.ts` — `@Controller('admin')` con los 5 endpoints; usa `UsersService` (T05 ya cubre `list`, `updateRole`, `updateActive`, `softDelete`, `countByStatus`) y `ActivityService.daily`.
  - `backend/src/admin/admin.schemas.ts` — `updateRoleSchema` (`z.object({ roles: z.array(z.enum(['user','admin'])).length(1) })`), `updateStatusSchema` (`z.object({ isActive: z.boolean() })`), `uuidParamSchema`.
  - `backend/src/app.module.ts` — importa `AdminModule`.
- **Errores y límites**: requisitos 4/5/6 (no-auto-modificación); cambio de rol de un admin a `user` cuando es el único admin: permitido salvo que sea uno mismo (simplicidad MVP, anotado como pregunta abierta).

## Criterios de aceptación
- Dado token de `user@demo.com`, cuando cualquier endpoint admin, entonces **403**.
- Dado token de `admin@demo.com` (fixture/seed manual), cuando `GET /api/admin/users?q=de`, entonces solo usuarios coincidentes, con `total` correcto.
- Dado admin que desactiva a un user con sesión activa, cuando ese user intenta refrescar, entonces **401**.
- Dado admin que cambia su propio rol, entonces **400**.
- Dado `DELETE` de un user, cuando se lista, entonces ya no aparece y un login suyo da **401**.

## Plan de pruebas
- **Unit**: `admin.controller.spec.ts` con `UsersService` mockeado — delegación, validación de self-id, defaults de paginación.
- **e2e** (`test/admin.e2e-spec.ts`, BD): crear fixtures admin+user vía registro y promoción manual (o seed mínima local del test); los 5 criterios + 400 UUID inválido + 404 inexistente + paginación (`total`/`items.length`).

## Riesgos y preguntas abiertas
- API de `@nestjs/authorization` no verificada a fondo en Fase 2: **verificar contra la doc oficial antes de codificar**; si el paquete requiere configuración global, ajustar `app.module.ts` y documentar el patrón elegido en `01-decisions.md` (nota de revisión).
- Invariante «siempre queda un admin» no implementado (MVP) — anotado en riesgos de T22.

## Definición de hecho
- [ ] 5 endpoints con autorización real por rol.
- [ ] Auto-modificación bloqueada (3 casos).
- [ ] Desactivar revoca sesiones.
- [ ] Unit + e2e en verde; lint/build/CI verdes.
