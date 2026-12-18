# T14 · Interceptor con refresh silencioso + guards (auth, admin)

## Objetivo
Adjuntar el access token a cada petición `/api`, renovar de forma transparente (una sola llamada de refresh en cadena) cuando expira y proteger rutas con `authGuard` y `adminGuard` que restauran la sesión al arrancar/recargar.

## Contexto
- `specs/02-architecture.md` §7 (secuencia refresh + reintento); `specs/05-cross-cutting.md` §2 (manejo del 401); ADR-011; contrato `04-api-contracts.md` §1.
- **Depende de**: T13 (store auth, storage, api). La integración completa de arranque de sesión se verifica en T22.

## Alcance
- **Incluye**: `core/interceptors/auth.interceptor.ts` (functional interceptor con buffer de refresh), `core/guards/auth.guard.ts`, `core/guards/admin.guard.ts`, registro en `app.config.ts` (`provideHttpClient(withInterceptors([...]))`), tests.
- **No incluye**: rutas que usan los guards (T15 las conecta), páginas (T17+).

## Requisitos
1. El interceptor añade `Authorization: Bearer <accessToken>` a toda petición `/api/**` **excepto** `/api/auth/login`, `/api/auth/register`, `/api/auth/token/refresh`, `/api/auth/forgot-password`, `/api/auth/reset-password` y `/api/public/**`.
2. Ante un **401** de una petición autenticada (no de auth): dispara **una única** llamada `POST /auth/token/refresh`; las peticiones que llegan mientras tanto se encolan y se reintentan tras el refresh; si el refresh devuelve nuevos tokens, se guardan (storage) y se actualiza el store (`refreshTokenSuccess`).
3. Si el refresh falla (401): se limpia storage + store (`logoutSuccess` local) y las peticiones en cola se dejan fallar; el siguiente guard navega a `/login` (el redirect explícito lo hace el shell/router en T15/T17 — el interceptor solo desautentica).
4. No reintenta una petición ya reintentada (un solo ciclo; evita bucles).
5. **`authGuard`**: si `selectIsAuthenticated` → `true`; si hay `refreshToken` en storage pero no hay `user` → `await` de refresh + `me` (vía efecto `loadSession` o directamente `AuthApiService`) y resuelve según el resultado; si nada → redirige a `/login` con `returnUrl`.
6. **`adminGuard`**: requiere `selectIsAdmin`; si autenticado sin admin → redirige al primer dashboard privado (no a login); si no autenticado → delega en `authGuard` primero.
7. Comentarios en castellano explicando el buffer de refresh (por qué una sola llamada concurrente).

## Diseño
- **Ficheros**:
  - `frontend/src/app/core/interceptors/auth.interceptor.ts` — functional interceptor; estado interno del buffer con `BehaviorSubject`/`share()` del refresh en curso (patrón clásico documentado en comentario).
  - `frontend/src/app/core/guards/auth.guard.ts` — `CanActivateFn` async; usa `inject(Store)` + `inject(AuthApiService)` + `inject(TokenStorageService)`; espera el resultado de `loadSession` con `firstValueFrom` de un selector con `filter`.
  - `frontend/src/app/core/guards/admin.guard.ts` — `CanActivateFn`; redirección a la ruta por defecto del shell (constante compartida con T15: `DASHBOARD_HOME = '/dashboard/ventas'`).
  - `frontend/src/app/app.config.ts` — `provideHttpClient(withInterceptors([authInterceptor]))`.
- **Errores y límites**: peticiones concurrentes fallidas tras refresh inválido → cada una recibe su 401 original; el store se desautentica **una sola vez** (flag en el interceptor).

## Criterios de aceptación
- Dado token válido en storage, cuando una petición `/api/stats/...`, entonces lleva `Authorization: Bearer`.
- Dado access token expirado (backend responde 401) y refresh válido, cuando 3 peticiones simultáneas, entonces solo **una** llamada a `/auth/token/refresh` y las 3 reintentadas con el token nuevo.
- Dado refresh inválido, cuando una petición protegida, entonces el store queda desautenticado y la petición original falla con 401.
- Dado storage con refresh válido y store vacío (recarga de página), cuando se activa `authGuard`, entonces `true` y store autenticado.
- Dado usuario `user` (no admin), cuando `adminGuard`, entonces redirige a `/dashboard/ventas`.

## Plan de pruebas
- **Unitarios** (`auth.interceptor.spec.ts` con `HttpTestingController`): los 3 primeros criterios (incluye caso de 3 peticiones concurrentes → 1 refresh); `auth.guard.spec.ts`: restauración de sesión y redirect; `admin.guard.spec.ts`: ambos roles.

## Riesgos y preguntas abiertas
- Compartir la lógica «refresh + me» entre guard e interceptor: evitar duplicación extrayendo un `SessionRestoreService` si el guard y el interceptor lo necesitan — decisión libre con comentario justificado.

## Definición de hecho
- [ ] Interceptor + 2 guards operativos y registrados.
- [ ] Buffer de refresh verificado con test de concurrencia.
- [ ] Unit tests en verde; build/CI verdes.
