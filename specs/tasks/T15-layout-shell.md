# T15 · Layout: Shell + Topbar + Sidebar + feature theme + rutas privadas

## Objetivo
Crear el layout de la zona privada: `ShellComponent` con barra superior (visitantes → login/register; autenticados → nombre + dropdown de logout + toggle de tema) y menú lateral con los dashboards según rol, hamburguesa en móvil, más la feature NgRx `theme` (claro/oscuro persistido) y la estructura de rutas con guards.

## Contexto
- Requisitos del producto (barra superior con login/register → nombre al loguearse; sidebar para dashboards); `specs/02-architecture.md` §3 (layout) y §4 (rutas); ADR-008 (dark por clase); ADR-007; `specs/05-cross-cutting.md` §6 (accesibilidad del layout).
- **Depende de**: T13 (store auth), T14 (guards). Los children de las rutas se rellenan con páginas de T19–T21 (aquí se crean con placeholders).

## Alcance
- **Incluye**: `layout/shell/`, `layout/topbar/`, `layout/sidebar/`, `store/theme/` (feature NgRx), rutas con `authGuard`/`adminGuard` y placeholders de children, tests.
- **No incluye**: páginas de dashboards reales (T19–T21), páginas de auth (T17), home público (T18).

## Requisitos
1. **Rutas** (`app.routes.ts`): `/home` (placeholder público), `""` → redirect `/home`; `/login`, `/register`, `/forgot-password`, `/reset-password` (placeholders); `/dashboard` → `ShellComponent` con `canActivate: [authGuard]` y children: `ventas`, `usuarios`, `rendimiento` + `/dashboard/admin` y `/dashboard/admin/usuarios` con `adminGuard`; redirect de `/dashboard` → `/dashboard/ventas`.
2. **Topbar**: visitante (store sin user) muestra enlaces «Entrar» → `/login` y «Registro» → `/register` (routerLink, estilo botón con acento pastel); autenticado: nombre del usuario (`selectUser`), botón «Cerrar sesión» en un dropdown accesible (abrible con Enter/flechas, `aria-expanded`, cierre con Escape), y toggle de tema (icono sol/luna FA con `aria-label` y texto para lectores).
3. **Sidebar**: `<nav aria-label="Menú principal">` con items: Ventas, Usuarios, Rendimiento (todos los autenticados) + Admin: «Panel admin», «Gestión de usuarios» (solo `selectIsAdmin`); icono FA + texto en cada item; item activo con `aria-current="page"`; en móvil (< md) colapsada tras botón hamburguesa (`aria-expanded`, `aria-controls`).
4. **Feature `theme`**: actions `toggleTheme`; estado `light | dark` inicializado desde `localStorage['login_app_theme']` (o `prefers-color-scheme` si no hay valor); un efecto (o meta-reducer con comentario justificando) aplica/quita la clase `dark` en `document.documentElement` y persiste en localStorage.
5. Shell: `<a class="skip-link" href="#main">Saltar al contenido</a>`, `<router-outlet id="main">` como contenido principal (`<main>`), grid responsive (sidebar fija en desktop con `md:`).
6. Contraste AA en todos los estados (texto `ink` sobre pastel; en dark, `moon` sobre `night`).
7. Comentarios en castellano en cada componente explicando la estructura y las decisiones de accesibilidad.

## Diseño
- **Ficheros**:
  - `frontend/src/app/layout/shell/shell.ts/.html` — estructura + grid Tailwind.
  - `frontend/src/app/layout/topbar/topbar.ts/.html` — dropdown gestionado con signal local + teclado; dispatch `logout` al pulsar «Cerrar sesión»; `toggleTheme` al pulsar el toggle.
  - `frontend/src/app/layout/sidebar/sidebar.ts/.html` — items declarados como array tipado `{ label, icon, route, adminOnly }` en el componente; visibilidad filtrada por `selectIsAdmin`.
  - `frontend/src/app/store/theme/theme.actions.ts`, `theme.reducer.ts`, `theme.effects.ts` (aplicación de clase), `theme.selectors.ts`; registro en `store/index.ts`.
  - `frontend/src/app/app.routes.ts` — según requisito 1 (placeholders `<p>En construcción</p>` por ahora, marcados TODO con referencia a la tarea que los sustituye).
- **Errores y límites**: al hacer logout desde el dropdown, el efecto de T13 navega a `/home` — el shell no debe dejar al usuario en una ruta protegida (el guard redirige); dropdown se cierra con clic exterior (host listener).

## Criterios de aceptación
- Dado visitante en `/home`, cuando se ve el topbar, entonces «Entrar» y «Registro» visibles y navegan a `/login`/`/register`.
- Dado login exitoso (store con user), cuando se renderiza el topbar, entonces aparece el nombre del usuario (no login/register).
- Dado user sin admin, cuando se ve el sidebar, entonces **no** aparecen los items admin.
- Dado click en el toggle de tema, cuando cambia, entonces `<html>` alterna la clase `dark` y tras recargar el tema se mantiene (localStorage).
- Dado navegación directa a `/dashboard/ventas` sin sesión, cuando el guard actúa, entonces redirige a `/login`.
- Dado teclado: Tab recorre skip-link → hamburguesa → items; Escape cierra el dropdown.

## Plan de pruebas
- **Unitarios**: `topbar.spec.ts` (visitante vs autenticado; dispatch logout al clic); `sidebar.spec.ts` (items según rol — store con `provideStore` de la feature auth mockeada o estado fixture); `theme.effects.spec.ts` (aplica clase y persiste); `shell.spec.ts` (renderiza outlet).

## Riesgos y preguntas abiertas
- Los placeholders de children se reemplazan en T19–T21; mantener las rutas **idénticas** a las finales para no romper tests posteriores.

## Definición de hecho
- [ ] Rutas + guards + shell operativos.
- [ ] Topbar con los 3 estados (visitante/user/admin) y dropdown accesible.
- [ ] Sidebar filtrada por rol + hamburguesa móvil.
- [ ] Theme claro/oscuro persistido.
- [ ] Unit tests en verde; build/CI verdes.
