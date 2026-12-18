# 04 · Contratos de API

## 0 · Generalidades

- **Base URL**: prefijo global `/api` (proxy de Angular en dev → `http://localhost:3000/api`).
- **Formato**: JSON en body (request y response). Fechas ISO-8601 UTC.
- **Autenticación**: `Authorization: Bearer <accessToken>` (JWT). Los endpoints marcados 🔓 son `@Public()`; el resto exige access token válido.
- **Autorización**: los endpoints marcados 👑 requieren rol `admin` (policy `@nestjs/authorization`).
- **Versionado**: sin versión explícita en el MVP (nota para futuro: `/api/v1`).
- **Shape de error** (estándar Nest, sin envoltorio custom):
  ```json
  {
    "statusCode": 401,
    "message": "Credenciales inválidas",
    "error": "Unauthorized"
  }
  ```
  Validación Zod fallida → 400 con `message` array de mensajes. Throttler → 429 con cabecera `Retry-After`.

## 1 · Autenticación

### 🔓 `POST /api/auth/register` — registro

Request (Zod `signUpSchema`): `{ "email": "string(email)", "name": "string(2..100)", "password": "string(policy ADR)" }`
Política de contraseña: mínimo 8, al menos 1 mayúscula, 1 minúscula, 1 número.

- **201** → `{ "user": UserDto, "accessToken": "...", "refreshToken": "...", "expiresIn": 900 }`
- **409** email ya registrado → `{ "statusCode": 409, "message": "El email ya está registrado" }`
- **400** validación.
- Throttle: 10/min por IP.

### 🔓 `POST /api/auth/login` — inicio de sesión

Request (Zod `signInSchema`): `{ "email": "...", "password": "..." }`

- **200** → `{ "user": UserDto, "accessToken": "...", "refreshToken": "...", "expiresIn": 900 }`
- **401** credenciales inválidas (mensaje genérico, sin revelar si el email existe).
- Throttle: 5/min por IP.

**UserDto** (en todas las respuestas de usuario): `{ "id": "uuid", "email": "...", "name": "...", "roles": ["user"|"admin"], "emailVerified": false, "isActive": true }` — nunca `passwordHash`.

### 🔓 `POST /api/auth/token/refresh` — renovación

Request: `{ "refreshToken": "..." }`

- **200** → `{ "accessToken": "nuevo", "refreshToken": "nuevo (rotado)", "expiresIn": 900 }` (no incluye `user`)
- **401** token desconocido, expirado **o reutilizado** (la reutilización revoca la familia entera).

### 🔓 `POST /api/auth/token/revoke` — logout

Request: `{ "refreshToken": "..." }` — **204 No Content** (respuesta idéntica exista o no el token, estilo RFC 7009).

### `GET /api/auth/me` — usuario autenticado

Request sin body; usa el access token.

- **200** → `UserDto` (quien llama, según el token).
- **401** token ausente/expirado.

> Uso: restaurar la sesión al recargar la página (el guard combina refresh + `me`). Añadido en revisión de Fase 4 (ADR-016).

### 🔓 `POST /api/auth/forgot-password` — solicitar reset

Request: `{ "email": "..." }`
- **202 Accepted** → `{ "message": "Si el email existe, se ha enviado un enlace de recuperación" }` — **siempre 202**, exista o no (anti-enumeración). Si existe: email con `{APP_URL}/reset-password?token=<64-hex>`; token sha256-hasheado en BBDD, 30 min, un solo uso. Throttle 5/min.

### 🔓 `POST /api/auth/reset-password` — aplicar reset

Request: `{ "token": "64-hex", "password": "<política>" }`
- **204** contraseña actualizada (hash scrypt nuevo) + se revocan los refresh tokens del usuario.
- **400** token inválido/expirado/usado → `{ "statusCode": 400, "message": "El enlace de recuperación no es válido o ha expirado" }`.

## 2 · Home público

### 🔓 `GET /api/public/overview` — datos de los 4 gráficos del home

**200** — un solo endpoint, 4 series:

```json
{
  "salesLast30Days":  { "labels": ["2026-11-18", "..."], "values": [1234.5, "..."] },
  "salesByProduct":   { "labels": ["Aurora", "Bruma", "Cielo", "Marea", "Rocío"], "values": [820, 450, 610, 300, 520] },
  "activeUsersLast30Days": { "labels": ["2026-11-18", "..."], "values": [40, 55, "..."] },
  "uptimeLast30Days":      { "labels": ["2026-11-18", "..."], "values": [99.8, 99.1, "..."] }
}
```

Agregados desde `sales`, `user_activity`, `performance_metrics`; sin datos personales. 200 siempre (aunque haya pocas filas; arrays vacíos si no hay datos).

## 3 · Dashboards privados (roles user y admin)

### `GET /api/sales/summary` — dashboard Ventas

**200**:
```json
{
  "kpis": { "totalRevenue": 24500.75, "totalUnits": 3100, "avgTicket": 78.9 },
  "byDay":        { "labels": ["2026-09-18", "..."], "values": [ ... ] },
  "byRegion":     { "labels": ["Norte", "Sur", "Este", "Oeste", "Centro"], "values": [ ... ] },
  "byProductTop": { "labels": ["Cielo", "Aurora", "..."], "values": [ ... ] }
}
```

### `GET /api/activity/summary` — dashboard Usuarios

**200**:
```json
{
  "kpis": { "currentActiveUsers": 148, "newUsers30d": 120, "sessions30d": 4210 },
  "daily": { "labels": [ ... ], "activeUsers": [ ... ], "newUsers": [ ... ], "sessions": [ ... ] }
}
```

### `GET /api/performance/summary` — dashboard Rendimiento

**200**:
```json
{
  "kpis": { "avgLoadMs": 1250, "avgErrorRate": 1.4, "avgUptime": 99.6 },
  "byPage": { "labels": ["/home", "/login", "..."], "avgLoadMs": [ ... ], "errorRate": [ ... ] },
  "uptimeDaily": { "labels": [ ... ], "values": [ ... ] }
}
```

Rango estándar de todos los summaries: **últimos 30 días** (server-side por fecha).

## 4 · Endpoints de administración (👑 admin)

### 👑 `GET /api/admin/stats` — Dashboard Admin

**200**:
```json
{
  "userTotals": { "total": 12, "active": 11, "admins": 1 },
  "newUsersDaily": { "labels": [ ... ], "values": [ ... ] },
  "sessionsDaily": { "labels": [ ... ], "values": [ ... ] }
}
```

### 👑 `GET /api/admin/users` — listado paginado (gestión de usuarios)

Query params: `page` (default 1), `pageSize` (default 10, max 50), `q` (busca en email/name, opcional).

**200**:
```json
{
  "items": [ { "id": "uuid", "email": "...", "name": "...", "roles": ["user"], "isActive": true, "createdAt": "ISO" } ],
  "total": 12, "page": 1, "pageSize": 10
}
```
Excluye soft-deleted. Orden: `created_at DESC`.

### 👑 `PATCH /api/admin/users/:id/role`

Request: `{ "roles": ["admin" | "user"] }` (exactamente un rol en el MVP).
- **200** → UserDto actualizado.
- **400** payload inválido o intento de auto-modificarse el propio admin (`id === currentUserId` → 400 «No puedes cambiar tu propio rol»).

### 👑 `PATCH /api/admin/users/:id/status`

Request: `{ "isActive": false }`
- **200** → UserDto actualizado. Efecto de `false`: revoca todos los refresh tokens del usuario (`revokeUserRefreshTokens`) y su access token deja de validar en el siguiente request (el `JwtBearerProvider` comprueba `isActive`).
- **400** auto-desactivarse (`id === currentUserId`).

### Soft delete (borrado lógico)

Se realiza vía `PATCH /api/admin/users/:id/status` con `isActive:false` + endpoint `DELETE /api/admin/users/:id` (👑) → **204** (soft delete TypeORM: `deletedAt` queda fijado). **404** si no existe. En el MVP la gestión de UI usa `status`; el DELETE queda implementado y documentado (ADR-014) pero es opcional en la interfaz.

## 5 · Paginación, cabeceras y convenciones comunes

- Listados: `page` ≥ 1, `pageSize` 1–50; respuesta `{ items, total, page, pageSize }`.
- `expiresIn` en segundos (access token: 900 s = 15 min; refresh family: 7 días).
- Cabeceras de seguridad: `Helmet` por defecto; CORS no configurado (proxy, ADR-006).
- Todos los IDs en path son UUID; UUID malformado → 400 (validación Zod `z.string().uuid()`).

## 6 · Mapa de códigos de error

| Código | Situaciones |
|---|---|
| **400** | Body inválido (Zod), UUID malformado, token de reset inválido/expirado, auto-modificación admin |
| **401** | Login fallido, access token ausente/expirado, refresh desconocido/reusado |
| **403** | Usuario autenticado sin rol admin en endpoints 👑 |
| **404** | Recurso inexistente (`/api/admin/users/:id`), usuario soft-deleted |
| **409** | Email ya registrado |
| **429** | Rate limit de auth (`Retry-After`) |
| **500** | Errores no controlados (log completo server-side) |
