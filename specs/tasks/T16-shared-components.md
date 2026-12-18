# T16 · Shared: KpiCard, Alert, FormField, Spinner + wrappers de charts

## Objetivo
Biblioteca de componentes presentacionales reutilizables: tarjetas KPI, alertas, campos de formulario accesibles, spinner y los cuatro wrappers de gráficos Chart.js/ng2-charts con la paleta pastel aplicada por defecto.

## Contexto
- ADR-008 (paleta), ADR-009 (wrappers de charts + registro de Chart.js), ADR-010 (FA); `specs/05-cross-cutting.md` §6 (accesibilidad de gráficos y formularios); `specs/02-architecture.md` §3 (shared).
- **Depende de**: T03 (Tailwind + FA + deps). Paralela con T13–T15. La usan T17–T21.

## Alcance
- **Incluye**: `shared/components/kpi-card/`, `alert/`, `form-field/`, `spinner/`, `page-title/`, `charts/{line,bar,doughnut,radar}-chart/`, registro global de Chart.js, tests de cada componente.
- **No incluye**: consumo en páginas (T18–T21).

## Requisitos
1. **`KpiCardComponent`**: inputs `title`, `value`, `icon` (clase FA), `tone` (uno de los 5 pastel); presenta icono `aria-hidden` + título + valor; sin lógica.
2. **`AlertComponent`**: input `message: string | null`, `type: 'error' | 'success' | 'info'`; `role="alert"` para error (interrumpente) y `aria-live="polite"` para info/success; no renderiza nada con `message === null`.
3. **`FormFieldComponent`**: envoltorio accesible: `<label [for]>` + proyección del input + slot de error (`aria-describedby` automático con id generado) + hint; estilos de foco visibles.
4. **`SpinnerComponent`**: `role="status"` con texto «Cargando…» accesible; tamaño por input.
5. **Charts wrappers** (uno por tipo, standalone):
   - Inputs comunes: `labels: string[]`, `datasets: { label: string; data: number[] }[]`, `ariaLabel: string` (obligatorio), `options?` (merge con defaults).
   - Cada canvas: `role="img"` + `[attr.aria-label]`.
   - Colores de serie por defecto tomados de la paleta (`#CDB4DB`, `#FFC8DD`, `#FFAFCC`, `#BDE0FE`, `#A2D2FF`) con transparencias para rellenos; en modo oscuro las rejillas/ejes usan `--color-moon` (los wrappers leen la clase `dark` al construir options — comentario explicando la limitación).
   - `LineChartComponent` (tension suave, área rellena), `BarChartComponent`, `DoughnutChartComponent`, `RadarChartComponent`.
   - Todos reaccionan a cambios de inputs (OnPush + `ngOnChanges`/signals).
6. Registro de Chart.js una vez (en `app.config.ts` o en un `provideCharts` propio del wrapper base — lo que ng2-charts documente) sin duplicar en cada página.
7. Comentarios en castellano: cada componente declara su propósito y patrón (presentacional, sin store).

## Diseño
- **Ficheros** bajo `frontend/src/app/shared/components/`: una carpeta por componente con `.ts` + `.html` (o template inline si es trivial); `charts/` con los 4 wrappers sobre `BaseChartDirective` de `ng2-charts`.
- **Errores y límites**: datasets vacíos → el wrapper no renderiza el canvas y muestra un mensaje «Sin datos» accesible; `ariaLabel` omitido → warning en dev (required input).

## Criterios de aceptación
- Dado `KpiCard` con title/value/icon, cuando se renderiza, entonces icono `aria-hidden`, título y valor correctos.
- Dado `Alert` con error, cuando se renderiza, entonces `role="alert"` y visible; con `null` no hay nodo.
- Dado `FormField` con error, cuando se enfoca el input, entonces `aria-describedby` apunta al id del error.
- Dado `LineChart` con 2 datasets, cuando se renderiza, entonces 1 canvas `role="img"` con `aria-label` y colores de la paleta.
- Dado cambio de `labels/datasets`, cuando OnPush actualiza, entonces el chart se redibuja sin recrear el componente.

## Plan de pruebas
- **Unitarios** por componente (Karma): renders + inputs + accesibilidad (atributos presentes); charts: datos → `BaseChartDirective` recibe inputs (mock del directive) + redraw en cambios; FormField: id/describedby correctos.

## Riesgos y preguntas abiertas
- ng2-charts + Angular 22 standalone: ya verificado via Context7 (Fase 2, `BaseChartDirective`); verificar el registro global recomendado (`provideCharts` del paquete o setup alternativo de la doc) al implementar.
- Charts en dark mode: regeneración de options al cambiar tema queda como mejora; anotado en T22 si da problemas visuales.

## Definición de hecho
- [ ] 9 componentes compartidos con tests.
- [ ] Charts con paleta + accesibilidad + redraw.
- [ ] `ng test` y build en verde; CI en verde.
