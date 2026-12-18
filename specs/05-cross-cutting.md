# 05 · Transversal: seguridad, errores, observabilidad, calidad, entornos

## 1 · Seguridad

| Ámbito | Decisión |
|---|---|
| **Hash de contraseñas** | scrypt con parámetros OWASP vía `CredentialsService` (`@nestjs/authentication`). Nunca se serializa el hash (`UserDto` no lo incluye). |
| **JWT** | Firma con `JWT_SECRET` de `.env` (validado al arranque, mínimo 32 chars). Access 15 min; refresh 7 días con rotación por familias y detección de reuso (revoca familia). |
| **Secretos** | `.env` en `.gitignore` (comit `.env.example` sin valores). `ConfigModule` valida con Zod y falla al arranque si falta algo. |
| **Validación de entrada** | Zod en cada endpoint (`@Body({ schema })`, `@Param('id', { schema })`); UUIDs validados; política de contraseña 8+/Aa1. |
| **Autorización** | Policy `admin` (`@nestjs/authorization`) en AdminModule; el resto solo requiere autenticación. El menú del frontend se filtra por rol pero **la decisión de seguridad es siempre del backend**. |
| **Rate limiting** | Named throttler `auth`: login 5/min, register 10/min, forgot-password 5/min (IP). Resto de controladores con `@SkipThrottle({ auth: true })`. |
| **Headers** | `Helmet` (XSS, content-type nosniff, etc.) en `main.ts`. Sin CORS (proxy local, ADR-006). |
| **Tokens en cliente** | localStorage (A6) — riesgo XSS aceptado y documentado; mitigaciones: sin `innerHTML` (Angular sanitiza por defecto), Helmet server-side. |
| **Reset de contraseña** | Token aleatorio 256-bit, guardado **sha256-hasheado**, 30 min, un solo uso, anti-enumeración (202 siempre), revoca sesiones activas al aplicarse. |
| **Auditoría mínima** | `Logger` de Nest para eventos de seguridad (login fallido, reset solicitado, usuario desactivado) **sin** PII más allá del email. |
| **RGPD (básico, A10)** | Email y nombre son los únicos datos personales; borrado lógico reversible; contraseñas y tokens nunca en claro. |

## 2 · Gestión de errores

- **Modelo**: excepciones HTTP de Nest (`UnauthorizedException`, `ConflictException`, …) con mensajes en **castellano** orientados al usuario (el frontend los muestra directamente en `AlertComponent`).
- **Shape**: estándar Nest `{ statusCode, message, error }` (ver `04-api-contracts.md` §6). Sin interceptor de transformación de errores — menos magia, más claridad didáctica.
- **Frontend**: los efectos NgRx capturan errores HTTP y despachan `failure` actions con mensaje; el store guarda `error` por feature y la UI lo renderiza. El interceptor maneja **solo** el 401-por-expiración (refresh + reintento); un 401 tras refresh fallido → `logoutSuccess` + redirect a `/login`.
- **Caso límite backend**: caída de PostgreSQL → TypeORM lanza → 500 con log; el healthcheck del docker-compose solo es infra (no hay endpoint `/health`, fuera del MVP).

## 3 · Observabilidad

- **Logs**: `Logger` Nest por clase (`new Logger(AuthController.name)`); nivel info en eventos de dominio y warn en seguridad. Sin librería externa.
- **NestJS Observe**: el paquete `@nestjs/observe` está presente en `package.json`; la app solo reporta si `OBSERVE_APP_KEY`/`OBSERVE_APP_SECRET` están en `.env` (enlace con `npx @nestjs/observe link`, decisión del usuario, no bloqueante para nada del MVP).
- **Métricas/trazas**: fuera del MVP (proyecto local).

## 4 · Testing

| Nivel | Backend | Frontend |
|---|---|---|
| **Unitarios** | Vitest `*.spec.ts` junto al código: services con repos mockeados (contratos abstractos), `CredentialsService`, `ResetTokenService` (generación/expiración/uso único), schemas Zod (política contraseña), reducers... equivalente: lógica pura | Karma/Jasmine: componentes con `provideStoreFake`/mocks (`TopbarComponent`, `SidebarComponent`, wrappers de charts, guards, `auth.interceptor` con `HttpTestingController`) |
| **Integración** | e2e Vitest + supertest (`test/*.e2e-spec.ts`): flujo register→login→refresh→revoke contra la app con BBDD de test (mismo PostgreSQL, schema `login_app_test`, truncado entre tests); forgot/reset flow; endpoints admin con token de admin; throttler (429 tras N intentos) | — |
| **E2E navegador** | — | Fuera del MVP (sin Cypress/Playwright); la cobertura manual se documenta en el README |

- Cada spec de tarea define sus tests concretos (ver `specs/tasks/`).
- Cobertura: sin umbral estricto global, pero **toda lógica de negocio nueva llega con tests** (definición de hecho por tarea).

## 5 · CI/CD y entornos

### Pipeline GitHub Actions (`.github/workflows/ci.yml`)

```yaml
jobs:
  backend:  # ubuntu-latest
    - actions/checkout → setup-node 22
    - working-directory: backend → npm ci → npm run lint → npm test → npm run build
  frontend:
    - working-directory: frontend → npm ci → npm run build → ng test --watch=false --browsers=ChromeHeadless
```

Sin job de BBDD en CI (los e2e que tocan PostgreSQL se marcan `describe.skipIf(!process.env.DATABASE_URL)` — se ejecutan en local; alternativa futura: service container Postgres).

### Entorno dev (único entorno del MVP)

```bash
# 1. Arrancar PostgreSQL
docker compose up -d

# 2. Backend
cd backend && cp .env.example .env && npm install
npm run migration:run && npm run seed
npm run start:dev

# 3. Frontend
cd frontend && npm install && npm start   # proxy /api → :3000
```

### Variables de entorno (`.env` backend — todas documentadas en `.env.example`)

| Variable | Valor dev | Notas |
|---|---|---|
| `PORT` | `3000` | |
| `DATABASE_URL` o `DB_HOST/DB_PORT/DB_USER/DB_PASSWORD/DB_NAME` | `postgres://login_app:login_app@localhost:5432/login_app` | docker-compose |
| `JWT_SECRET` | random 64-hex dev | validado ≥ 32 chars |
| `MAIL_TRANSPORT` | `log` \| `smtp` | ADR-013 |
| `SMTP_URL` | `smtp://ethereal-user:pass@smtp.ethereal.email:587` | solo con `smtp` |
| `MAIL_FROM` | `Login App <no-reply@loginapp.dev>` | |
| `APP_URL` | `http://localhost:4200` | para el enlace del email de reset |
| `OBSERVE_APP_KEY`/`OBSERVE_APP_SECRET` | (vacío) | opcional, ver §3 |

Frontend: sin variables de entorno (proxy fijo en `proxy.conf.json`).

### Rollback

`npm run migration:revert` (una a una) + `docker compose down` (los volúmenes persisten; `docker compose down -v` borra datos — documentado como destructivo).

## 6 · Accesibilidad (aplica a todo el frontend)

- **Contraste**: texto `#2D2A4A` (claro) / `#E9E6F2` (oscuro) sobre fondos pastel/oscuro — WCAG 2.1 AA ≥ 4.5:1.
- **Teclado**: skip-link «Saltar al contenido» en `index.html`; focus visible en todos los interactivos (`focus-visible:ring-2`); dropdown de usuario navegable con flechas; sidebar con `<nav aria-label="Menú principal">`.
- **Formularios**: cada `<input>` con `<label for>`, errores con `aria-describedby`, anuncio con `aria-live="polite"` en `AlertComponent`.
- **Gráficos**: cada canvas con `role="img"` + `aria-label` descriptivo; los KPIs también como texto (los datos nunca existen solo en el canvas).
- **Iconos FA**: `aria-hidden="true"` + texto visible adyacente.
- **Responsive**: breakpoints Tailwind (`md:`, `lg:`); sidebar → hamburguesa en móvil con `aria-expanded`.
