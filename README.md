# Login App Dashboard — NestJS + Angular + PostgreSQL

Proyecto full-stack de **aprendizaje**: una app con home público (pizarra de 4 gráficos), autenticación con JWT (login/registro/recuperación de contraseña, roles `user`/`admin`) y zona privada con dashboards accesibles desde un menú lateral.

> ⚠️ **Este README es un stub provisional** (creado en la tarea T01). La guía completa de arranque, credenciales demo y troubleshooting llegarán con la tarea **T23 · Documentación final**.

## Stack

| Capa | Tecnología |
|---|---|
| Backend | [NestJS 12](https://docs.nestjs.com) en `/backend` · autenticación con `@nestjs/authentication` (JWT access + refresh) |
| Base de datos | [PostgreSQL](https://www.postgresql.org) en Docker (`docker-compose.yml`) · ORM [TypeORM](https://typeorm.io) con migraciones |
| Frontend | [Angular 22](https://angular.dev) en `/frontend` · [Tailwind CSS 4](https://tailwindcss.com) · [NgRx](https://ngrx.io) · [Chart.js + ng2-charts](https://valor-software.com/ng2-charts/) · Font Awesome Free |

## Estructura prevista

```
login-app-dashboard_nestjs-angular/
├── backend/           # API NestJS (puerto 3000, prefijo /api)
├── frontend/          # SPA Angular (puerto 4200, proxy /api → :3000)
├── specs/             # Especificaciones del proyecto (fuente de verdad)
│   ├── 00-assumptions.md      # Suposiciones registradas
│   ├── 01-decisions.md        # ADRs (decisiones de arquitectura)
│   ├── 02-architecture.md     # Arquitectura general
│   ├── 03-data-model.md       # Modelo de datos
│   ├── 04-api-contracts.md    # Contratos de la API REST
│   ├── 05-cross-cutting.md    # Seguridad, testing, CI, accesibilidad
│   ├── traceability.md        # Matriz requisito → tareas
│   └── tasks/                 # INDEX + specs por tarea (T01…T23)
├── implementation/    # Informes didácticos de cada tarea implementada
├── testing/           # Informes de auditoría de cada tarea testeada
└── docker-compose.yml # PostgreSQL local (puerto 5432)
```

## Documentación de diseño

La **fuente de verdad** del proyecto es el directorio [`specs/`](./specs):

- Orden de trabajo y estado de cada tarea → [`specs/tasks/INDEX.md`](./specs/tasks/INDEX.md)
- Decisiones de arquitectura (ADRs) → [`specs/01-decisions.md`](./specs/01-decisions.md)

## Agentes OpenCode del proyecto

| Agente | Papel |
|---|---|
| `define-project` | Arquitecto: convierte ideas en specs (ya usado) |
| `imp-spec` | Implementa las tareas en orden, con informe en `implementation/` |
| `test-spec` | Audita cada tarea implementada, con informe en `testing/` |
