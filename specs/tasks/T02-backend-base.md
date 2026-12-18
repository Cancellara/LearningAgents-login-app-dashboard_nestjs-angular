# T02 · Backend: bootstrap, ConfigModule+Zod, prefijo /api, Helmet

## Objetivo
Reiniciar `backend/src` sobre el scaffold existente: bootstrap de NestJS con prefijo global `/api`, Helmet, configuración validada con Zod y un endpoint de humo; estructura de carpetas base lista para los módulos de dominio.

## Contexto
- `specs/02-architecture.md` §2 (módulos), §5 (uso de NestJS/Config), §6 (convenciones); `specs/05-cross-cutting.md` §1 (Helmet), §5 (variables de entorno).
- ADR-001 (sustituir esqueleto), ADR-006 (prefijo `/api`).
- **Depende de**: T01 (repo y README). No requiere PostgreSQL todavía.

## Alcance
- **Incluye**: `src/main.ts`, `src/app.module.ts`, `src/config/env.schema.ts` + `env.ts`, `src/app.controller.ts` (smoke `GET /api/ping`), `src/common/` (carpeta vacía con README de propósito), `.env.example` completo (todas las variables del proyecto), borrar el código de ejemplo (`app.service.ts` de ejemplo, `auth/`, `users/`, `dashboard/` actuales — se reescriben en T05–T11), tests del bootstrap.
- **No incluye**: TypeORM (T05), auth (T08), mail (T10), throttler (T08).

## Requisitos
1. `npm run start:dev` arranca sin errores y escucha en `PORT` (3000 por defecto) usando variables del `.env`.
2. `GET /api/ping` responde **200** `{"status":"ok"}` (smoke test de arranque).
3. Cualquier otra ruta responde 404 con shape estándar Nest (`/ping` sin prefijo → 404).
4. Al arrancar, las variables se validan con Zod: si falta `JWT_SECRET` o `DATABASE_URL` (o `JWT_SECRET` < 32 chars), la app **no arranca** y loguea qué variable falla.
5. Helmet activo: `GET /api/ping` incluye cabeceras de seguridad (`x-content-type-options`, etc.).
6. Sin CORS configurado (ADR-006: proxy).
7. Los comentarios de todos los ficheros nuevos están en castellano y explican el propósito del fichero.

## Diseño
- **Ficheros**:
  - `backend/src/main.ts` — bootstrap: `NestFactory.create(AppModule)`, `app.use(helmet())` (o `HelmetMiddleware` según docs NestJS 12), `app.setGlobalPrefix('api')`, `app.listen(PORT)`. ESM: imports relativos terminados en `.js`.
  - `backend/src/app.module.ts` — importa `ConfigModule.forRoot({ isGlobal: true, validate })` y declara `AppController`. Estructura comentada de los módulos futuros (auth, users, stats, admin) como comentario guía.
  - `backend/src/config/env.schema.ts` — Zod:
    ```
    PORT: z.coerce.number().int().default(3000)
    DATABASE_URL: z.string().url()
    JWT_SECRET: z.string().min(32)
    MAIL_TRANSPORT: z.enum(['log','smtp']).default('log')
    SMTP_URL: z.string().url().optional()          // obligatorio si MAIL_TRANSPORT=smtp (superRefine)
    MAIL_FROM: z.string().default('Login App <no-reply@loginapp.dev>')
    APP_URL: z.string().url().default('http://localhost:4200')
    ```
  - `backend/src/config/env.ts` — tipado `Env` inferido del schema + provider `ENV` (o uso directo de `ConfigService`).
  - `backend/src/app.controller.ts` — `@Public()` no existe aún (auth llega en T08); mientras tanto el controller no exige guard (no hay guard global todavía). `@Get('ping')` → `{ status: 'ok' }`.
  - `backend/.env.example` — las variables anteriores con valores de ejemplo documentados en castellano.
  - `backend/.env` (no se comitea) — creado copiando el example, con `JWT_SECRET` aleatorio y `DATABASE_URL=postgres://login_app:login_app_dev@localhost:5432/login_app`.
- **Borrados**: `src/auth/`, `src/users/`, `src/dashboard/`, `app.service.ts`, `app.controller.spec.ts` (se recrean); se conservan `vitest.config.*`, `tsconfig*`, `nest-cli.json`, `package.json` (se añaden aquí: `@nestjs/typeorm`, `typeorm`, `pg`, `@nestjs/config` ya está, `@nestjs/throttler`, `@nestjs/mail`, `helmet`, `@nestjs/authorization`, `@nestjs/authentication` ya está).
- **Errores y límites**: validación de env falla → excepción clara al arrancar (requisito 4). `SMTP_URL` ausente con `MAIL_TRANSPORT=smtp` → error que nombra la variable (A13).

## Criterios de aceptación
- Dado `.env` válido, cuando `npm run start:dev`, entonces la app escucha y `GET http://localhost:3000/api/ping` devuelve `{"status":"ok"}`.
- Dado `.env` sin `JWT_SECRET`, cuando se arranca, entonces el proceso termina con un error que menciona `JWT_SECRET`.
- Dado cualquier petición a `/api/ping`, entonces la respuesta incluye cabeceras de Helmet.

## Plan de pruebas
- **Unitarios** (`src/config/env.schema.spec.ts`): env completo → valida; falta `JWT_SECRET` → inválido; `MAIL_TRANSPORT=smtp` sin `SMTP_URL` → inválido; `JWT_SECRET` corto → inválido.
- **e2e** (`test/app.e2e-spec.ts` reescrito): `GET /api/ping` → 200 `status:ok`; `GET /ping` → 404; cabeceras Helmet presentes.

## Riesgos y preguntas abiertas
- La API exacta de Helmet en NestJS 12 (middleware vs paquete `helmet`) se verifica contra https://docs.nestjs.com antes de implementar (regla general del AGENTS.md del backend).

## Definición de hecho
- [ ] Código + comentarios castellano.
- [ ] Unit + e2e en verde (`npm test`, `npm run test:e2e`).
- [ ] `npm run lint` y `npm run build` sin errores.
- [ ] `.env.example` completo y `.env` local funcionando.
- [ ] Código de ejemplo antiguo eliminado.
