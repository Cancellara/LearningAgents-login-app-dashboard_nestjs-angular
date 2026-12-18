# Informe de testeo · T01 · Base del monorepo

> Fecha: 18/12/2026 · Espec: `specs/tasks/T01-base-monorepo.md` · Implementación: `implementation/T01-base-monorepo.md` · Commits: `7ec8e96` (impl) + corrección H1 pendiente de commit del usuario

## Estado global: **APROBADO** (2.ª auditoría)

Re-auditoría tras la corrección del hallazgo H1. La primera auditoría **RECHAZÓ** la tarea por un defecto en `.gitignore` (6 patrones rotos por comentarios inline; `backend/tsconfig.build.tsbuildinfo` trackeado por error). La corrección aplicada por `imp-spec` resuelve el 100% de los hallazgos: los 6 patrones ahora matchean sus reglas y el fichero de build ya no está trackeado. La infraestructura Docker se mantiene impecable. Todo el DoD de la spec queda verificado.

## 1 · Tests automatizados ejecutados

| Comando | Resultado | Salida relevante |
|---|---|---|
| `docker compose config --quiet` | ✅ | YAML válido (exit 0) |
| `docker compose ps` | ✅ | `login-app-postgres` · `postgres:18-alpine` · `Up (healthy)` · `0.0.0.0:5432->5432` |
| `docker inspect --format="{{.State.Health.Status}}" login-app-postgres` | ✅ | `healthy` |
| `docker compose exec postgres psql -U login_app -d login_app -c "SELECT current_database(), current_user;"` | ✅ | `login_app` / `login_app` |
| `git ls-files -ci --exclude-from=.gitignore` | ✅ | `count=0` — ningún fichero trackeado está ignorado |
| `git check-ignore -v <6 rutas de prueba>` | ✅ | matchean: `*.tsbuildinfo`, `.angular/`, `logs/`, `var/mail/`, `__screenshots__/`, `.history/` (líneas 35, 26, 44, 55, 38, 70) |
| `git check-ignore backend/.env.example` | ✅ | exit 1 — los `.example` NO se ignoran (correcto según spec) |
| `git ls-files \| findstr tsbuildinfo` | ✅ | `ts_tracked=0` — el fichero de build ya no está en el índice |
| `git ls-files specs` | ✅ | 31 ficheros de especificaciones trackeados |
| `git status --short` | ✅ | solo cambios legítimos del flujo (`.gitignore` modificado, `tsbuildinfo` staged-eliminado, informe actualizado, `testing/` nuevo) — sin artefactos |

## 2 · Verificación manual de criterios de aceptación

### Criterio 1 — Docker healthy + psql en login_app
- **Estado**: OK
- **Evidencia**: `Up (healthy)` + `current_database=login_app`, `current_user=login_app` + healthcheck según spec (compose líneas 51-54: `pg_isready`, `interval: 5s`, `retries: 10`).

### Criterio 2 — git status sin node_modules/, dist/ ni .env
- **Estado**: OK
- **Evidencia**: `git status --short` no contiene ninguna de esas rutas; `git ls-files -ci --exclude-from=.gitignore` → 0.

### Criterio 3 — commit inicial con ficheros de raíz + specs/
- **Estado**: OK
- **Evidencia**: `git log --oneline` → `659ef5f` → `831a48b` → `7ec8e96`; `specs_tracked=31`.

### Requisito 3 — .gitignore cubre node_modules/, dist/, build/, coverage/, .env (excepto .example), *.tsbuildinfo, .angular/, logs/, .DS_Store, Thumbs.db
- **Estado**: OK *(antes NO OK — corregido, ver H1)*
- **Evidencia**: los 6 patrones antes rotos matchean vía `git check-ignore -v`; `ts_tracked=0`.

## 3 · Validación del informe /implementation

| Sección | ¿Presente? | Observaciones |
|---|---|---|
| 1. Qué se ha logrado | ✅ | fiel a lo verificado |
| 2. Comandos bash | ✅ | reproducibles: ✅ |
| 3. Ficheros creados | ✅ | existen: ✅ |
| 4. Ficheros modificados | ✅ | coherentes: ✅ |
| 5. Migraciones/scripts | ✅ | "ninguna todavía" correcto |
| 6. Decisiones | ✅ | coherentes con spec: ✅ |
| 7. Cómo verificarlo | ✅ | comandos copiables |
| 8. Aprendizajes clave | ✅ | didáctico: ✅ |
| + Corrección post-auditoría H1 | ✅ | añade la traza de la corrección con verificación — excelente trazabilidad |

## 4 · Hallazgos y observaciones

- **H1 (crítico) — RESUELTO**: patrones `.gitignore` rotos por comentarios inline + `tsbuildinfo` trackeado. Corregido y verificado (check-ignore con las 6 rutas, `git rm --cached` ejecutado).
- **H2 (menor) — Resuelto (decisión del usuario)**: `implementation/T01-base-monorepo.pdf` es **entregable versionado** (el usuario lo genera y lo incluye). Los futuros informes de `implementation/` y `testing/` incluirán sus PDFs como parte del entregable del proyecto.
- **H3 (informativo) — Pendiente**: `teams_database` sigue detenido (decisión del usuario para liberar 5432). Reversible con `docker start teams_database`.
- **Pendiente de commit**: los cambios de la corrección (`.gitignore`, des-trackeo del `.tsbuildinfo`, informe actualizado) están en el working tree/staging — el usuario hará `git add .` + `commit` + `push` según el flujo acordado.

### Buenas prácticas observadas
- Healthcheck `pg_isready` con interval/timeout/retries completos.
- El informe de implementación incorporó la corrección con su evidencia (trazabilidad completa del ciclo implementar → auditar → corregir → re-auditar).

## 6 · Comandos reproducibles

```powershell
# Infraestructura
docker compose config --quiet; docker compose ps
docker inspect --format="{{.State.Health.Status}}" login-app-postgres
docker compose exec postgres psql -U login_app -d login_app -c "SELECT current_database(), current_user;"

# Git y .gitignore (verificación completa)
git status --short
git ls-files -ci --exclude-from=.gitignore            # debe salir vacío (0)
git check-ignore -v backend/tsconfig.build.tsbuildinfo "frontend/.angular/cache/x" "logs/data.bin" "var/mail/x" "__screenshots__/x.png" ".history/x.md"
git check-ignore backend/.env.example; echo "exit=$LASTEXITCODE"   # 1 = correcto
git ls-files | findstr tsbuildinfo                    # debe salir vacío
git ls-files specs | Measure-Object                   # 31 ficheros
```
