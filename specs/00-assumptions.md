# 00 · Suposiciones y preguntas abiertas

> Suposiciones aceptadas durante el descubrimiento. Cada una se registra con su motivo. Si alguna resulta falsa, se anota el impacto y se actualizan las specs afectadas (ver `01-decisions.md`).

| # | Suposición | Motivo |
|---|-----------|--------|
| A1 | **El contenido actual del directorio es una plantilla desechable.** El esqueleto NestJS/Angular existente (auth de ejemplo en memoria) se sustituye por completo, conservando únicamente la base de configuración (package.json, tsconfig, angular.json) como punto de partida. | El usuario declaró «no hay nada creado» al validar el resumen de Fase 0. |
| A2 | El usuario está **aprendiendo desarrollo full-stack**; el criterio de éxito es una app funcional end-to-end con código muy documentado y comentado, no el rendimiento ni el escalado. | Declaración inicial del usuario: «TODO BIEN DOCUMENTADO Y COMENTADO». |
| A3 | Volumen de datos muy bajo (aprendizaje local): ≤ 100 usuarios, ~90 días de datos sembrados por tabla de métricas. No se diseñan sharding ni réplicas. | Proyecto de aprendizaje en local. |
| A4 | **Docker Desktop está disponible** en la máquina Windows para ejecutar PostgreSQL vía docker-compose. | Decisión del usuario (bloque de entorno). Si no hubiera Docker, el impacto es mínimo: se sustituye el compose por un PostgreSQL instalado como servicio y se actualiza `.env`. |
| A5 | **Ethereal** requiere crear una cuenta gratuita (https://ethereal.email) para obtener credenciales SMTP; se registran en `.env`. Como fallback sin cuenta se usa el transport `log` de `@nestjs/mail` (el email se imprime en consola del backend). | Elección del usuario en el bloque de integraciones; fallback documentado en `05-cross-cutting.md`. |
| A6 | Guardar tokens en **localStorage** es un trade-off aceptable para un proyecto de aprendizaje (riesgo XSS documentado; la mitigación real serían cookies httpOnly, fuera del MVP). | Elección explícita del usuario en la auto-revisión. |
| A7 | El registro público siempre crea usuarios con rol `user`; el rol `admin` solo se asigna por seed o por la gestión de usuarios de otro admin. | Evita auto-escalada de privilegios. |
| A8 | El campo `emailVerified` existe en el modelo de usuario pero **la verificación de email está fuera del MVP** (non-goal); se deja en `false` y no bloquea el login. | Non-goals confirmados en el bloque 1. |
| A9 | La UI está **solo en castellano**; no se configura i18n multi-idioma. | Elección del usuario (bloque NFR). |
| A10 | No hay datos personales más allá de email y nombre; el tratamiento RGPD se limita a borrado lógico y contraseñas con hash (no se requieren flujos de exportación/consentimiento). | Alcance de aprendizaje; nota en `03-data-model.md`. |
| A11 | Sesión de un solo dispositivo por simplicidad de UI, aunque el backend permite múltiples refresh token families simultáneas (una por login). | La librería `@nestjs/authentication` emite familias por login; el frontend solo conserva la última. |
| A12 | No hay plazos ni equipo: el usuario implementa las tareas en el orden que decida; cada spec de tarea es autocontenida para permitir sesiones independientes. | Proyecto personal de aprendizaje. |

## Preguntas abiertas (no bloqueantes)

- **Ninguna bloqueante.** Las dudas menores (exactitud de colores en modo oscuro, textos concretos de la UI) se resuelven en las specs de tarea correspondientes.
