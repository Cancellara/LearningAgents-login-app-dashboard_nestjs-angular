# 03 · Modelo de datos

## 1 · Entidades y relaciones

Motor: **PostgreSQL** (docker, db `login_app`, user `login_app`, password en `.env`). TypeORM con migraciones (ADR-005). UUIDs (`uuid` PostgreSQL) como PK en todas las tablas.

```mermaid
erDiagram
    USERS ||--o{ REFRESH_TOKENS : "posesiona (family)"
    USERS ||--o{ PASSWORD_RESET_TOKENS : "solicita"

    USERS {
        uuid id PK
        varchar email UK "unique + lower"
        varchar name
        varchar password_hash "nullable: sin credencial"
        boolean email_verified "default false (A8)"
        boolean is_active "default true"
        text roles "text[] {user|admin}"
        timestamptz created_at
        timestamptz updated_at
        timestamptz deleted_at "soft delete (ADR-014)"
    }
    REFRESH_TOKENS {
        uuid id PK "id del token (jti)"
        uuid user_id FK
        uuid family_id "grupo de rotación"
        timestamptz created_at
        timestamptz used_at "nullable, uso único"
        timestamptz family_expires_at "vida absoluta de la familia"
        jsonb claims "claims emitidos"
        boolean revoked "default false"
    }
    PASSWORD_RESET_TOKENS {
        uuid id PK
        uuid user_id FK
        char token_hash "sha256 hex (64)"
        timestamptz expires_at "created + 30 min"
        timestamptz used_at "nullable, uso único"
        timestamptz created_at
    }
    SALES {
        uuid id PK
        date sold_at "índice"
        varchar region "Norte|Sur|Este|Oeste|Centro"
        varchar product "Aurora|Bruma|Cielo|Marea|Rocío"
        numeric amount "10,2 (€)"
        int units
    }
    USER_ACTIVITY {
        uuid id PK
        date occurred_at "índice + unique (1 fila/día)"
        int active_users
        int new_users
        int sessions
    }
    PERFORMANCE_METRICS {
        uuid id PK
        date measured_at "índice"
        varchar page "ruta virtual medida"
        int avg_load_ms
        numeric error_rate "5,2 (%)"
        numeric uptime "5,2 (%)"
    }
```

## 2 · Detalle de columnas y restricciones

### `users` (entidad `User`, módulo users)

| Columna | Tipo | Restricciones |
|---|---|---|
| `id` | uuid PK | `gen_random_uuid()` (pgcrypto/pg16+ nativo) |
| `email` | varchar(255) | UNIQUE, NOT NULL, siempre lowercase + trim (normalización en repositorio) |
| `name` | varchar(100) | NOT NULL, 2–100 chars |
| `password_hash` | varchar(255) | NULL permitido (futuras cuentas sin password); formato scrypt de `@nestjs/authentication` |
| `email_verified` | boolean | default `false` (A8) |
| `is_active` | boolean | default `true`; `false` bloquea login y valida token (ADR-014) |
| `roles` | text[] | default `{user}`; valores válidos `user`, `admin` (invariante: al menos uno) |
| `created_at` / `updated_at` | timestamptz | default now / auto-update |
| `deleted_at` | timestamptz | NULL; `@DeleteDateColumn()` |

**Índices**: `users_email_key` (unique), `users_deleted_at_idx`. Consulta habitual: `findByEmail` (login) → cubierto por el unique.

### `refresh_tokens` (entidad `RefreshTokenRecord`, auth)

Columna por columna del `RefreshTokenRecord` de `@nestjs/authentication` (ADR-004):

| Columna | Tipo | Notas |
|---|---|---|
| `id` | uuid PK | identificador del refresh token emitido |
| `user_id` | uuid FK → users(id) ON DELETE CASCADE | |
| `family_id` | uuid | agrupa la rotación desde el login original |
| `created_at` | timestamptz | |
| `used_at` | timestamptz NULL | `markRefreshTokenUsed` hace `UPDATE ... WHERE used_at IS NULL` (solo gana una renovación concurrente) |
| `family_expires_at` | timestamptz | vida absoluta de la familia (limpieza oportunista en `save`) |
| `claims` | jsonb NULL | claims reemitidos en la rotación |
| `revoked` | boolean default false | `revokeRefreshTokenFamily` marca toda la familia |

**Índices**: `refresh_tokens_family_id_idx`, `refresh_tokens_user_id_idx`, `refresh_tokens_family_expires_at_idx`.

### `password_reset_tokens` (auth)

| Columna | Tipo | Notas |
|---|---|---|
| `id` | uuid PK | |
| `user_id` | uuid FK → users(id) ON DELETE CASCADE | |
| `token_hash` | char(64) | **sha256 del token plano** — nunca se guarda el token en claro |
| `expires_at` | timestamptz | created + 30 min |
| `used_at` | timestamptz NULL | uso único |
| `created_at` | timestamptz | |

**Índices**: unique `password_reset_tokens_token_hash_key`. Limpieza oportunista: al insertar, `DELETE WHERE expires_at < now()`.

### `sales` (stats/sales) — dashboard Ventas + home

| Columna | Tipo |
|---|---|
| `id` | uuid PK |
| `sold_at` | date (rango: últimos 120 días desde la seed) |
| `region` | varchar(20) — `Norte` `Sur` `Este` `Oeste` `Centro` |
| `product` | varchar(50) — `Aurora` `Bruma` `Cielo` `Marea` `Rocío` |
| `amount` | numeric(10,2) (€ por venta) |
| `units` | int (1–50) |

**Índices**: `sales_sold_at_idx`, `sales_region_idx`, `sales_product_idx`. ~600 filas sembradas (≈5/día).

### `user_activity` (stats/activity) — dashboard Usuarios + admin + home

| Columna | Tipo |
|---|---|
| `id` | uuid PK |
| `occurred_at` | date **UNIQUE** (una fila por día; 90 días sembrados) |
| `active_users` | int |
| `new_users` | int (0–30) |
| `sessions` | int |

**Índices**: `user_activity_occurred_at_key` (unique).

### `performance_metrics` (stats/performance) — dashboard Rendimiento

| Columna | Tipo |
|---|---|
| `id` | uuid PK |
| `measured_at` | date |
| `page` | varchar(60) — `/home` `/login` `/dashboard/ventas` `/admin/usuarios` `/perfil` |
| `avg_load_ms` | int (200–3500) |
| `error_rate` | numeric(5,2) (0–5 %) |
| `uptime` | numeric(5,2) (95–100 %) |

**Índices**: `performance_measured_at_idx`, `performance_page_idx`. 90 días × 5 páginas = 450 filas.

## 3 · Migraciones (estrategia)

- Ubicación: `backend/src/migrations/*.ts`; CLI de TypeORM con `data-source.ts` en la raíz del backend. Scripts npm: `migration:generate`, `migration:run`, `migration:revert`.
- **M0001_create_users**: tabla `users`.
- **M0002_create_refresh_tokens**: tabla `refresh_tokens` (requiere `users`).
- **M0003_create_password_reset_tokens**.
- **M0004_create_stats_tables**: `sales`, `user_activity`, `performance_metrics`.
- Nunca `synchronize: true` (ADR-005). En dev el arranque **no** corre migraciones automáticamente: paso manual documentado (orden determinista para el aprendizaje).

## 4 · Seed (idempotente)

`backend/src/seed/seed.ts` con DataSource propio. **Re-ejecutable**: si ya existe `admin@demo.com`, no duplica nada.

1. **Usuarios demo**: `admin@demo.com` (roles `{admin}`, pass `Admin1234`) y `user@demo.com` (roles `{user}`, pass `User1234`) — hashes scrypt reales. Documentados en README.
2. **Ventas**: últimos 120 días, 4–7 ventas/día, regiones y productos al azar determinista (PRNG con semilla fija para resultados reproducibles).
3. **Actividad**: 90 días crecientes con ruido (para gráficos con tendencia).
4. **Rendimiento**: 90 días × 5 páginas.

## 5 · Rendimiento, retención y datos sensibles

- **Volumen**: < 2.000 filas totales; cualquier consulta indexada es O(ms). Las agregaciones de dashboards se hacen con `QueryBuilder` (GROUP BY día/región/página) — suficiente sin caché.
- **Retención**: `refresh_tokens` se limpia oportunamente (familias expiradas); `password_reset_tokens` expiran solas y se purgan al insertar nuevas. No se borran datos de negocio (proyecto de aprendizaje).
- **Datos sensibles**: contraseñas con scrypt (nunca en claro); tokens de reset solo hasheados (sha256); el email se normaliza. RGPD básico: soft delete en users permite "olvido" reversible (A10).
- **Consistencia**: ACID single-node; transacciones solo donde importan (`markRefreshTokenUsed` condicional, revocación de familia).
