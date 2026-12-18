# T17 · Páginas auth: login, register, forgot-password, reset-password

## Objetivo
Las cuatro páginas públicas de autenticación con formularios reactivos validados, mensajes de error del backend accesibles y navegación entre ellas, conectadas al store de T13.

## Contexto
- Requisitos de producto (menú superior con login/register → formularios); `specs/04-api-contracts.md` §1 (DTOs y códigos); `specs/05-cross-cutting.md` §6 (accesibilidad de formularios); ADR-002 (comentarios castellano).
- **Depende de**: T13 (store auth), T16 (FormField/Alert), T15 (rutas ya definidas). Paralela con T18.

## Alcance
- **Incluye**: `features/auth/login/`, `register/`, `forgot-password/`, `reset-password/` (ts+html), reemplazo de los placeholders de rutas de T15, redirección post-login, tests.
- **No incluye**: interceptor/guards (T14 ya listos), reset real de backend (T10 ya listo — aquí solo UI).

## Requisitos
1. **Login** (`/login`): email + password (required, email formato); al enviar → dispatch `loginStart`; carga con `Spinner` + botón deshabilitado (`aria-busy`); error del store en `Alert` (rol alert); éxito → navegación a `/dashboard/ventas` (efecto o suscripción con takeUntilDestroyed); enlaces: «¿Olvidaste tu contraseña?» → `/forgot-password`, «Crear cuenta» → `/register`.
2. **Register** (`/register`): name (2–100), email, password con política visible (hint: «Mínimo 8 caracteres, una mayúscula, una minúscula y un número») validada en el form y confirmación de password (validador custom de coincidencia — solo frontend); éxito → `registerSuccess` navega a `/dashboard/ventas` (auto-login: el backend devuelve tokens).
3. **Forgot** (`/forgot-password`): email; éxito → pantalla de confirmación genérica («Si el email existe, recibirás un enlace») — idéntica exista o no; error de red en `Alert`.
4. **Reset** (`/reset-password?token=...`): lee el token del query (`withComponentInputBinding` o `ActivatedRoute`); dos campos (nueva + confirmar) con política validada; token ausente → mensaje «Enlace no válido» con link a `/forgot-password`; éxito → `Alert` success + redirección a `/login`.
5. Todos los formularios: `FormField` de T16, `novalidate` salvo validación Angular, foco inicial en primer campo, errores descritos por `aria-describedby`, labels castellanos.
6. Nada de lógica de negocio en componentes: todo pasa por dispatch al store; la validación de coincidencia de contraseñas es la única lógica local (comentada).
7. Comentarios en castellano explicando cada validador.

## Diseño
- **Ficheros**: `frontend/src/app/features/auth/login/login.ts/.html` (+ `login.spec.ts` junto a cada página, mismo patrón para las otras tres); `app.routes.ts` — sustituye placeholders de `/login`, `/register`, `/forgot-password`, `/reset-password` por `loadComponent` de estas páginas.
- **Errores y límites**: mensaje 409 «El email ya está registrado» llega del store (`registerFailure`) y se muestra bajo el campo email; doble submit bloqueado con `status === 'loading'`.

## Criterios de aceptación
- Dado form de login vacío, cuando submit, entonces errores visibles y **ningún** dispatch.
- Dado credenciales válidas, cuando submit, entonces dispatch `loginStart`, spinner visible y navegación a `/dashboard/ventas` al `loginSuccess`.
- Dado 401 del backend, cuando falla, entonces `Alert` con «Credenciales inválidas».
- Dado registro con passwords distintas, cuando submit, entonces error de coincidencia y sin dispatch.
- Dado `/reset-password` sin token, cuando se abre, entonces mensaje de enlace no válido sin formulario activo.
- Dado teclado: Tab entra en campos con foco visible; el error se anuncia (aria-live).

## Plan de pruebas
- **Unitarios** por página: validaciones de form (los 6 criterios con `HttpTestingController`/store fixture), dispatch correctos, navegación tras success (spy de Router).

## Riesgos y preguntas abiertas
- La navegación post-login: si T13 dejó el efecto sin navegar, los componentes suscriben `store.select(status)` — mantener **una única** estrategia documentada (elegida en T13, revisada en T22).

## Definición de hecho
- [ ] 4 páginas funcionales contra la API real (o mocks de contrato) con accesibilidad.
- [ ] Rutas conectadas por `loadComponent`.
- [ ] Unit tests en verde; build/CI verdes.
