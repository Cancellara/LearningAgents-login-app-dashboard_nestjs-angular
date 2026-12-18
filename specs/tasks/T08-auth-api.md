# T08 · Auth sobre PostgreSQL: register/login/refresh/revoke/me + throttler

## Objetivo
Implementar el módulo de autenticación completo con `@nestjs/authentication` sobre los repos persistidos: registro, login, refresh con rotación, revoke (logout), `GET /auth/me`, autorización base por claims y rate limiting.

## Contexto
- `specs/04-api-contracts.md` §1 (endpoints y DTOs exactos, incluido `GET /auth/me` — ADR-016); `specs/02-architecture.md` §7 (flujo end-to-end); ADR-003, ADR-004 (integración del store de T06), ADR-011 (claims con roles), ADR-012 (throttler).
- **Depende de**: T05 (users), T06 (store), T02 (config). T09–T12 y T13+ consumen esto.

## Alcance
- **Incluye**: `auth/credentials.service.ts` (scrypt), `auth/jwt-auth.provider.ts` (validate con `isActive`), `auth/auth.schemas.ts` (Zod), `auth/auth.controller.ts` (register/login/me), `auth/tokens.controller.ts` (refresh/revoke), `AuthModule` con `TypeOrmRefreshTokenStore` registrado, `ThrottlerModule` named + `APP_GUARD` global, tests unit + e2e completos.
- **No incluye**: forgot/reset (T10), endpoints admin (T11).

## Requisitos
1. `POST /api/auth/register` — valida `signUpSchema` (email, name 2–100, password 8+/Aa1); crea usuario con hash scrypt (`CredentialsService`); devuelve **201** `{ user, accessToken, refreshToken, expiresIn: 900 }`; email duplicado → **409** «El email ya está registrado». Throttle 10/min.
2. `POST /api/auth/login` — **200** `{ user, accessToken, refreshToken, expiresIn }` con `user` = `UserDto`; credenciales inválidas → **401** «Credenciales inválidas» (mensaje genérico); usuario `is_active=false` o soft-deleted → **401** igual (sin revelar motivo). Throttle 5/min.
3. `POST /api/auth/token/refresh` — **200** `{ accessToken, refreshToken, expiresIn }` rotado (family); token reusado/desconocido/expirado → **401** y la familia queda revocada.
4. `POST /api/auth/token/revoke` — **204** siempre; marca la familia revocada en BD.
5. `GET /api/auth/me` — **200** `UserDto` del token; **401** si el access token falta/expira o el usuario fue desactivado/borrado.
6. Los tokens JWT llevan claims `{ sub, roles, amr: ['pwd'] }`; `JwtAuth.validate()` carga el usuario por `sub` desde el repo y **rechaza** (`null`) usuarios inactivos o soft-deleted.
7. `ThrottlerModule.forRoot([{ name: 'auth', ttl: 60_000, limit: 10 }])` con `APP_GUARD ThrottlerGuard`; `@Throttle({ auth: { limit: 5 } })` en login; **@SkipThrottle({ auth: true })** en los controllers que no son de auth (ping, futuros stats/admin); exceder → **429** con `Retry-After`.
8. El `AuthModule` registra `TypeOrmRefreshTokenStore` como provider (se conecta a `AuthenticationStorage`); sin él registrado, la app no debe arrancar en producción (comportamiento de la librería).
9. Comentarios en castellano en cada fichero (qué hace, por qué scrypt, por qué rotación de familias).

## Diseño
- **Ficheros** (bajo `backend/src/auth/`): `credentials.service.ts` (hash/verify scrypt — parámetros de la librería `@nestjs/authentication`), `jwt-auth.provider.ts` (extiende `JwtBearerProvider<User>`, `super({ realm: 'login-app' })`, `validate({ sub })` → usuario activo o `null`), `auth.schemas.ts` (`signUpSchema`, `signInSchema`, `refreshTokenSchema` con `z.string().min(1)`), `auth.controller.ts` (register/login con `@Public()`; `me` con usuario del request), `tokens.controller.ts` (refresh/revoke), `auth.module.ts` (providers: `JwtAuth`, `CredentialsService`, `TypeOrmRefreshTokenStore`; `TokenService` provisto por la librería).
- `backend/src/app.module.ts` — añade `ThrottlerModule.forRoot(...)` + `{ provide: APP_GUARD, useClass: ThrottlerGuard }`.
- **Errores y límites**: 401 genérico en login (anti-enumeración); password policy rechazada por Zod → 400 con mensajes castellanos; `register` hace `findByEmail` previo + captura de unique-violation (carrera) → 409.

## Criterios de aceptación
- Dado un registro nuevo, cuando `login` con esas credenciales, entonces **200** con tokens y `UserDto` sin `passwordHash`.
- Dado un access token, cuando `GET /auth/me`, entonces **200** con el mismo `UserDto`.
- Dado el mismo `refreshToken` usado dos veces, cuando la segunda llega, entonces **401** y la familia entera queda revocada (un refresh posterior con otro token de la familia también da 401).
- Dado `revoke(refreshToken)` y luego `refresh` con él, entonces **401**.
- Dado 6 logins fallidos seguidos desde la misma IP, cuando llega el sexto, entonces **429**.
- Dado usuario desactivado (`is_active=false`) con access token vigente, cuando `GET /auth/me`, entonces **401**.

## Plan de pruebas
- **Unitarios**: `credentials.service.spec.ts` (hash→verify roundtrip, password incorrecta false); `auth.schemas.spec.ts` (política 8+/Aa1, email inválido).
- **e2e** (`test/auth.e2e-spec.ts`, con BD + migraciones aplicadas): flujo completo register→login→me→refresh→revoke→refresh(401); 409 duplicado; 401 credenciales; 429 tras 5 logins (ttl corto en el entorno de test); claims con roles en el payload decodificado.

## Riesgos y preguntas abiertas
- API exacta de `TokenService`/`JwtBearerProvider` ya verificada via Context7 (Fase 2); ante discrepancia de versión, consultar https://docs.nestjs.com/security/authentication.md.
- Los tests e2e de throttling con ttl corto: configurar el named throttler `auth` con valores desde env (`THROTTLE_TTL`, `THROTTLE_LIMIT`) para poder testear rápido.

## Definición de hecho
- [ ] Endpoints del requisito 1–5 operativos contra BD real.
- [ ] Store de T06 registrado y verificado en el flujo.
- [ ] Throttler con named `auth` + skips en controllers no-auth.
- [ ] Unit + e2e en verde; lint/build/CI verdes.
