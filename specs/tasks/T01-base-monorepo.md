# T01 · Base del monorepo: limpieza, git, docker-compose

## Objetivo
Preparar la raíz del proyecto: repositorio git inicializado, `docker-compose.yml` con PostgreSQL, `.gitignore` y README provisional, dejando la estructura lista para T02/T03.

## Contexto
- `specs/02-architecture.md` §4 (estructura de carpetas) y `specs/03-data-model.md` §1 (conexión PostgreSQL).
- ADR-001 (esqueleto desechable), ADR-005 (docker-compose), A10-A12 (supuestos).
- Sin dependencias de tareas previas.

## Alcance
- **Incluye**: `.gitignore` raíz completo, `docker-compose.yml` (PostgreSQL + volumen + healthcheck), `git init` + commit inicial, README raíz provisional (stub), verificación de arranque de la BBDD.
- **No incluye**: limpiar `backend/src` ni `frontend/src` (lo hacen T02/T03), CI (T04), migraciones (T05+), borrar `node_modules` existentes (se conservan).

## Requisitos
1. `docker compose up -d` arranca un contenedor `login-app-postgres` con imagen `postgres:18-alpine`, saludable en <30 s, persistiendo datos en un volumen nombrado.
2. PostgreSQL accesible en `localhost:5432` con base de datos `login_app`, usuario `login_app` y contraseña `login_app_dev`.
3. `.gitignore` raíz cubre: `node_modules/`, `dist/`, `build/`, `coverage/`, `.env`, `*.env` (excepto `*.example`), `*.tsbuildinfo`, `.angular/`, `logs/`, `.DS_Store`, `Thumbs.db`.
4. `git init` crea el repo; el primer commit incluye los ficheros actuales excluyendo los ignorados.
5. El README raíz queda como stub en castellano con la estructura prevista y enlace a `specs/`.

## Diseño
- **Ficheros creados/modificados**:
  - `/docker-compose.yml` (raíz) — servicio `postgres`: `image: postgres:18-alpine`, `environment` (POSTGRES_USER `login_app`, POSTGRES_PASSWORD `login_app_dev`, POSTGRES_DB `login_app`), `ports: 5432:5432`, `volumes: login_app_pgdata:/var/lib/postgresql` *(ajustado durante la implementación: la imagen postgres 18+ ya no admite el mount clásico `/var/lib/postgresql/data`; ver `implementation/T01-base-monorepo.md`)*, `healthcheck: pg_isready -U login_app -d login_app` con `interval: 5s`, `retries: 10`.
  - `/.gitignore` (raíz) — según requisito 3. Los `.gitignore` específicos de backend/frontend se heredan de este.
  - `/README.md` (raíz) — reemplazo del actual (en castellano): título, stack previsto, estructura de carpetas prevista, enlace a `specs/tasks/INDEX.md`, nota «guía de arranque completa llegará en T23».
- **Comandos de verificación**: `docker compose up -d && docker compose ps` (estado `healthy`); `docker compose exec postgres psql -U login_app -d login_app -c "SELECT 1"` responde `1`.
- **Caso límite**: puerto 5432 ocupado → documentar en el stub del README cómo cambiar el mapeo (`"5433:5432"`) y ajustar el `.env` del backend.

## Criterios de aceptación
- Dado Docker arrancado, cuando se ejecuta `docker compose up -d`, entonces el contenedor queda `healthy` y `psql` responde dentro de la BBDD `login_app`.
- Dado el repo inicializado, cuando se ejecuta `git status`, entonces no aparece ningún `node_modules/`, `dist/` ni `.env`.
- Dado `git log`, cuando termina la tarea, entonces existe al menos un commit inicial con los ficheros de raíz + `specs/`.

## Plan de pruebas
- Manual (verificación de los criterios anteriores).
- `docker compose down -v && docker compose up -d` destruye y recrea la BBDD sin errores (destructivo solo con `-v`, documentado).

## Riesgos y preguntas abiertas
- Si Docker Desktop no está instalado (supuesto A4 falso): sustituir por PostgreSQL como servicio de Windows y anotarlo en `specs/00-assumptions.md`.

## Definición de hecho
- [ ] `docker-compose.yml`, `.gitignore`, README stub creados.
- [ ] Contenedor healthy y conexión psql verificada.
- [ ] `git init` + primer commit.
- [ ] `specs/00-assumptions.md` actualizado si A4 resultó falso.
