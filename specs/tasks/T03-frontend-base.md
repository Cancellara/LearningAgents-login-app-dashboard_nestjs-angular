# T03 · Frontend: base, Tailwind 4, Font Awesome, proxy, estilos del tema

## Objetivo
Reiniciar `frontend/src` sobre el scaffold Angular 22: Tailwind 4 con la paleta pastel y modo oscuro por clase, Font Awesome, proxy `/api` y una app mínima con router; e instalar todas las dependencias del proyecto de una vez.

## Contexto
- `specs/02-architecture.md` §4 (carpetas frontend), §5 (uso de Tailwind/FA); ADR-008 (paleta + `@custom-variant dark`), ADR-010 (FA), ADR-006 (proxy).
- **Depende de**: T01 (repo). Paralela con T02.

## Alcance
- **Incluye**: dependencias npm (Tailwind 4, FA free, Chart.js, ng2-charts, NgRx store/effects), `postcss.config.json`, `src/styles.css` con `@theme` y estilos base accesibles, `index.html` (castellano, skip-link), `proxy.conf.json` + `angular.json` con proxy y estilos, `app.routes.ts` mínimo, `app.config.ts` mínimo, limpieza de páginas de ejemplo (`services/`, `guards/`, `interceptors/`, `pages/` actuales se borran — se recrean en T13–T21).
- **No incluye**: NgRx features (T13+), componentes compartidos (T16), layout (T15), páginas (T17+).

## Requisitos
1. `npm start` sirve la app en 4200; una petición a `/api/ping` desde el navegador llega al backend (proxy) — verificable con el backend de T02 corriendo.
2. Las clases Tailwind generan CSS (p.ej. `bg-pastel-purple`, `text-ink`, `dark:bg-night` existen tras el build).
3. `styles.css` define en `@theme` exactamente: `--color-pastel-purple #CDB4DB`, `--color-pastel-pink #FFC8DD`, `--color-pastel-rose #FFAFCC`, `--color-pastel-blue #BDE0FE`, `--color-pastel-sky #A2D2FF`, `--color-ink #2D2A4A`, `--color-ink-soft #4A4668`, `--color-night #1B1A2E`, `--color-night-soft #26243D`, `--color-moon #E9E6F2` (ADR-008) y `@custom-variant dark (&:where(.dark, .dark *))`.
4. `index.html`: `lang="es"`, `<title>Login App Dashboard</title>`, skip-link «Saltar al contenido» como primer elemento del body, `<meta name="viewport">`.
5. Font Awesome cargado vía `angular.json` (`node_modules/@fortawesome/fontawesome-free/css/all.min.css`).
6. Estilos base globales: `focus-visible` visible (outline con color acento), skip-link oculto hasta `:focus`, `body` con fondo pastel y texto `ink`.
7. Comentarios en castellano explicando cada bloque de `styles.css`.

## Diseño
- **Ficheros**:
  - `frontend/package.json` — añade deps: `tailwindcss@^4`, `@tailwindcss/postcss@^4`, `@fortawesome/fontawesome-free`, `chart.js`, `ng2-charts`, `@ngrx/store`, `@ngrx/effects`.
  - `frontend/postcss.config.json` — `{ "plugins": { "@tailwindcss/postcss": {} } }`.
  - `frontend/src/styles.css` — `@import "tailwindcss";` + `@custom-variant dark` + `@theme {...}` (requisito 3) + estilos base (requisito 6), comentados en castellano.
  - `frontend/src/index.html` — requisito 4 + `<app-root>`.
  - `frontend/proxy.conf.json` — `{ "/api": { "target": "http://localhost:3000", "secure": false } }`.
  - `frontend/angular.json` — `serve.options.proxyConfig: proxy.conf.json`; `styles` añade la ruta de FA CSS junto a `styles.css`.
  - `frontend/src/app/app.routes.ts` — rutas mínimas: `''` → componente placeholder temporal (se sustituye en T18) con un `<h1>` «Login App Dashboard» estilado con Tailwind.
  - `frontend/src/app/app.config.ts` — `provideRouter(routes)` + `provideHttpClient()` (sin interceptor todavía, llega en T14).
  - `frontend/src/app/app.ts` — shell mínimo `<router-outlet>`.
- **Borrados**: `src/app/services/`, `guards/`, `interceptors/`, `pages/` de ejemplo y sus rutas antiguas.
- **Errores y límites**: si Tailwind 4 no procesa `styles.css` en el builder de Angular 22, verificar integración oficial (postcss.config.json) contra la doc de Tailwind; no usar soluciones `tailwind.config.js` (obsoleto en v4).

## Criterios de aceptación
- Dado backend (T02) y frontend arrancados, cuando el navegador pide `/api/ping`, entonces responde `{"status":"ok"}` vía proxy.
- Dado el build de producción, cuando se inspecciona el CSS generado, entonces existen utilidades de la paleta y del modo oscuro.
- Dado `<html class="dark">` manual, cuando se recarga, entonces los fondos `bg-night` se aplican.
- Dado tabulación al abrir la app, cuando el foco llega al skip-link, entonces este se hace visible.

## Plan de pruebas
- Unitarios mínimos del placeholder (`app.spec.ts`): se crea el componente.
- Verificación manual de los criterios anteriores (proxy, dark, skip-link) — documentada en el PR/commit.

## Riesgos y preguntas abiertas
- Versiones exactas compatibles Angular 22 ↔ Tailwind 4 vía PostCSS: verificar con la doc oficial de Tailwind antes de fijar versión.

## Definición de hecho
- [ ] `npm install` + `npm run build` en verde.
- [ ] Proxy verificado contra backend.
- [ ] Paleta y dark variant operativas.
- [ ] FA icono de prueba renderiza (`<i class="fa-solid fa-chart-simple">`).
- [ ] Código antiguo de ejemplo eliminado; comentarios en castellano.
