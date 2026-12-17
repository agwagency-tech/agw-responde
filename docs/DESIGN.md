# AGW Responde: diseño

La fuente de verdad visual es `docs/brand/brand-kit.svg`. Los tokens están en `src/app/globals.css`; este documento dice cómo usarlos.

## Colores

Solo los tokens del `@theme` de `globals.css`. Prohibido: un hex suelto en un componente, gradientes y colores neón.

| Token | Uso |
| --- | --- |
| `marca-900` `#14532d` | Cabeceras, navegación, texto sobre fondo claro que tiene que destacar |
| `marca-700` `#15803d` | Botón principal y enlaces de acción (CTA) |
| `marca-600` `#16a34a` | Acento: barra de uso, estado activo, icono del logo |
| `marca-100` / `marca-50` | Fondos de etiquetas y zonas destacadas |
| `fondo`, `superficie`, `borde`, `muted` | Página, tarjetas, separadores y zonas neutras |
| `tinta`, `tinta-suave` | Texto principal y secundario |
| `ambar-*` | Avisos: consumo cerca del límite, datos que faltan |
| `rojo-*` | Errores: fallo de carga, webhook con error, consumo excedido |

## Tipografía

- Texto: Fira Sans.
- Cifras (KPIs, minutos, euros, horas): clase `.cifra` (Fira Code 600 con números tabulares), para que las columnas se alineen.

## Piezas

Antes de crear una pieza nueva, usa las de `src/components/`:

| Pieza | Para qué |
| --- | --- |
| `Estructura` + `NavLateral` | Marco de página con navegación lateral (portal y admin) |
| `Tarjeta` | Contenedor con título y acción opcional |
| `Kpi` | Una métrica con etiqueta, valor y detalle |
| `BarraUso` | Minutos usados frente a incluidos |
| `EtiquetaResultado` | Resultado de una llamada (lead, cita, info…) |
| `EnlaceBoton` | Pestañas y filtros |
| `Vacio`, `ErrorCarga` | Estados sin datos y con error |
| `marca/Logo` | Logo (dial verde) |

Si una pieza se repite en dos páginas, va a `src/components/`.

## Reglas

- Radios: `radius-base` (8 px) en botones y campos, `radius-card` (12 px) en tarjetas.
- Toda pantalla tiene estado vacío y estado de error, no solo el caso con datos.
- Fechas y horas siempre en la zona horaria de la empresa (`lib/formato.ts`), nunca en la del navegador.
- Textos en español, de tú, sin jerga técnica: "llamadas recuperadas", no "conversiones".
- El cliente usa el portal desde el móvil: cada pantalla se comprueba a 375 px de ancho.
- Contraste mínimo AA. Nada se comunica solo con el color: el resultado de una llamada lleva texto además del color.
