# T05 · TypeORM + módulo users: entidad, migración M0001, repositorios

## Objetivo
Conectar NestJS a PostgreSQL (TypeORM) y crear el módulo `users` completo: entidad, migración, repositorio abstracto con su implementación TypeORM y servicio, con el contrato ya cubriendo las necesidades futuras de auth (T08) y admin (T11).

## Contexto
- `specs/03-data-model.md` §2 (tabla `users` columna a columna), §3 (migraciones); `specs/02-architecture.md` §2 (dependencias), §5 (uso de `@nestjs/typeorm`); ADR-002 (capas + repos abstracto), ADR-005 (migraciones).
- **Depende de**: T02 (config base). Deja la infraestructura de datos que usan T06, T07, T08, T11, T12.

## Alcance
- **Incluye**: `TypeOrmModule.forRootAsync` en `app.module.ts`, `backend/data-source.ts` (CLI), scripts npm de migraciones, `users/user.entity.ts`, migración `M0001_create_users`, `users/users.repository.ts` (abstracto), `users/typeorm-users.repository.ts`, `users/users.service.ts`, `users/users.module.ts`, tests.
- **No incluye**: auth (T08), seed de usuarios (T12), endpoints HTTP (el módulo no expone controller).

## Requisitos
1. La app arranca solo si PostgreSQL está levantado (docker de T01) con `DATABASE_URL` del `.env`; `synchronize: false` siempre.
2. `npm run migration:run` aplica `M0001_create_users` creando la tabla `users` con las columnas e índices exactos de `specs/03-data-model.md` §2 (`id uuid PK default gen_random_uuid()`, `email varchar(255) UNIQUE NOT NULL`, `name varchar(100) NOT NULL`, `password_hash varchar(255) NULL`, `email_verified bool default false`, `is_active bool default true`, `roles text[] default '{user}'`, `created_at`, `updated_at`, `deleted_at NULL`); índice `users_deleted_at_idx`.
3. `npm run migration:revert` deshace la última migración.
4. `UsersRepository` (abstracto) define el contrato completo usado por el resto del proyecto:
   ```
   create(email, name, opts?): Promise<User>
   findById(id): Promise<User | null>
   findByEmail(email): Promise<User | null>
   findCredentials(email): Promise<{ user: User; passwordHash: string | null } | null>
   updatePasswordHash(id, passwordHash): Promise<void>
   updateRole(id, roles: Role[]): Promise<User | null>
   updateActive(id, isActive): Promise<User | null>
   softDelete(id): Promise<boolean>
   list({ page, pageSize, q }): Promise<{ items: User[]; total: number }>
   countByStatus(): Promise<{ total: number; active: number; admins: number }>
   ```
   `User` (tipo de dominio, sin `passwordHash`): `{ id, email, name, emailVerified, isActive, roles, createdAt? }`.
5. La implementación TypeORM registra un provider por interfaz (DI: `@Inject(USERS_REPOSITORY)` con token simbólico) — el resto del código dependerá **solo** del abstracto (SOLID).
6. `UsersService` normaliza el email (trim + NFC + lowercase) en toda creación/búsqueda y valida el invariante de roles (`user`|`admin`, al menos uno).
7. TypeORM excluye automáticamente los soft-deleted de `findByEmail`/`findById`/`list` (comportamiento por defecto de `@DeleteDateColumn`); `list` ordena por `created_at DESC` y filtra por `q` (ILIKE en email o name).
8. Todos los ficheros con comentarios doc en castellano explicando decisiones (por qué abstracto, por qué soft delete).

## Diseño
- **Ficheros**:
  - `backend/src/app.module.ts` — añade `TypeOrmModule.forRootAsync({ inject: [ConfigService], useFactory: (config) => ({ type: 'postgres', url: config.get('DATABASE_URL'), autoLoadEntities: true, synchronize: false, migrationsRun: false }) })`.
  - `backend/data-source.ts` — `DataSource` standalone (lee `.env`, `migrations: ['src/migrations/*.ts']`) para la CLI; exportado para seed (T12).
  - `backend/package.json` — scripts: `migration:generate`, `migration:run` (`typeorm migration:run -d data-source.ts`), `migration:revert`.
  - `backend/src/migrations/M0001_create_users.ts` — SQL según requisito 2 (uso de `queryRunner.query`).
  - `backend/src/users/user.entity.ts` — entidad con `@PrimaryGeneratedColumn('uuid')`, `@Column`, `@Index`, `@DeleteDateColumn`, `@UpdateDateColumn`, `@CreateDateColumn`.
  - `backend/src/users/users.repository.ts` — clase abstracta `UsersRepository` + token `USERS_REPOSITORY`.
  - `backend/src/users/typeorm-users.repository.ts` — extiende `Repository<UserEntity>` e `UsersRepository`; mapea entidad→dominio (nunca expone `passwordHash`).
  - `backend/src/users/users.service.ts`, `users.module.ts` — `TypeOrmModule.forFeature([UserEntity])` + provider `{ provide: USERS_REPOSITORY, useClass: TypeOrmUsersRepository }`, `UsersService` con el abstracto inyectado.
- **Errores y límites**: PostgreSQL caído → error claro de conexión al arrancar; email duplicado → la BD responde unique violation (T08 la traduce a 409); `list` con `pageSize > 50` se limita a 50.

## Criterios de aceptación
- Dado `docker compose up -d` + `npm run migration:run`, cuando se inspecciona la BD, entonces `users` existe con todas las columnas del requisito 2.
- Dado la app arrancada, cuando un test crea dos usuarios con el mismo email, entonces la BD rechaza el segundo.
- Dado un usuario con `deleted_at` fijado, cuando se busca por email/id o se lista, entonces no aparece.
- Dado `pageSize: 200`, cuando se llama `list`, entonces devuelven como máximo 50 items.

## Plan de pruebas
- **Unitarios** (`users.service.spec.ts`): normalización de email; invariante de roles; `list` limita `pageSize`. Repositorio abstracto mockeado.
- **Integración** (`test/users.repository.e2e-spec.ts`, se salta si no hay `DATABASE_URL`): `migration:run` previo; create/find/softDelete/list/countByStatus contra la BD real (schema de test o truncado entre casos); unique email.

## Riesgos y preguntas abiertas
- `gen_random_uuid()` nativo: PostgreSQL ≥13 lo incluye — imagen `postgres:18` OK.
- TypeORM y `text[]`: verificar mapeo (`array: true` + `type: 'text'`) según doc de TypeORM.

## Definición de hecho
- [ ] Migración M0001 aplicada y revertida con éxito (verificada).
- [ ] Unit + integración en verde; `npm run lint`, `npm run build`, CI en verde.
- [ ] Contrato abstracto + provider DI documentados en comentarios.
