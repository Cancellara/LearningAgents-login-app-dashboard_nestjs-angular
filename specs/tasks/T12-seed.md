# T12 · Seed idempotente: usuarios demo + datos de negocio deterministas

## Objetivo
Script de seed ejecutable con npm que crea los dos usuarios demo (admin y user) con hashes reales y 90–120 días de datos de negocio pseudoaleatorios **deterministas**, sin duplicar nada si se re-ejecuta.

## Contexto
- `specs/03-data-model.md` §4 (política de seed completa); ADR-005; supuestos A3/A7.
- **Depende de**: T07 (tablas de stats) y T08 (política de contraseñas + patrón de hash de `CredentialsService`).

## Alcance
- **Incluye**: `backend/src/seed/seed.ts`, script npm `seed`, PRNG determinista, exportación del helper de hash para reutilizarlo.
- **No incluye**: migraciones (ya existen T05/T06/T07/T10), datos por entorno (solo dev).

## Requisitos
1. `npm run seed` funciona contra la BD del `.env` con las migraciones aplicadas y termina con log resumen (usuarios creados, filas por tabla).
2. **Idempotente**: si `admin@demo.com` ya existe, no lo duplica ni lo modifica; lo mismo para `user@demo.com` y las tablas de stats (si `sales` ya tiene ≥ N filas de los últimos 120 días, no inserta más).
3. **Usuarios demo**: `admin@demo.com` / `Admin1234` (roles `['admin']`), `user@demo.com` / `User1234` (roles `['user']`), ambos activos, hashes scrypt idénticos a los de un registro real (mismo helper que `CredentialsService`).
4. **Datos deterministas**: PRNG con semilla fija (p.ej. mulberry32 con seed `42`) — dos seeds en máquinas distintas producen los mismos valores.
5. `sales`: 120 días, 4–7 filas/día, regiones del catálogo (`Norte|Sur|Este|Oeste|Centro`), productos (`Aurora|Bruma|Cielo|Marea|Rocío`), `amount` 20–500 €, `units` 1–50.
6. `user_activity`: 90 días, `occurred_at` único por día, tendencia creciente con ruido (`activeUsers` 30→150, `newUsers` 0–30, `sessions` 200–800).
7. `performance_metrics`: 90 días × 5 páginas (`/home`, `/login`, `/dashboard/ventas`, `/admin/usuarios`, `/perfil`), `avgLoadMs` 200–3500, `errorRate` 0–5 %, `uptime` 95–100 %.
8. Comentarios en castellano explicando la idempotencia y el determinismo.

## Diseño
- **Ficheros**:
  - `backend/src/auth/password.util.ts` — **extrae** el hash/verify scrypt de `CredentialsService` a un helper puro (mantiene `CredentialsService` delegando en él — refactor mínimo en T08; los tests de T08 siguen pasando).
  - `backend/src/seed/seed.ts` — crea `DataSource` desde `data-source.ts` (T05); comprueba existencia antes de cada bloque; inserts por lotes (`insert([...])`); log final con conteos.
  - `backend/package.json` — `"seed": "tsx src/seed/seed.ts"` (o `node --import tsx` según el runtime del scaffold; mantener ESM).
- **Errores y límites**: sin migraciones aplicadas → error claro con instrucción (`npm run migration:run`); BD ocupada por otra seed paralela → fuera de MVP (uso local único).

## Criterios de aceptación
- Dado BD migrada y vacía, cuando `npm run seed`, entonces existen 2 usuarios y ~600 ventas, 90 filas de actividad, 450 de rendimiento, con el log resumiendo.
- Dado seed ya ejecutada, cuando se re-ejecuta `npm run seed`, entonces no cambia ningún conteo (idempotente).
- Dado BD vacía, cuando se borra (drop schema) y se re-migra + re-seedea, entonces los datos son **idénticos** (determinismo — comparar un hash de tabla o valores concretos).
- Dado `admin@demo.com` + `Admin1234`, cuando `POST /api/auth/login`, entonces **200**.

## Plan de pruebas
- **Integración** (`test/seed.e2e-spec.ts`, BD): correr `seed()` dos veces contra la BD de test → conteos idempotentes; verificar usuarios demo válidos via `UsersRepository` (roles correctos) y login de admin (usa helper de hash).
- Determinismo: test compara las primeras N filas de `sales` tras dos seeds en BDs distintas (o tras truncate) — valores iguales.

## Riesgos y preguntas abiertas
- Ninguna significativa; el helper de hash compartido debe mantener compatibilidad con la verificación de login (los tests de T08 lo garantizan).

## Definición de hecho
- [ ] `npm run seed` idempotente verificado (2 ejecuciones, mismos conteos).
- [ ] Login de ambos usuarios demo funciona contra la API.
- [ ] Determinismo comprobado por test.
- [ ] CI en verde (lint/build); el test de seed corre local con BD.
