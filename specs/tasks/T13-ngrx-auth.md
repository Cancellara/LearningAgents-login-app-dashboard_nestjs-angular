# T13 · NgRx base + feature auth (store/effects/selectors) + AuthApiService

## Objetivo
Montar el estado global de autenticación con NgRx: modelos tipados, servicio HTTP, storage de tokens y feature `auth` completa (actions/reducer/effects/selectors) con su registro en `app.config.ts`.

## Contexto
- `specs/04-api-contracts.md` §1 (DTOs y respuestas exactas, incl. `/auth/me`); `specs/02-architecture.md` §3 (store/frontend), §7 (flujo auth); ADR-007 (NgRx), ADR-011 (localStorage).
- **Depende de**: T03 (base frontend). Puede desarrollarse con `HttpTestingController` sin backend; integración real con T08 en T14/T22.

## Alcance
- **Incluye**: `core/models/`, `core/auth/token-storage.service.ts`, `core/api/auth-api.service.ts`, `store/auth/*` completa, `store/index.ts` (map de reducers), `provideStore`+`provideEffects` en `app.config.ts`, tests.
- **No incluye**: interceptor/guards (T14), UI (T15/T17), feature theme (T15).

## Requisitos
1. **Modelos** (`core/models/auth.models.ts`): `UserDto`, `AuthResponse { user, accessToken, refreshToken, expiresIn }`, `RefreshResponse { accessToken, refreshToken, expiresIn }` — idénticos al contrato.
2. `TokenStorageService`: `save(tokens)`, `getAccessToken()`, `getRefreshToken()`, `clear()` sobre `localStorage` (claves `login_app_tokens`); en SSR-safe guard (`typeof localStorage`).
3. `AuthApiService` (HttpClient): `register(payload)`, `login(payload)`, `refresh(refreshToken)`, `revoke(refreshToken)`, `me()` → tipados con las URLs del contrato (`/api/auth/...`).
4. **Feature `auth`**:
   - Estado `AuthState { user: UserDto | null; tokens: { accessToken, refreshToken } | null; status: 'idle' | 'loading' | 'authenticated' | 'error'; error: string | null }`.
   - Actions: `loginStart`, `loginSuccess`, `loginFailure`, `registerStart`, `registerSuccess`, `registerFailure`, `loadSession` (refresh+me al arrancar), `loadSessionSuccess/Failure`, `logout`.
   - Reducer puro sin efectos secundarios (el storage se toca solo en efectos).
   - Effects: `login$` (api → save tokens → `loginSuccess`), `register$`, `loadSession$` (refresh → me → success; fallo → limpiar), `logout$` (revoke best-effort → clear storage → `logoutSuccess` + navegación a `/home` vía `Router` en el efecto o en T15).
   - Selectors: `selectUser`, `selectIsAuthenticated` (`user !== null`), `selectIsAdmin` (`user.roles.includes('admin')`), `selectAuthError`, `selectAuthStatus`.
5. `app.config.ts`: `provideStore({ auth: authReducer })` + `provideEffects([AuthEffects])`.
6. Comentarios en castellano: cada action/effect/select documenta su papel en el flujo (referencias a `02-architecture.md` §7).

## Diseño
- **Ficheros**:
  - `frontend/src/app/core/models/auth.models.ts`
  - `frontend/src/app/core/auth/token-storage.service.ts`
  - `frontend/src/app/core/api/auth-api.service.ts`
  - `frontend/src/app/store/auth/auth.actions.ts`, `auth.state.ts`, `auth.reducer.ts`, `auth.effects.ts`, `auth.selectors.ts`
  - `frontend/src/app/store/index.ts` — `reducers: ActionReducerMap<AppState>` (solo `auth` por ahora; cada tarea posterior añade la suya aquí).
  - `frontend/src/app/app.config.ts` — actualiza `provideStore(reducers)`/`provideEffects`.
- **Errores y límites**: el efecto captura `HttpErrorResponse` → `loginFailure` con el `message` del backend (castellano) — el error HTTP con `status 0` (backend caído) mapea a «No se pudo conectar con el servidor»; `logout$` ignora errores del `revoke` (best-effort) y siempre limpia.

## Criterios de aceptación
- Dado credenciales válidas mockeadas (`HttpTestingController`), cuando dispatch `loginStart`, entonces el store queda `authenticated` con `user` y tokens guardados en `localStorage`.
- Dado login con 401 del backend, cuando falla, entonces `selectAuthError` devuelve «Credenciales inválidas» y no hay tokens en storage.
- Dado `logout`, entonces se llama `POST /api/auth/token/revoke` (una vez), se limpia storage y `user === null`.
- Dado storage con refresh token y store vacío, cuando dispatch `loadSession`, entonces efectúa `POST /auth/token/refresh` + `GET /auth/me` y el store queda autenticado.

## Plan de pruebas
- **Unitarios** (`auth.reducer.spec.ts`): transiciones de estado para cada action; `auth.effects.spec.ts` con `HttpTestingController`: los 4 criterios + error de red (status 0); `auth.selectors.spec.ts` con estado mockeado (`isAdmin` con roles `['admin']` y `['user']`).
- Tests con `provideStore` real en TestBed (no mocks del store).

## Riesgos y preguntas abiertas
- Navegación post-login: los efectos no navegan por defecto (los componentes/pages deciden); el redirect tras login lo hace T17/T15 — anotado para coherencia.

## Definición de hecho
- [ ] Feature auth completa + registrada en `app.config.ts`.
- [ ] Storage y API service tipados según contrato.
- [ ] Unit tests en verde (`ng test`); build en verde; CI en verde.
