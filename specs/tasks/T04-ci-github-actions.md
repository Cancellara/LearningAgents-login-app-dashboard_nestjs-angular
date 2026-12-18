# T04 · CI: GitHub Actions (backend + frontend)

## Objetivo
Pipeline de GitHub Actions que ejecuta lint, tests y build de ambos proyectos en cada push y pull request.

## Contexto
- `specs/05-cross-cutting.md` §5 (pipeline y jobs concretos); ADR-015.
- **Depende de**: T02 y T03 (deben compilar y pasar sus tests; si no, esta tarea termina cuando ambos están en verde).

## Alcance
- **Incluye**: `.github/workflows/ci.yml` con dos jobs (backend, frontend), triggers `push` + `pull_request`, cache de npm.
- **No incluye**: jobs con PostgreSQL (e2e de BBDD se corren en local; nota en el workflow), despliegue, coverage gates.

## Requisitos
1. El workflow se dispara en push (cualquier rama) y pull request.
2. **Job backend** (`ubuntu-latest`, Node 22, `working-directory: backend`): `npm ci` → `npm run lint` → `npm test` → `npm run build`.
3. **Job frontend** (`ubuntu-latest`, Node 22, `working-directory: frontend`): `npm ci` → `npm run build` → `ng test --watch=false --browsers=ChromeHeadless` (script `test:ci` en package.json).
4. Los jobs corren en paralelo; el workflow falla si cualquiera falla.
5. Timeout de job: 10 minutos.
6. Comentario en el YAML (castellano) explicando cada paso.

## Diseño
- **Ficheros**: `.github/workflows/ci.yml`; `frontend/package.json` añade `"test:ci": "ng test --watch=false --browsers=ChromeHeadless"`.
- **Pasos estándar**: `actions/checkout@v4`, `actions/setup-node@v4` con `cache: npm` y `cache-dependency-path` por proyecto.
- **Límites**: los e2e que requieren PostgreSQL (`test:e2e` del backend) **no** corren en CI todavía; se dejan para ejecución local con un comentario que explica cómo activarlos en el futuro (service container de Postgres).

## Criterios de aceptación
- Dado un push a GitHub, cuando termina el workflow, entonces ambos jobs están en verde.
- Dado un cambio que rompe `npm run lint` del backend, cuando se pushea, entonces el job backend falla.

## Plan de pruebas
- Verificación real: primer push tras crear el archivo → todos los checks en verde.
- Si GitHub no está configurado aún (repo solo local), validar localmente con `act` o dejar el workflow listo y anotar el push como pendiente del usuario.

## Riesgos y preguntas abiertas
- ¿El usuario creará repo remoto? Si no, la CI queda lista pero sin ejecución real (anotar en el commit).

## Definición de hecho
- [ ] `ci.yml` + script `test:ci` añadidos.
- [ ] Checks en verde (o verificación local equivalente si no hay remoto).
- [ ] DoD de T02/T03 sigue en verde tras la integración.
