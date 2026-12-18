# T23 · Documentación final: README raíz + guías de arranque

## Objetivo
Documentación de cierre: README raíz completo en castellano (arquitectura, arranque paso a paso, credenciales demo, troubleshooting, mapa de la API) y READMEs específicos de backend/frontend.

## Contexto
- Todo lo verificado en T22; `specs/02-architecture.md` (referencias de estructura); `specs/05-cross-cutting.md` §5 (entorno); ADR-005 (flujo docker→migrate→seed).
- **Depende de**: T22 (todo funciona y verificado).

## Alcance
- **Incluye**: `/README.md` (raíz, reemplazo del stub de T01), `backend/README.md`, `frontend/README.md`; limpieza de `specs/00-assumptions.md` (marcar supuestos verificados).
- **No incluye**: más código (salvo typos en comentarios).

## Requisitos
1. **README raíz** (castellano, tono didáctico — es un proyecto de aprendizaje):
   - Qué es la app (párrafo + lista de features por rol).
   - Stack y arquitectura (diagrama de texto/mermaid del §2 de architecture).
   - **Arranque desde cero**: requisitos (Node 22, Docker), pasos exactos: docker → backend `.env` → install → migration → seed → start:dev → frontend install → start; tabla de URLs (home, login, API).
   - **Credenciales demo**: admin@demo.com / Admin1234 y user@demo.com / User1234, con advertencia de «solo local».
   - Mapa de endpoints (tabla resumida del contrato).
   - Troubleshooting: puerto 5432 ocupado, backend no conecta (¿docker ps?), migraciones pendientes, Ethereal (cómo crear cuenta y configurar `MAIL_TRANSPORT=smtp`), CI/act.
   - Referencia a `specs/` como documentación de diseño.
2. **backend/README.md**: scripts npm completos (dev, test, e2e, lint, build, migration:*, seed), variables de entorno con tabla, estructura de módulos con comentario del patrón capas.
3. **frontend/README.md**: scripts, estructura (core/store/layout/shared/features), cómo se añade una feature NgRx (mini-guía de 5 pasos, didáctica), notas de accesibilidad.
4. `specs/00-assumptions.md`: marcar A1–A12 como verificados o actualizar los que resultaron falsos durante la implementación.
5. Sin contenido obsoleto: borrar referencias al esqueleto antiguo que queden en archivos heredados.

## Diseño
- **Ficheros**: `README.md`, `backend/README.md`, `frontend/README.md` (reescritura completa), `specs/00-assumptions.md` (revisión).
- Los comandos del README deben haber sido ejecutados literalmente en T22 (copiar/pegar funciona).

## Criterios de aceptación
- Dado una máquina con Node+Docker, cuando alguien sigue el README raíz desde cero, entonces la app queda corriendo sin consultar otra fuente.
- Dado el README, cuando se buscan las credenciales demo, entonces están en una tabla destacada.
- Dado `specs/00-assumptions.md`, cuando se revisa, entonces cada supuesto tiene estado verificado o actualizado.

## Plan de pruebas
- Revisión manual: un tercer actor (o el usuario) sigue el arranque del README en limpio y confirma el criterio 1.

## Riesgos y preguntas abiertas
- Ninguno.

## Definición de hecho
- [ ] 3 READMEs completos en castellano.
- [ ] Supuestos revisados.
- [ ] CI en verde; proyecto listo para entrega.
