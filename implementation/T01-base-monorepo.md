# Informe de implementación · T01 · Base del monorepo

> Fecha: 18/12/2026 · Espec: `specs/tasks/T01-base-monorepo.md`

## 1 · Qué se ha logrado

La raíz del proyecto está lista para el desarrollo: PostgreSQL 18 corre en Docker (`login-app-postgres`, estado **healthy**) accesible en `localhost:5432` con base de datos `login_app`, usuario `login_app` y contraseña `login_app_dev`. El `docker-compose.yml` tiene healthcheck con `pg_isready` (el backend podrá esperar a que la BD esté lista antes de migrar) y volumen nombrado persistente. El `.gitignore` raíz fue completado con la regla `logs/` que faltaba respecto a la spec, y el `README.md` se reescribió como stub en castellano con la estructura prevista del monorepo. El repositorio git ya estaba inicializado y limpio (lo hizo el usuario antes de esta tarea, con 2 commits), por lo que ese requisito quedó cubierto sin trabajo adicional.

## 2 · Comandos bash ejecutados

| Comando | Para qué | Resultado |
|---|---|---|
| `docker --version; docker compose version` | Verificar supuesto A4 (Docker disponible) | Docker 29.8.2, Compose v5.6.0 ✅ |
| `docker compose up -d` (1.º intento) | Arrancar PostgreSQL | ❌ Error: `port 5432 already allocated` — la imagen se descargó pero el contenedor no arrancó |
| `docker ps -a --format ...; netstat -ano \| findstr :5432` | Diagnosticar quién ocupa el puerto | Contenedor `teams_database` (postgres:16.2) de otro proyecto tuyo ocupando 5432 |
| `docker stop teams_database` | Liberar el 5432 (tu decisión) | `teams_database` detenido (reversible con `docker start teams_database`) |
| `docker compose up -d` (2.º intento) | Arrancar nuestro contenedor | Arrancó pero se detuvo: ❌ la imagen 18 rechaza el mount `/var/lib/postgresql/data` |
| `docker logs login-app-postgres` | Diagnosticar el fallo | La imagen 18+ exige mount en `/var/lib/postgresql` (cambio oficial de la imagen) |
| `docker compose down -v; docker compose up -d` | Aplicar la corrección aprobada (mount nuevo) + prueba de idempotencia | ✅ Contenedor `Up (healthy)` en ~12 s, volumen recreado |
| `docker compose ps; docker compose exec postgres psql -U login_app -d login_app -c "SELECT 1"` | Verificar estado + conexión | `healthy` + `SELECT 1` → `1` ✅ |
| `git log --oneline; git status --short` | Verificar criterios de git | 2 commits existentes; status limpio (solo ficheros nuevos de T01, sin artefactos) ✅ |

## 3 · Ficheros creados

| Ruta | Contiene | Por qué existe |
|---|---|---|
| `docker-compose.yml` | Servicio `postgres` (imagen `postgres:18-alpine`, credenciales dev, puerto 5432, healthcheck `pg_isready`, volumen `login_app_pgdata`) con comentarios didácticos en castellano | Requisito 1-2 de la spec: infraestructura de la BD. El healthcheck permitirá que T05 (migraciones) espere a que la BD esté lista |
| `implementation/T01-base-monorepo.md` | Este informe | Proceso del proyecto: un informe didáctico por tarea |

## 4 · Ficheros modificados

| Ruta | Qué cambió | Por qué |
|---|---|---|
| `.gitignore` | Añadida la línea `logs/` (directorio de logs en ejecución) | Requisito 3 de la spec lo pedía explícitamente y faltaba respecto al `.gitignore` ya existente |
| `README.md` | Reescritura completa: descripción del proyecto real (gráficos, auth JWT, roles, dashboards), tabla de stack, estructura prevista, enlaces a `specs/` y a los 3 agentes del proyecto | Requisito 5: el README anterior describía el esqueleto antiguo (app de ejemplo con usuarios en memoria), que no es el proyecto |
| `specs/tasks/T01-base-monorepo.md` | La línea del Diseño que definía el mount ahora dice `login_app_pgdata:/var/lib/postgresql` con nota de por qué | Corrección aprobada por ti: la imagen postgres 18+ no admite el mount clásico |
| `specs/tasks/INDEX.md` | Estado de T01: `pendiente` → `hecho` | Flujo del proyecto |

## 5 · Migraciones / seeds / scripts

- **Ninguna todavía** — las migraciones llegan con T05 (`M0001_create_users`). Esta tarea solo prepara la infraestructura.
- El único artefacto de infra es el **volumen Docker** `login_app_pgdata`: se creó con la estructura nueva de PG 18 tras `down -v`. Se puede inspeccionar con `docker volume inspect login-app-dashboard_nestjs-angular_login_app_pgdata`.

## 6 · Decisiones de implementación

1. **Git no se tocó**: la spec pedía `git init` + commit inicial, pero tú ya lo habías hecho (commits `659ef5f` y `831a48b`, con la limpieza de artefactos). Los ficheros nuevos de T01 quedan sin commitear para que tú versiones cuando quieras.
2. **Puerto 5432 (preguntado y decidido)**: el contenedor `teams_database` de tu otro proyecto ocupaba el 5432. Elegiste **pararlo** (`docker stop teams_database`), así que el nuestro usa 5432 como dictan las specs. Si algún día quieres tener ambos a la vez, arranca el nuestro con el puerto cambiado a 5433 y ajusta el `DATABASE_URL` del backend.
3. **Mount del volumen PG 18 (preguntado y decidido)**: la imagen `postgres:18-alpine` cambió oficialmente la ruta de datos (ahora `/var/lib/postgresql`, con subdirectorios por versión). Elegiste la configuración recomendada para 18+ en lugar de bajar a `postgres:17`. El cambio es 1 línea en el compose + nota en la spec T01.
4. **Supuesto A4 confirmado** (Docker disponible): no hubo que actualizar `specs/00-assumptions.md`.

## 7 · Cómo verificarlo manualmente

```bash
docker compose ps          # debe mostrar: login-app-postgres  Up ... (healthy)
docker compose exec postgres psql -U login_app -d login_app -c "SELECT 1;"
# debe responder:
#  smoke
# -------
#      1
# (1 row)
```

Prueba de idempotencia (⚠️ destructiva: borra datos de la BD):

```bash
docker compose down -v && docker compose up -d && docker compose ps   # healthy de nuevo
```

Reactivar tu otro proyecto si lo necesitas: `docker start teams_database` (pero entonces no podrá estar nuestro 5432 publicado a la vez).

## 8 · Aprendizajes clave (didáctico)

1. **¿Qué es `docker-compose.yml` y por qué se versiona?** Es la definición declarativa de tu infraestructura local. Al ser un fichero del repo, cualquier persona (o máquina de CI) reproduce la misma BD con un solo comando: eso es "infraestructura como código". La sintaxis `healthcheck: test: ["CMD-SHELL", "pg_isready ..."]` le dice a Docker cómo saber si el servicio está *realmente* listo (no solo que el proceso vive) — por eso `docker compose ps` muestra `healthy`.
2. **Volumen nombrado vs. `down -v`**: `docker compose down` detiene y borra el contenedor pero **conserva** el volumen (tus datos). `down -v` además borra el volumen (destructivo). Es la misma separación que habrá entre "parar la app" y "borrar la base de datos".
3. **Las imágenes Docker cambian entre versiones mayores**: `postgres:18` introdujo una nueva estructura de directorios (datos por versión bajo `/var/lib/postgresql`) para hacer los upgrades de versión más seguros con `pg_upgrade --link`. Por eso el mount clásico `/var/lib/postgresql/data` ya no vale con 18+. Lección: al fijar una imagen concreta (`postgres:18-alpine`, no `postgres:alpine`), el comportamiento es reproducible, y cuando una herramienta cambia, su error te dice exactamente cómo adaptarte.
4. **Diagnóstico ordenado de infra**: primero ver *quién* ocupa el recurso (`docker ps -a`, `netstat`), luego los *logs* del contenedor (`docker logs`) — casi siempre el mensaje de error contiene la solución documentada (en este caso, enlazaba al PR de la imagen oficial).
5. **`pg_isready`**: la herramienta estándar de PostgreSQL para sondear disponibilidad. Devuelve 0 cuando la BD acepta conexiones; es lo que usan los healthchecks de Docker y lo que usará el backend de T05 para saber si puede correr migraciones.

---

## Corrección post-auditoría · H1 (18/12/2026)

La auditoría (`testing/T01-base-monorepo.md`) rechazó la tarea por un defecto en `.gitignore`: **los comentarios con `#` solo son válidos si inician la línea** — un `#` en mitad de la línea pasa a formar parte del patrón, así que 6 patrones estaban rotos (`.angular/`, `*.tsbuildinfo`, `__screenshots__/`, `logs/`, `var/mail/`, `.history/`) y `backend/tsconfig.build.tsbuildinfo` había quedado trackeado (la limpieza `git rm --cached .` + `git add .` lo re-añadió porque el patrón no matcheaba).

### Qué se hizo

1. `.gitignore`: los 6 comentarios inline se movieron a su propia línea, dejando los patrones limpios (`.angular/`, `*.tsbuildinfo`, `__screenshots__/`, `logs/`, `var/mail/`, `.history/`).
2. `git rm --cached backend/tsconfig.build.tsbuildinfo` — des-trackeado el fichero de build (queda staged para tu commit; el fichero sigue en disco).

### Verificación (todas en verde)

| Comando | Resultado |
|---|---|
| `git check-ignore -v backend/tsconfig.build.tsbuildinfo "frontend/.angular/cache/x" "logs/data.bin" "var/mail/x" "__screenshots__/x.png" ".history/x.md"` | ✅ los 6 matchean sus reglas (`*.tsbuildinfo`, `.angular/`, `logs/`, `var/mail/`, `__screenshots__/`, `.history/`) |
| `git ls-files -ci --exclude-from=.gitignore` | ✅ 0 ficheros trackeados-ignorados |
| `git ls-files \| findstr tsbuildinfo` | ✅ 0 resultados |

### Aprendizaje adicional

Cuando el patrón no matchea, `git add .` **re-añade** lo que la limpieza había quitado: la verificación (`git check-ignore -v`) debe hacerse **después** de cada cambio en `.gitignore`, no confiar en que "se ve bien". Los comentarios en `.gitignore` siempre en su propia línea.
