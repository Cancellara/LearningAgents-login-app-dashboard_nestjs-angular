# 01 · Decisiones (ADRs cortos)

> Formato: **Contexto → Opciones → Decisión → Consecuencias**. Cada ADR es inmutable salvo revisión explícita del usuario; los cambios posteriores se registran aquí mismo con fecha.

---

## ADR-001 · Punto de partida: sustituir el esqueleto, conservar scaffolds

- **Contexto**: El directorio contiene un esqueleto NestJS/Angular con auth de ejemplo (usuarios en memoria). El usuario declaró «no hay nada creado».
- **Opciones**: (a) evolucionar el ejemplo; (b) partir de los scaffolds (package.json, tsconfig, angular.json, vitest config) y reemplazar el código src.
- **Decisión**: **(b)**. Se conserva la base de configuración existente (versiones NestJS 12 / Angular 22 ya instaladas) y todo `src/` se reescribe según estas specs.
- **Consecuencias**: Rutas de auth actuales (`/auth/register`, `/auth/login`) se mantienen por compatibilidad con la elección de nombres; el store en memoria se sustituye por TypeORM. Riesgo mínimo de "rehacer lo que funciona": el único código reaprovechable es el patrón de `@nestjs/authentication`, que se respeta tal cual (ADRs 003/004).

## ADR-002 · Estilo backend: feature-modules por capas

- **Contexto**: Se pidió SOLID + arquitectura limpia con NestJS 12.
- **Opciones**: (a) módulos NestJS por feature con capas controller→service→repository y repositorios abstractos; (b) hexagonal estricto con carpetas domain/application/infra.
- **Decisión**: **(a)**. Cada feature (`auth`, `users`, `sales`, `activity`, `performance`, `admin`, `mail`) vive en su carpeta con `controller`, `service`, `repository` (clase abstracta + implementación TypeORM) y `schemas` (Zod).
- **Consecuencias**: Idiomático en NestJS, menos boilerplate y más fácil de documentar que un hexagonal estricto. SOLID se garantiza con: 1 responsable por clase, repositorios con contrato abstracto (inversión de dependencias), DTOs inmutables y servicios de dominio sin conocimiento del framework HTTP.

## ADR-003 · Autenticación: `@nestjs/authentication` (JWT access + refresh con familias)

- **Contexto**: Requisito JWT con refresh y logout revocando en servidor. NestJS 12 incluye el paquete first-party `@nestjs/authentication`.
- **Opciones**: (a) `@nestjs/authentication` con `TokenService` (issue/refresh/revoke, rotación con familias y detección de reuso); (b) `@nestjs/jwt` + lógica propia de refresh.
- **Decisión**: **(a)**. `TokenService.issue(userId, { method: 'password', claims })`, `TokenService.refresh(refreshToken)`, `TokenService.revoke(refreshToken)`, decorador `@Public()`, proveedor `JwtBearerProvider` para validar el access token y cargar el usuario.
- **Consecuencias**: Menos código propenso a errores y alineado con el esqueleto existente (ADR-001). El endpoint de login devuelve `{ user, accessToken, refreshToken }` (más `expiresIn`). El reuso de un refresh token revoca toda su familia (protección integrada). Roles viajan en claims (`roles: ['user']`) y se validan con `@nestjs/authorization` (ADR-011).

## ADR-004 · Persistencia de refresh tokens: `RefreshTokenStore` con TypeORM

- **Contexto**: Sin store registrado, `@nestjs/authentication` guarda los refresh tokens en memoria (se pierden al reiniciar; en producción la app se niega a arrancar).
- **Opciones**: (a) store en memoria; (b) implementar la interfaz `RefreshTokenStore` (`getRefreshToken`, `saveRefreshToken`, `markRefreshTokenUsed`, `revokeRefreshTokenFamily`, `isRefreshTokenFamilyRevoked`, `revokeUserRefreshTokens`) con TypeORM sobre PostgreSQL, registrándolo en `AuthenticationStorage` desde el constructor.
- **Decisión**: **(b)**. Tabla `refresh_tokens` con las columnas del `RefreshTokenRecord` (ver `03-data-model.md`).
- **Consecuencias**: Logout (`POST /auth/token/revoke` → 204) realmente persiste la revocación; los reinicios del backend no invalidan sesiones. `markRefreshTokenUsed` usa `UPDATE ... WHERE used_at IS NULL` para que solo gane una de dos renovaciones concurrentes.

## ADR-005 · Datos: PostgreSQL en docker-compose + TypeORM con migraciones

- **Contexto**: BBDD PostgreSQL local, TypeORM como ORM, mejores prácticas.
- **Opciones**: (a) `synchronize: true`; (b) migraciones versionadas + seed script idempotente.
- **Decisión**: **(b)**. `TypeOrmModule.forRootAsync` con `ConfigService` (nunca `synchronize`), entidades con decoradores, migraciones SQL en `backend/src/migrations` generadas/lanzando con la CLI de TypeORM (`data-source.ts` para la CLI), y seed `backend/src/seed/seed.ts` idempotente con datos demo.
- **Consecuencias**: Flujo profesional reproducible: `docker compose up -d` → `npm run migration:run` → `npm run seed`. Las tareas incluyen la migración inicial completa del esquema.

## ADR-006 · Conexión frontend↔backend: proxy de Angular + prefijo `/api`

- **Contexto**: El dev-server de Angular (4200) y Nest (3000) corren separados.
- **Opciones**: (a) CORS en Nest + URLs absolutas; (b) `proxy.conf.json` de Angular + `app.setGlobalPrefix('api')` en Nest.
- **Decisión**: **(b)**. El frontend siempre llama a rutas relativas `/api/...`.
- **Consecuencias**: Cero configuración CORS, URLs limpias. Nota: en producción (fuera del MVP) haría falta un reverse proxy o servir el build de Angular desde Nest.

## ADR-007 · Estado frontend: NgRx (Store + Effects)

- **Contexto**: Estado global de auth, tema y datos de dashboards. El usuario eligió **NgRx** explícitamente.
- **Opciones**: (a) servicios con signals; (b) NgRx store/effects; (c) NgRx SignalStore.
- **Decisión**: **(b)** — elección del usuario. Features: `auth` (login/register/logout/refresh + usuario actual), `theme` (claro/oscuro persistido en localStorage), y un feature por dashboard (`sales`, `activity`, `performance`, `adminUsers`). Estructura estándar: `actions.ts`, `reducer.ts`, `effects.ts`, `selectors.ts` por feature. Registro con `provideStore`/`provideEffects`.
- **Consecuencias**: Más archivos y boilerplate que signals (aprendizaje intencional del patrón Redux). Los componentes leen exclusivamente con `store.select(selector)` y despachan actions; los efectos concentran las llamadas HTTP.

## ADR-008 · Estilos: Tailwind CSS 4 CSS-first, paleta pastel + tema oscuro por clase

- **Contexto**: Tailwind 4 elimina `tailwind.config.js`; la configuración vive en CSS con `@theme`. La paleta pastel elegida tiene contraste insuficiente como texto.
- **Opciones**: (a) colores pastel en todo; (b) pastel para fondos/bordes/acento + un tono oscuro (`--color-ink`) para texto, cumpliendo WCAG AA; tema oscuro con `@custom-variant dark`.
- **Decisión**: **(b)**. Variables en `src/styles.css`:
  ```css
  @import "tailwindcss";
  @custom-variant dark (&:where(.dark, .dark *));
  @theme {
    --color-pastel-purple: #CDB4DB;
    --color-pastel-pink: #FFC8DD;
    --color-pastel-rose: #FFAFCC;
    --color-pastel-blue: #BDE0FE;
    --color-pastel-sky: #A2D2FF;
    --color-ink: #2D2A4A;            /* texto principal en claro */
    --color-ink-soft: #4A4668;      /* texto secundario en claro */
    --color-night: #1B1A2E;          /* fondo del tema oscuro */
    --color-night-soft: #26243D;    /* tarjetas en tema oscuro */
    --color-moon: #E9E6F2;          /* texto principal en oscuro */
  }
  ```
  El toggle añade/quita la clase `dark` en `<html>` y se persiste en localStorage (feature NgRx `theme`).
- **Consecuencias**: Utilidades `bg-pastel-purple`, `text-ink`, `dark:bg-night`... generadas automáticamente. El modo oscuro usa los mismos acentos pastel sobre fondos oscuros; el texto claro (`text-moon`) mantiene WCAG AA.

## ADR-009 · Gráficos: Chart.js + ng2-charts con wrappers reutilizables

- **Contexto**: 4 gráficos en home público + 3-4 por dashboard privado. Reutilización de componentes exigida.
- **Opciones**: (a) Chart.js puro por página; (b) `ng2-charts` (`BaseChartDirective`) con componentes envoltorio tipados por tipo de gráfico; (c) otra librería.
- **Decisión**: **(b)**, elección del usuario. En `shared/components/charts/`: `LineChartComponent`, `BarChartComponent`, `DoughnutChartComponent`, `RadarChartComponent` — cada uno recibe inputs tipados (`labels`, `datasets`, `title`) y encapsula colores pastel y opciones de accesibilidad (ej. coloración de series).
- **Consecuencias**: Cada dashboard solo compone wrappers; el 90% del código de Chart.js vive en un único lugar. Chart.js se registra en `app.config.ts` (una vez).

## ADR-010 · Iconos: Font Awesome Free (paquete CSS)

- **Contexto**: Iconos gratuitos; Angular 22 standalone.
- **Opciones**: (a) `@fortawesome/fontawesome-free` (CSS global, uso con `<i class="fa-solid fa-...">`); (b) `@fortawesome/angular-fontawesome` (componentes por icono, tree-shakeable).
- **Decisión**: **(a)** por simplicidad: un import CSS en `styles.css` y cualquier icono gratuito disponible sin registro por-icono. Accesibilidad: siempre `aria-hidden="true"` en iconos decorativos y texto visible junto al icono.
- **Consecuencias**: Bundle mayor que (b), aceptable en aprendizaje. Solo se usan estilos `fa-solid` (gratuitos).

## ADR-011 · Autorización: roles con `@nestjs/authorization`

- **Contexto**: Roles `user`/`admin`; los dashboards temáticos son para ambos, admin tiene extras.
- **Opciones**: (a) guard casero leyendo claims; (b) `@nestjs/authorization` con policies/policiesByPermission.
- **Decisión**: **(b)**. Los claims del JWT incluyen `roles`; un policy `admin` (solo refback policy) protege `AdminController`. El menú lateral del frontend se construye según el rol (los datos se filtran en el backend, el menú es solo UX).
- **Consecuencias**: Patrón first-party documentable; cualquier endpoint nuevo declara su requisito con un decorador.

## ADR-012 · Rate limiting: `@nestjs/throttler` con named throttlers

- **Contexto**: Protección de fuerza bruta en auth.
- **Decisión**: `ThrottlerModule.forRoot([{ name: 'auth', ttl: 60_000, limit: 10 }])` + guard global `APP_GUARD ThrottlerGuard`, con `@SkipThrottle({ auth: true })` en el resto de controladores (política general generosa opcional). `@Throttle({ auth: { limit: 5, ttl: 60_000 } })` en login/forgot-password (5/min) y registro (10/min).
- **Consecuencias**: 429 con `Retry-After`; simple de demostrar y documentar.

## ADR-013 · Email: `@nestjs/mail` (NestJS 12) con Ethereal + fallback log

- **Contexto**: Recuperación de contraseña en local sin SMTP real. NestJS 12 trae `@nestjs/mail` (MailModule moderno con `MailTransport`).
- **Opciones**: (a) `LogMailTransport` (consola); (b) `SmtpTransport` con URL de Ethereal; (c) MailHog.
- **Decisión**: Variable `MAIL_TRANSPORT=log|smtp`. Por defecto `log` (email impreso en consola, cero dependencias). Con `smtp`, `SMTP_URL=smtp://<ethereal-user>:<ethereal-pass>@smtp.ethereal.email:587` envía de verdad y devuelve el enlace de vista previa (se loguea). Reset tokens: generados con `crypto.randomBytes(32)`, guardados **hasheados** (sha256) en `password_reset_tokens` con expiración 30 min y uso único; el email incluye `/reset-password?token=...`.
- **Consecuencias**: Flujo completo de recuperación sin infraestructura externa. La UI funciona idéntica en ambos transports (el email siempre "se envía").

## ADR-014 · Borrado de usuarios: lógico (soft delete)

- **Contexto**: El admin puede "eliminar" usuarios; requisito de reversibilidad.
- **Decisión**: TypeORM `@DeleteDateColumn()` → `deleted_at`. El repositorio usa `findOne` con `withDeleted: false` por defecto; TypeORM excluye automáticamente las filas soft-deleted en queries normales. "Desactivar" (bloquear login sin borrar) es un campo aparte `is_active`.
- **Consecuencias**: Un usuario desactivado con tokens vivos debe ser rechazado: el `JwtBearerProvider.validate` comprueba `is_active` (y `deleted_at === null`). Cero destrucción de datos.

## ADR-015 · Calidad: Vitest (backend), Karma/Jasmine (frontend), GitHub Actions

- **Contexto**: Necesidad de CI básica y runners estables.
- **Decisión**: Backend: Vitest ya configurado (unit `*.spec.ts` junto al código; e2e `test/` con supertest). Frontend: Karma/Jasmine (runner estable del CLI). CI: workflow GitHub Actions `ci.yml` — backend (install, lint, test, build), frontend (install, build, test). `git init` con `.gitignore` para `node_modules`, `dist`, `.env`.
- **Consecuencias**: Feedback automático en cada push; suficiente para el proyecto (sin coverage gate estricto, se piden tests por tarea).

---

## ADR-016 · Añadido en revisión de Fase 4: `GET /api/auth/me`

- **Contexto**: Durante el diseño de T14 se detectó que la respuesta de `POST /auth/token/refresh` no incluye el `user` (solo tokens), pero el frontend necesita restaurar la sesión tras recargar la página.
- **Decisión**: Añadir `GET /api/auth/me` (protegido por access token) que devuelve el `UserDto` del token. El `authGuard` combina: refresh silencioso + `me`. Implementado en T08 (backend) y consumido en T13/T14 (frontend).
- **Consecuencias**: Contrato `04-api-contracts.md` §1 actualizado con el endpoint. Sin impacto en el resto de decisiones.
