# 02 · Arquitectura

## 1 · Visión general

SPA Angular 22 + API NestJS 12 + PostgreSQL 17/18 (docker-compose). El frontend se comunica **solo** vía HTTP `/api/...` (proxy de dev). No hay comunicación entre módulos del backend por red: todo dentro de un monolito modular. El email sale por `@nestjs/mail` (Ethereal/log).

```mermaid
flowchart LR
    subgraph Browser["Navegador"]
        SPA["Angular 22 SPA<br/>(Tailwind 4 · NgRx · ng2-charts · FA)"]
    end
    subgraph DevHost["Máquina local"]
        subgraph Compose["docker-compose"]
            PG[("PostgreSQL :5432")]
        end
        API["NestJS 12 :3000<br/>prefijo /api"]
    end
    ETH["Ethereal SMTP<br/>(recuperación contraseña)"]

    SPA -- "HTTP /api (proxy :4200→:3000)" --> API
    API -- "TypeORM<br/>(migraciones + entidades)" --> PG
    API -. "smtp | log transport" -.-> ETH
```

## 2 · Backend — módulos y flujo de dependencias

Regla de dependencias: `controller → service → repository → PostgreSQL`. Los controllers no importan repositorios; los services no importan `@nestjs/common` HTTP (solo excepciones de dominio); los repositorios implementan una clase abstracta propia del módulo.

```mermaid
flowchart TB
    APP[AppModule] --> CONFIG[ConfigModule + validación env]
    APP --> TYPEORM[TypeOrmModule.forRootAsync]
    APP --> THROTTLE[ThrottlerModule + APP_GUARD]
    APP --> MAIL[MailModule]
    APP --> AUTH[AuthModule]
    APP --> USERS[UsersModule]
    APP --> STATS[StatsModule<br/>sales · activity · performance]
    APP --> ADMIN[AdminModule]
    AUTH --> USERS
    ADMIN --> USERS
    STATS --> ENT[(entidades TypeORM)]
    USERS --> ENT
    AUTH --> ENT
```

- **AuthModule**: `AuthController` (register/login), `TokensController` (refresh/revoke), `CredentialsService` (scrypt vía `@nestjs/authentication`), `JwtAuth` (`JwtBearerProvider`), `TypeOrmRefreshTokenStore`, `PasswordResetService` + `PasswordResetController` (forgot/reset), `MailService` (envío con `@nestjs/mail`).
- **UsersModule**: `UsersService`, `UsersRepository` (abstracto) + `TypeOrmUsersRepository`, entidad `User`.
- **StatsModule**: tres subcarpetas `sales/`, `activity/`, `performance/`, cada una con controller público/privado + service + repository. Expone `GET /api/public/overview` (home) y los summary privados.
- **AdminModule**: `AdminController` (stats + gestión usuarios) protegido por policy `admin` (`@nestjs/authorization`).

## 3 · Frontend — estructura y responsabilidades

```mermaid
flowchart LR
    subgraph FE["Angular"]
        CORE["core/<br/>interceptors · guards · api services"] --> STORE["store/<br/>NgRx features"]
        LAYOUT["layout/<br/>Topbar · Sidebar · Shell"] --> STORE
        SHARED["shared/<br/>KpiCard · ChartCard · charts/* · form-field · alert"] 
        FEAT["features/<br/>home · auth · dashboards · admin"] --> SHARED
        FEAT --> STORE
        FEAT --> CORE
    end
```

- **core/**: infraestructura sin UI — `auth.interceptor` (adjunta Bearer + refresh silencioso), `auth.guard`, `admin.guard`, `theme.guard` no necesario (theme es servicio NgRx), servicios HTTP (`AuthApiService`, `StatsApiService`, `UsersApiService`).
- **store/**: features NgRx `auth`, `theme`, `sales`, `activity`, `performance`, `adminUsers` (actions/reducer/effects/selectores por carpeta).
- **layout/**: `ShellComponent` (plantilla con Topbar + Sidebar + router-outlet para rutas privadas), `TopbarComponent` (menú visitante / nombre + dropdown logout + toggle tema), `SidebarComponent` (menú según rol, hamburguesa en móvil).
- **shared/**: componentes presentacionales reutilizables (ADR-009 charts, `KpiCardComponent`, `AlertComponent`, `FormFieldComponent`…).
- **features/**: páginas — `home/`, `auth/` (login, register, forgot-password, reset-password), `dashboards/` (sales, activity, performance), `admin/` (dashboard-admin, users-management).

## 4 · Estructura de carpetas

```
login-app-dashboard_nestjs-angular/
├── docker-compose.yml            # PostgreSQL + volumen + healthcheck
├── .github/workflows/ci.yml       # CI: backend + frontend
├── README.md                      # guía de arranque (castellano, actualizada)
├── specs/                         # este documento y hermanos
│
├── backend/
│   ├── .env.example               # todas las variables documentadas
│   ├── data-source.ts             # DataSource para CLI de migraciones
│   ├── package.json               # scripts: migration:*, seed
│   └── src/
│       ├── main.ts                # bootstrap + global prefix /api
│       ├── app.module.ts          # ConfigModule, TypeOrm, Throttler, Mail
│       ├── config/                # env.schema.ts (Zod) + env.ts
│       ├── common/                # excepciones, interceptores compartidos
│       ├── users/                 # user.entity.ts · users.repository.ts (abstracto)
│       │                          #   typeorm-users.repository.ts · users.service.ts
│       ├── auth/                  # auth.controller · tokens.controller
│       │                          #   password-reset.controller · credentials.service
│       │                          #   jwt-auth.provider · typeorm-refresh-token.store
│       │                          #   auth.schemas.ts · reset-token.service · mail.service
│       ├── stats/                 # public/ (overview) · sales/ · activity/ · performance/
│       │                          #   cada uno: entity · repository · service · controller
│       ├── admin/                 # admin.controller · admin.schemas.ts · policies
│       ├── mail/                  # templates/ (email reset en HTML+texto)
│       ├── migrations/            # *.ts migraciones TypeORM
│       └── seed/                  # seed.ts (idempotente)
│
└── frontend/
    ├── proxy.conf.json            # /api → http://localhost:3000
    ├── package.json
    └── src/
        ├── styles.css             # @import tailwindcss · @theme · @custom-variant dark
        ├── index.html             # FA CSS via angular.json styles · skip-link
        └── app/
            ├── app.config.ts      # provideStore · provideEffects · interceptor · FA-less
            ├── app.routes.ts      # lazy standalone routes
            ├── core/
            │   ├── interceptors/auth.interceptor.ts
            │   ├── guards/auth.guard.ts · admin.guard.ts
            │   └── api/ (auth-api.service.ts · stats-api.service.ts · users-api.service.ts)
            ├── store/
            │   ├── auth/  (actions.ts · reducer.ts · effects.ts · selectors.ts · state.ts)
            │   ├── theme/ (…)
            │   ├── sales/ (…) · activity/ (…) · performance/ (…)
            │   └── admin-users/ (…)
            ├── layout/ (shell/ · topbar/ · sidebar/)
            ├── shared/components/
            │   ├── charts/ (line/ · bar/ · doughnut/ · radar/)
            │   ├── kpi-card/ · alert/ · form-field/ · spinner/ · page-title/
            └── features/
                ├── home/
                ├── auth/ (login/ · register/ · forgot-password/ · reset-password/)
                ├── dashboards/ (sales/ · activity/ · performance/)
                └── admin/ (dashboard-admin/ · users-management/)
```

## 5 · Uso concreto de frameworks y librerías

| Pieza | Uso concreto en este proyecto |
|---|---|
| **NestJS 12** | ESM (`imports .js` relativos, `import.meta.dirname`). `main.ts` con `app.setGlobalPrefix('api')`, `app.listen(PORT)`. `@Body({ schema })` con Zod vía `StandardSchemaValidationPipe`. e2e con supertest + Vitest. |
| **@nestjs/authentication** | `TokenService.issue/refresh/revoke`, `@Public()`, `JwtBearerProvider<User>` (valida y carga usuario + comprueba `isActive`), `RefreshTokenStore` implementado con TypeORM (ADR-004). scrypt para hashes (`CredentialsService`). |
| **@nestjs/authorization** | Policy `admin` en `AdminController`; claims JWT llevan `roles`. |
| **@nestjs/config** | `ConfigModule.forRoot({ validate })` con schema Zod propio (`env.schema.ts`). |
| **@nestjs/typeorm** | `TypeOrmModule.forRootAsync` (host/puerto/db desde env, `autoLoadEntities: true`, `synchronize: false`) + `forFeature` por módulo. |
| **TypeORM** | Entidades decoradas; migraciones SQL vía CLI (`data-source.ts`); `@DeleteDateColumn` para soft delete. |
| **@nestjs/throttler** | Named throttler `auth` (ADR-012) con `APP_GUARD` global y `@SkipThrottle({ auth: true })` donde no aplica. |
| **@nestjs/mail** | `MailModule.forRootAsync` con `SmtpTransport` (Ethereal) o `LogMailTransport` según `MAIL_TRANSPORT` (ADR-013). |
| **Angular 22** | Standalone components + `loadComponent` lazy; `provideRouter` (con `withComponentInputBinding` opcional), `provideHttpClient(withInterceptors([authInterceptor]))`, `provideStore` + `provideEffects`. |
| **NgRx** | Store clásico (actions/reducer/effects/selectors) — ADR-007. Sin entity/librerías extra. |
| **Tailwind 4** | Instalación vía PostCSS (`@tailwindcss/postcss` en `angular.json` builder styles). `@theme` con paleta + `@custom-variant dark` (ADR-008). Sin config JS. |
| **Chart.js + ng2-charts** | `BaseChartDirective` en wrappers `shared/components/charts/*` (ADR-009). Registro global de Chart.js en `app.config.ts`. |
| **Font Awesome Free** | `@fortawesome/fontawesome-free` en `angular.json` styles; iconos `<i class="fa-solid fa-…" aria-hidden="true">`. |
| **Karma/Jasmine** | Specs `*.spec.ts` junto a cada componente/servicio/guard. |
| **Vitest** | Backend unit (`*.spec.ts`) y e2e (`test/*.e2e-spec.ts` con supertest). |

## 6 · Convenciones de código

- **Idioma**: nombres de variables/funciones/clases en **inglés**; comentarios JSDoc y textos en **castellano**, abundantes y didácticos (el usuario aprende).
- **Naming**: componentes `foo-bar.component.ts` estilo Angular (selector `app-foo-bar`); servicios `foo.service.ts`; entidades `foo.entity.ts` (backend) e interfaces de modelos en `core/models/*.ts` (frontend). Endpoints en kebab-case (`/api/admin/users/:id/role`).
- **Errores backend**: excepciones Nest estándar (`UnauthorizedException`, `ConflictException`, `NotFoundException`, `ForbiddenException`, `BadRequestException` con mensaje). Sin shape de error custom — documentado en `04-api-contracts.md`.
- **Logging**: `Logger` de Nest (`new Logger(AuthController.name)`); logs de dominio (login fallido con email, reset solicitado) sin datos sensibles (nunca tokens ni hashes).
- **Configuración**: todo vía `.env` validado por Zod al arrancar; `.env.example` siempre actualizado; secretos jamás en código.
- **Commit/test**: cada tarea trae sus tests; los e2e cubren los flujos HTTP clave.

## 7 · Flujo de autenticación (end-to-end)

```mermaid
sequenceDiagram
    participant U as Usuario
    participant FE as Angular (store auth + interceptor)
    participant BE as NestJS (AuthModule)
    participant DB as PostgreSQL

    U->>FE: Credenciales en /login
    FE->>BE: POST /api/auth/login
    BE->>DB: verificar scrypt hash
    BE-->>FE: { user, accessToken, refreshToken, expiresIn }
    FE->>FE: guardar tokens en localStorage (dispatch loginSuccess)
    FE->>BE: GET /api/stats/sales/summary (Bearer access)
    BE-->>FE: 200 datos
    Note over FE: access expira → 401
    FE->>BE: POST /api/auth/token/refresh (refreshToken)
    BE->>DB: markRefreshTokenUsed (condicional)
    BE-->>FE: { accessToken, refreshToken } (rotación)
    FE->>BE: reintentar petición original
    U->>FE: Logout (dropdown)
    FE->>BE: POST /api/auth/token/revoke
    BE->>DB: revocar familia del refresh token
    FE->>FE: limpiar storage + redirigir /home
```

- El interceptor refresca **en cadena**: una única petición de refresh simultánea (buffer de 401s pendientes); si el refresh falla → logout automático.
- Guards: `authGuard` (requiere usuario en store; si hay refresh token válido, intenta `refresh` antes de decidir), `adminGuard` (rol admin). Rutas privadas bajo `ShellComponent` con sidebar.
