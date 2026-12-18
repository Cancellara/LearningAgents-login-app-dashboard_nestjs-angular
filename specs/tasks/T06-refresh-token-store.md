# T06 · refresh_tokens + TypeOrmRefreshTokenStore (migración M0002)

## Objetivo
Persistir los refresh tokens de `@nestjs/authentication` en PostgreSQL: tabla, migración e implementación de la interfaz `RefreshTokenStore` con TypeORM, verificada de forma aislada (la integración en `AuthModule` la hace T08).

## Contexto
- `specs/03-data-model.md` §2 (tabla `refresh_tokens`); ADR-004 (store persistente); doc oficial `rest-api-jwt-authentication` (patrón `DrizzleRefreshTokenStore` — aquí replicado con TypeORM).
- **Depende de**: T05 (infraestructura TypeORM + patrón de módulo). T08 integrará el store en `AuthModule`.

## Alcance
- **Incluye**: migración `M0002_create_refresh_tokens`, `auth/refresh-token.entity.ts`, `auth/typeorm-refresh-token.store.ts` (implementa `RefreshTokenStore`), tests unitarios del store con `AuthenticationStorage` simulado.
- **No incluye**: registro del store en `AuthModule` (T08), endpoints (T08), `password_reset_tokens` (T10).

## Requisitos
1. La tabla `refresh_tokens` tiene las columnas exactas de `specs/03-data-model.md` §2: `id uuid PK`, `user_id uuid FK→users(id) ON DELETE CASCADE`, `family_id uuid`, `created_at timestamptz`, `used_at timestamptz NULL`, `family_expires_at timestamptz`, `claims jsonb NULL`, `revoked bool default false`; índices en `family_id`, `user_id`, `family_expires_at`.
2. `TypeOrmRefreshTokenStore implements RefreshTokenStore` con los métodos de la interfaz:
   ```
   getRefreshToken(id): Promise<RefreshTokenRecord | undefined>
   saveRefreshToken(record: RefreshTokenRecord): Promise<void>
   markRefreshTokenUsed(id, at): Promise<boolean>       // UPDATE ... WHERE id AND used_at IS NULL
   revokeRefreshTokenFamily(familyId): Promise<void>
   isRefreshTokenFamilyRevoked(familyId): Promise<boolean>
   revokeUserRefreshTokens(userId): Promise<void>
   ```
3. Se registra en `AuthenticationStorage` desde el constructor (`storage.registerSource({ refreshTokens: this })`) — listo para cuando T08 lo añada a providers.
4. `markRefreshTokenUsed` es **condicional**: de dos llamadas concurrentes con el mismo token, exactamente una devuelve `true`.
5. `revokeRefreshTokenFamily` marca `revoked = true` a toda la familia; `isRefreshTokenFamilyRevoked` responde según cualquier miembro revocado.
6. `saveRefreshToken` limpia oportunamente las familias expiradas (`family_expires_at <= now`).
7. Comentarios en castellano explicando por qué existe cada método y el peligro del reuso de tokens.

## Diseño
- **Ficheros**:
  - `backend/src/migrations/M0002_create_refresh_tokens.ts` — SQL del requisito 1.
  - `backend/src/auth/refresh-token.entity.ts` — entidad con las columnas; `claims` como `jsonb` (nullable).
  - `backend/src/auth/typeorm-refresh-token.store.ts` — `@Injectable()`; usa `Repository<RefreshTokenEntity>` vía `TypeOrmModule.forFeature`; cierre oportunista del requisito 6 en `save`.
- **Errores y límites**: `getRefreshToken` de un id inexistente → `undefined` (no excepción); familia inexistente en `revoke` → no-op.

## Criterios de aceptación
- Dado un `RefreshTokenRecord` guardado, cuando `getRefreshToken(id)`, entonces devuelve el registro con `usedAt: undefined`.
- Dado el mismo token usado dos veces (dos `markRefreshTokenUsed`), entonces la primera devuelve `true` y la segunda `false`.
- Dado una familia con un miembro revocado, cuando `isRefreshTokenFamilyRevoked(familyId)`, entonces `true`.
- Dado `revokeUserRefreshTokens(userId)`, cuando se listan sus tokens, entonces todos tienen `revoked = true`.

## Plan de pruebas
- **Unitarios** (`typeorm-refresh-token.store.spec.ts`): repositorio TypeORM mockeado; se verifican las llamadas y el WHERE condicional de `markRefreshTokenUsed` (el test valida que la condición `used_at IS NULL` está presente).
- **Integración** (`test/refresh-token-store.e2e-spec.ts`, con BD): roundtrip save/get; doble uso concurrente (dos `await` en paralelo → un solo `true`); revocación de familia; limpieza de expirados (insertar una familia con `family_expires_at` pasada y comprobar que `save` la borra).

## Riesgos y preguntas abiertas
- La forma exacta del `RefreshTokenRecord` (nombres de campos) se toma de los tipos exportados de `@nestjs/authentication` en el momento de implementar — si difieren de `specs/03-data-model.md`, actualizar la spec de datos con nota en `01-decisions.md`.

## Definición de hecho
- [ ] Migración M0002 aplicada.
- [ ] Store implementa la interfaz completa (sin `any`).
- [ ] Unit + integración en verde; lint/build/CI verdes.
