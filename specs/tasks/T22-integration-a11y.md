# T22 · Integración transversal: flujo completo + accesibilidad final

## Objetivo
Verificar y pulir el sistema end-to-end con todos los servicios reales: el flujo de usuario completo (registro → dashboards → admin → logout → recuperación), la accesibilidad WCAG AA y los defects residuales.

## Contexto
- `specs/05-cross-cutting.md` §6 (checklist de accesibilidad) y §4 (e2e backend); `specs/02-architecture.md` §7 (flujo); `specs/tasks/INDEX.md` oleada 8.
- **Depende de**: T12 (seed) + T17, T18, T19, T20, T21 (todas las vistas) — es la tarea de cierre antes de docs.

## Alcance
- **Incluye**: ejecución guiada del flujo completo contra backend+frontend+BD reales, corrección de los defects encontrados (pequeños), repaso de accesibilidad con herramientas, verificación de los límites de la API con BD sembrada.
- **No incluye**: nuevas features (un defecto grande → tarea nueva anotada en INDEX), e2e de navegador automatizado (fuera de MVP).

## Requisitos
1. **Arranque completo documentado y verificado** desde cero: `docker compose up -d` → `migration:run` → `seed` → backend → frontend; sin errores ni pasos manuales no documentados.
2. **Flujo user** (verificado manualmente, con capturas/notas):
   - Visitante en `/home` ve 4 gráficos con datos.
   - Registro nuevo → cae en `/dashboard/ventas` autenticado; topbar muestra su nombre.
   - Sidebar navega por los 3 dashboards con datos de la seed.
   - Logout → vuelta a pública; refresh token viejo **no** funciona (verificado con curl/consola: `POST /auth/token/refresh` con el token viejo → 401).
   - Recuperación: `MAIL_TRANSPORT=log` → token visible en consola; reset funciona; login con la nueva contraseña OK; el refresh previo revocado.
3. **Flujo admin** (seed): login `admin@demo.com`; sidebar con 2 items extra; Dashboard Admin con métricas; gestión: buscar, cambiar rol a un user, desactivarlo; verificar que ese user ya no puede refrescar token (401).
4. **Accesibilidad** (repaso con Lighthouse/axe DevTools + teclado):
   - Navegación completa por teclado de: home → login → dashboard → dropdown logout → gestión admin.
   - Contraste AA en ambos temas (verificar pares texto/fondo usados).
   - `role="img"` + `aria-label` en todos los charts; skip-link funcional; `aria-current` en ítem activo del sidebar.
   - El score axe no reporta violaciones críticas en las vistas principales.
5. **Defects**: los encontrados se corrigen aquí (pequeños: textos, estilos, atributos); si surge algo estructural, se crea tarea nueva en INDEX con estado `pendiente` y se anota en `01-decisions.md`.
6. **CI en verde** con todo integrado.

## Diseño
- **Ficheros**: según defects; como mínimo se actualiza `README.md` si algún paso de arranque requirió ajuste (guía completa en T23).
- **Notas**: los hallazgos se documentan en el commit (checklist ejecutado ✓/✗ por ítem).

## Criterios de aceptación
- Dado el entorno levantado desde cero (paso 1), cuando se ejecutan los flujos 2 y 3, entonces todos los ítems se verifican sin error.
- Dado navegación solo con teclado, cuando se recorre el flujo user, entonces ningún control es inalcanzable.
- Dado axe/Lighthouse en las 6 vistas principales (home, login, register, dashboard ventas, dashboard usuarios, gestión admin), entonces 0 violaciones críticas y contraste AA.
- Dado `git push`, entonces CI en verde.

## Plan de pruebas
- Manual guiado (checklists de los requisitos 1–4).
- Los e2e de backend (T08/T09/T10/T11) se re-ejecutan contra la BD sembrada para confirmar que la seed no rompe supuestos.

## Riesgos y preguntas abiertas
- Invariante «único admin» (riesgo anotado en T11): si se detecta el problema en la verificación (admin se auto-degrada si es el último), registrar como tarea futura opcional.

## Definición de hecho
- [ ] Checklists ejecutados y documentados.
- [ ] Defects menores corregidos (o tarea nueva creada).
- [ ] Accesibilidad verificada en ambos temas.
- [ ] CI en verde con el sistema completo.
