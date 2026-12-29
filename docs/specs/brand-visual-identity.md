# Identidad visual MADRE: tokens de marca, logo y pantalla de referencia

- Módulo: brand
- Estado: aprobado
- Ruta: SDD-LITE
- Fase actual: Fase 3
- Fases: Fase 1 (tokens, SVG, shell y pantalla de referencia; T1-T4 implementadas), Fase 2 (corrección del logo en el sidebar y del isotipo; T5-T6 implementadas), Fase 3 (textos del logo regenerados desde la tipografía).
- Fase 3, origen: UAT de Fase 2. Literal del usuario: «si, esta bien diseñado, solo los textos de parte superior estan ligeramente medio cortados y los textos desde donde dice "mentores ... " debe reescribirse ya que no se aprecia los textos y se ve borroso, no se si los demas textos deban reescribirse revisar». Con esto el usuario valida la **composición** del logo y del isotipo de Fase 2 (siluetas enfrentadas, formas turquesa, corazón con cruz y su disposición en la cabecera del sidebar, CA-14/CA-15/CA-16), con la salvedad de la calidad de los textos, que corrige Fase 3. Diagnóstico verificado: el contenedor del sidebar (`components/shared/AppSidebar.tsx:43-63`) no recorta y el `viewBox` es `0 0 1665 556`; el defecto viene de que los textos se vectorizaron con potrace desde el raster: bordes irregulares y erosionados («CENTRO PSICOLÓGICO» con la parte superior de las letras comida; el lema, fino y espaciado, deformado y borroso; «MADRE» igual, menos visible por su grosor).
- Fase 2, origen: validación visual de CA-05/CA-10 rechazada por el usuario. Literal: «no, ese no es el logo, para las lineas de las madres que se estan viendo en contraposicion y el nombre de madre como logo mixto. no lo respestaste. ese no es el logo. revisa nuevamente» y «el texto no solo dice madre, añade otros textos. revisar el logo principal que te pase». Diagnóstico: el isotipo definido en Fase 1 eliminó las dos siluetas de las madres enfrentadas (error de la spec, no de la implementación) y la cabecera del sidebar mostraba el isotipo más «MADRE» escrito con la fuente de la app en lugar del logo principal. `madre-logo.svg` y `madre-logo-dark.svg` son fieles al original y se conservan.
- Origen: incremento 1 del roadmap, parte visual (`docs/handoff/11_Roadmap_incrementos.md`, fila 1: «Extraer los HEX del `logo.jpeg` y validarlos (`05` §5.2)»). El catálogo y condiciones UI-18 quedan fuera de esta spec.
- Referencias: `docs/handoff/05_Modulos_pantallas_y_diseno.md` §5 y §7.2; `docs/handoff/logo.jpeg` y `docs/handoff/logo-madre-sin-fondo.png` (fuentes visuales del logo); `docs/handoff/10_Decisiones_13-12-2026.md` (fila «Paleta oficial de MADRE»); `docs/specs/users-management-design.md` (tokens neutros de la base).

## Objetivo

Dar a la aplicación la identidad de MADRE (Centro Psicológico) sin perder la base Apple de la plantilla: color primario y acentos extraídos del logo oficial, logo en el shell en lugar del placeholder de plantilla y una pantalla de referencia interna para que el responsable apruebe la paleta, la tipografía y los componentes antes de extender el estilo al resto de pantallas.

Pedido literal del usuario: «crear el estilo visual de MADRE (incremento 1, parte visual)». Iteración posterior: «para el logo, crear un archivo svg para que sea profesional». Contexto: «Colores ilustrativos basados en la identidad visible de MADRE. No son los HEX oficiales extraídos del logo. Claude deberá extraer los valores exactos del logo.jpeg disponible en su entorno local y presentar la pantalla de referencia para aprobación. Mantendremos el estilo Apple, Desktop First, fondos neutros, colores institucionales controlados, tipografía SF Pro/Inter y los componentes reutilizables de Lab Lansier.»

## Alcance

- Incluye:
  - Tokens de marca en `app/globals.css`, tema claro y oscuro, conservando los neutros Apple de la base (§5.2) y la pila tipográfica existente (SF Pro por nombre de sistema, Inter de respaldo; sin webfont de SF Pro).
  - Tokens de escala tipográfica §5.3 como utilidades de Tailwind.
  - Activos SVG del logo MADRE en `public/brand/` (logo completo claro y oscuro, isotipo), recreados a partir de `docs/handoff/logo-madre-sin-fondo.png` y `docs/handoff/logo.jpeg`, sin marca de Lansier. Son una **recreación para la UI, no el vectorial oficial**: si el centro entrega el `.ai`/`.svg` original, sustituye a estos archivos (misma ruta y nombre).
  - Copia de trazabilidad de la fuente visual: `docs/handoff/logo-madre-sin-fondo.png`.
  - Shell: marca MADRE en la cabecera del sidebar en lugar del cuadrado «P» con `brand-gradient`, nombre de la app «MADRE», título del documento y favicon (`metadata.icons` apuntando al isotipo SVG). Desde Fase 2: logo principal completo con el sidebar expandido e isotipo (símbolo completo con siluetas) contraído y como favicon (R4).
  - Fase 2: sustitución de `public/brand/madre-mark.svg` por el símbolo completo sin texto y cambio de la cabecera de `AppSidebar`.
  - Fase 3: sustitución de los paths de texto de `public/brand/madre-logo.svg` y `public/brand/madre-logo-dark.svg` («CENTRO PSICOLÓGICO», «MADRE» y lema) por trazos generados desde la tipografía real, y margen del `viewBox` para que nada toque el borde. Solo si el `viewBox` cambia de proporción: `width`/`height` del logo en `AppSidebar.tsx` y `BrandReference.tsx`.
  - Pantalla de referencia visual interna en `/dashboard/brand`.
- No incluye:
  - Catálogo y condiciones (UI-18) ni ningún módulo de negocio.
  - Nuevas entradas de navegación (la ruta de referencia no aparece en el sidebar).
  - Cambios de autenticación, permisos, roles, `proxy`/`middleware` ni ningún archivo con `auth` en el nombre.
  - Dependencias nuevas (incluidas herramientas de vectorización, `sharp` o fuentes tipográficas como dependencia del proyecto) ni componentes shadcn nuevos.
  - Logo en formatos raster (PNG/ICO), `app/icon.*`/`app/favicon.ico`, `apple-icon`, imágenes Open Graph, pantallas de sign-in/sign-up, gradientes de avatar (`.avatar-gradient-*`), previews de tema (`.theme-preview-*`), gráficos (`--chart-*`).
  - Refactorizar tamaños tipográficos arbitrarios ya existentes en otras pantallas (solo el sidebar, que ya se toca).
  - Fase 3: cambios en las siluetas, formas turquesa o corazón del logo, en `public/brand/madre-mark.svg`, en `app/layout.tsx` o en la estructura de la cabecera del sidebar; variante de logo sin lema (solo si el usuario la elige en Preguntas abiertas 6, en una iteración posterior); versionar la fuente tipográfica o scripts de conversión.
  - Archivos de gobierno.

## Paleta extraída del logo

Método: muestreo de píxeles de `docs/handoff/logo.jpeg` (1600 × 1600, RGB) con `sharp` de `node_modules` desde un script temporal fuera del repo. En áreas sólidas: mediana por canal de un parche cuadrado centrado (radio r) lejos de bordes antialias; «dispersión» = rango máximo del canal en el parche (0–10 indica área sólida sin artefactos JPEG). En trazos finos (≈ 4 px): barrido horizontal y píxel de máxima distancia al fondo en cada trazo. Fondo `#F7F7F7` (dispersión 0) ignorado.

| Color | Muestra (x, y, r) | HEX extraído | Dispersión | HEX ilustrativo del usuario |
|---|---|---|---|---|
| Azul marino, «MADRE» | (780, 820, 5), (1330, 860, 4) | `#21366D` | 2–3 | `#17375E` |
| Azul marino, «CENTRO PSICOLÓGICO» y lema (trazo fino) | barrido y = 715 y y = 893 | `#20315C`–`#2A3666` (antialias del mismo `#21366D`) | — | `#17375E` |
| Rosa, corazón relleno | (432, 708, 4), (500, 708, 4), (468, 770, 3) | `#E43870` | 2–9 | `#C64B79` |
| Rosa, trazo de siluetas | barridos y = 640, 700, 850, 900, 960 | `#D33B6C`–`#DA366B` (núcleo de trazo antialias; misma tinta que el relleno) | — | `#C64B79` |
| Turquesa claro, alas | (330, 665, 6), (610, 660, 6), (440, 800, 3) | `#ADDADD` | 0–10 | `#79C4C5` |
| Turquesa solapado (más oscuro) | (470, 650, 4), (420, 770, 3), (520, 760, 3), (470, 800, 3) | `#67C1C1` | 0–9 | `#79C4C5` |

Los ilustrativos se descartan: los tokens usan los extraídos.

### Contraste WCAG 2.x (calculado)

| Color | vs `#FFFFFF` | vs `#1C1C1E` | vs `#F5F5F7` (muted claro) | vs `#121214` (muted oscuro) |
|---|---|---|---|---|
| `#21366D` azul marino | 11.58 | 1.47 | 10.64 | 1.62 |
| `#E43870` rosa | 4.12 | 4.13 | 3.78 | 4.54 |
| `#67C1C1` turquesa | 2.11 | 8.08 | 1.93 | 8.89 |
| `#ADDADD` turquesa claro | 1.52 | 11.22 | 1.39 | 12.34 |
| `#8AA0DB` azul marino derivado (L 70 %) | 2.58 | 6.59 | 2.37 | 7.25 |

### Asignación a tokens

| Token | Claro | Oscuro | Justificación y contraste medido |
|---|---|---|---|
| `--primary`, `--ring`, `--sidebar-primary`, `--sidebar-ring` | `#21366D` | `#8AA0DB` | Claro: 11.58:1 sobre blanco, 9.48:1 sobre el sidebar `#E8E8ED`. Oscuro: el marino da 1.47:1 sobre `#1C1C1E`, así que se deriva el mismo tono y saturación (HSL 224°) a luminosidad 70 %: 6.59:1 sobre `#1C1C1E`, 5.40:1 sobre `#2C2C2E` |
| `--primary-foreground`, `--sidebar-primary-foreground` | `#FFFFFF` | `#1C1C1E` | Claro: 11.58:1; hover `bg-primary/80` 6.40:1. Oscuro: blanco sobre `#8AA0DB` da 2.58:1, por eso texto oscuro: 6.59:1; hover `/80` 4.72:1 |
| `--primary-soft` | `rgb(33 54 109 / 0.10)` | `rgb(138 160 219 / 0.20)` | Texto primario sobre soft: 9.71:1 (claro), 4.66:1 (oscuro) |
| `--brand-pink` (nuevo) | `#E43870` | `#E43870` | Solo elementos gráficos no textuales (≥ 3:1: 4.12 blanco, 4.13 oscuro, 3.37/3.38 sidebars). No para texto normal (4.12 < 4.5) ni para errores: no se confunde con `--destructive` |
| `--brand-teal` (nuevo) | `#67C1C1` | `#67C1C1` | Solo decorativo o acompañado de otra señal en claro (2.11:1 < 3:1); en oscuro admite uso gráfico (8.08:1). Nunca texto sobre claro |
| Resto (`--background`, `--foreground`, `--muted*`, `--border`, `--input`, `--secondary*`, `--accent*`, `--destructive*`, `--success*`, `--warning*`, `--sidebar`, `--sidebar-accent*`, `--placeholder`) | sin cambios | sin cambios | Neutros Apple de la base (§5.2) |

`#ADDADD` no recibe token en esta fase (solo aparece en el logo y como color del texto del logo en tema oscuro); `.brand-gradient` se elimina al dejar de usarse.

### Antecedente descartado: paleta del código anterior de MADRE

El código previo de MADRE (`app/madre.css` del zip en `docs/handoff/codigo-inicial/` del checkout principal) usaba `--navy: #173b68`, rosa `#df598b`, `--purple: #4b1e5b` y `font-family: "Segoe UI"`, con colores escritos a mano (108 apariciones, 82 HEX distintos, medido con `grep`). No se adopta: se mantiene la paleta extraída del logo oficial (decisión del 13-12, `docs/handoff/10_Decisiones_13-12-2026.md`, fila «Paleta oficial de MADRE»); el morado y Segoe UI quedan fuera por `docs/handoff/05_Modulos_pantallas_y_diseno.md` §5.2 (no convertir el morado ilustrativo en identidad) y §5.3 (SF Pro/Inter). El `#17375E` ilustrativo del usuario proviene probablemente de `#173b68`.

## Logo en SVG

| Archivo | Contenido | Colores |
|---|---|---|
| `public/brand/madre-logo.svg` | Logo completo: siluetas, formas turquesa, corazón con cruz, «CENTRO PSICOLÓGICO», «MADRE» y lema | `#21366D`, `#E43870`, `#67C1C1`, `#ADDADD` |
| `public/brand/madre-logo-dark.svg` | El mismo dibujo para tema oscuro: el azul marino (`#21366D`) se sustituye por `#ADDADD` (11.22:1 sobre `#1C1C1E`); el resto igual | `#E43870`, `#67C1C1`, `#ADDADD` |
| `public/brand/madre-mark.svg` | Isotipo cuadrado (Fase 2): el símbolo completo del logo sin texto: las dos siluetas de las madres enfrentadas (trazo rosa), las formas turquesa y el corazón con cruz. Sin «CENTRO PSICOLÓGICO», «MADRE» ni lema | `#E43870`, `#67C1C1`, `#ADDADD` |

> Definición reemplazada por Fase 2 (no vigente): en Fase 1 el isotipo era «corazón rosa con cruz sobre las formas turquesa; sin texto ni siluetas finas». Era un error de la spec: las siluetas enfrentadas son parte esencial del símbolo.

- **Isotipo (Fase 2), método.** Se recorta del logo principal: se reutilizan los paths del símbolo de `public/brand/madre-logo.svg` (`#ADDADD`, `#67C1C1` y el path `#E43870`, que ya contiene siluetas y corazón) y se excluye el path `#21366D` (todos los textos), ajustando un `viewBox` cuadrado al recuadro del símbolo con un margen transparente mínimo; alternativamente el mismo método de T2 sobre la fuente visual. Medido en el logo actual: esos tres paths suman ≈ 6,6 KB, así que el límite de < 8 KB se mantiene. Si el trazo de las siluetas queda demasiado fino a 16-32 px (favicon, sidebar contraído), el developer puede engrosarlo **solo en el isotipo** (p. ej. un `stroke` `#E43870` del mismo path o un offset), manteniendo la forma; no se toca el logo completo. Registra en su resumen el método y si engrosó el trazo.
- **Contrapartida conocida del isotipo (Fase 2).** A 16-32 px las líneas finas de las siluetas pierden detalle; se acepta porque el usuario exige el símbolo completo.

- **Variante oscura en archivo aparte (decisión).** El tema oscuro de la app es la clase `.dark`, que el usuario elige en Configuración (claro/oscuro/sistema). Un SVG cargado con `<img>`/`next/image` es un documento aislado: no hereda `currentColor` ni las variables CSS de la página, y un `@media (prefers-color-scheme)` interno sigue al sistema operativo, no a `.dark`, así que fallaría con «oscuro» elegido sobre un sistema claro. Incrustarlo como componente React con `currentColor` sí funcionaría, pero convierte un activo de decenas de KB de paths en JSX y rompe la sustitución directa por el vectorial oficial (KISS). Por eso: dos archivos para el logo completo, conmutados por CSS (`dark:hidden` / `hidden dark:block`). El isotipo no lleva azul marino y funciona igual en ambos temas (rosa 4.13:1 y turquesa 8.08:1 sobre `#1C1C1E`): un solo archivo.
- **Cruz del corazón sin blanco.** Para usar solo los cuatro HEX, la cruz es un hueco del trazado del corazón (`fill-rule="evenodd"` o subtrazado), no un relleno blanco: sobre fondo claro se ve blanca como en el original; sobre oscuro toma el color del fondo (ver Preguntas abiertas 5).
- **Texto convertido a trazos.** «CENTRO PSICOLÓGICO», «MADRE» y el lema son `<path>`; sin `<text>`, `font-family`, `@font-face` ni fuentes externas. Si hace falta una fuente para generar los trazos, se usa solo en el scratch y no entra en el repo.
- **Método.** El developer vectoriza (p. ej. una herramienta ejecutada con `npx` en un directorio scratch fuera del repo) o redibuja/escribe los paths a mano, y cuantiza los colores a los cuatro HEX exactos. Prohibido añadir nada a `package.json`/`package-lock.json` o versionar scripts. Registra en su resumen la herramienta y los parámetros usados.
- **Formato.** SVG optimizado: raíz con `viewBox` (sin `width`/`height` fijos o con ambos coherentes con el `viewBox`), `role="img"`, `<title>` como primer hijo («Centro Psicológico MADRE» en el logo, «MADRE» en el isotipo) y `aria-labelledby` hacia él; sin `<metadata>`, comentarios, atributos `inkscape:`/`sodipodi:`/`sketch:`, `<image>` raster incrustado, `data:` URIs, `<script>` ni `style` externos; coordenadas con ≤ 2 decimales. Tamaño: cada logo completo < 30 KB, isotipo < 8 KB.
- **Textos desde la tipografía (Fase 3; sustituye, solo para los textos, al método de vectorización de T2).**
  - **Qué se reemplaza.** Solo el path de texto de cada logo: hoy es el 4.º y último `<path>` (`#21366D` en `madre-logo.svg`, `#ADDADD` en `madre-logo-dark.svg`, ≈ 18 KB). En el oscuro hay **dos** paths `#ADDADD`: el 1.º son formas turquesa del símbolo y no se toca. Los tres primeros `<path>` (`#ADDADD`, `#67C1C1`, `#E43870`) quedan byte a byte iguales y en el mismo orden; los textos van después, en uno o varios `<path>` del color de texto (p. ej. uno por bloque: «CENTRO PSICOLÓGICO», «MADRE», lema). El texto de ambos archivos es el mismo trazado; solo cambia el `fill`.
  - **Contenido literal.** «CENTRO PSICOLÓGICO» (con tilde en la Ó), «MADRE» y el lema en dos líneas como en `docs/handoff/logo-madre-sin-fondo.png`: «Mentores en el aprendizaje, desarrollo, rehabilitación y estimulación», con sus comas y tilde, cortado en el mismo punto que el original.
  - **Tipografía.** Hipótesis a confirmar visualmente contra `docs/handoff/logo-madre-sin-fondo.png`: familia Poppins (Black/ExtraBold para «MADRE», Regular/Medium para «CENTRO PSICOLÓGICO», Medium con tracking amplio para el lema). El developer confirma la familia y ajusta peso, tamaño, tracking, interlineado y posición de cada bloque hasta coincidir con el original superpuesto (misma caja y alineación que el texto actual). Si Poppins no coincide, usa la familia más cercana con la misma condición de licencia y lo registra.
  - **Licencia y herramienta.** Solo una fuente cuya licencia permita convertir a trazos e incrustar el resultado (p. ej. SIL OFL de Google Fonts). Se descarga a un scratch fuera del repo y se convierte allí (p. ej. `opentype.js` vía `npx` o instalado en el scratch); nunca se versiona la fuente ni el script ni se añade como dependencia.
  - **Glifos verificables.** Cada glifo es un subtrazado que empieza con `m` relativo y usa solo comandos relativos (minúsculas), con los desplazamientos calculados desde las unidades de la fuente, de modo que dos apariciones del mismo carácter en el mismo bloque producen el mismo texto de subtrazado salvo el `m` inicial (comprobable en CA-21).
  - **Margen.** Nada (tildes, ascendentes, comas, cabezas de las siluetas) toca el borde del `viewBox`: margen transparente ≥ 8 unidades por lado. Si hay que ampliarlo, se hace **solo cambiando el `viewBox`** (origen negativo y/o mayor ancho/alto), nunca moviendo ni transformando los paths del símbolo. Si la proporción del `viewBox` cambia, `width`/`height` del logo en `AppSidebar.tsx` (hoy `1665`/`556`) y `LOGO.width`/`LOGO.height` en `BrandReference.tsx` (hoy `333`/`111`) se actualizan a la nueva proporción (en `BrandReference`, mismo ancho 333 y alto redondeado); si no cambia, esos archivos no se tocan.
  - **Tamaño.** Cada logo completo < 30 KB como hasta ahora; objetivo orientativo < 20 KB, ya que el texto de fuente suele pesar menos que el trazado actual. Si supera 30 KB (p. ej. por las curvas del lema), el developer lo justifica en su resumen y el reviewer lo marca como observación; no se reduce la calidad para cumplirlo.
  - Registra en el resumen: familia, pesos, archivo y versión de la fuente, licencia, tamaño/tracking de cada bloque, herramienta y comando, `viewBox` final y pesos de los archivos.
- **Uso.** `next/image` sirve los `.svg` sin optimizar automáticamente (`node_modules/next/dist/docs/01-app/03-api-reference/02-components/image.md`, «dangerouslyAllowSVG»), así que no se toca `next.config.*`.

## Requisitos

1. R1: `app/globals.css` define los tokens de la tabla «Asignación a tokens» en `:root` y `.dark`, y expone `--color-brand-pink` y `--color-brand-teal` en `@theme inline`. Ningún componente usa HEX, `rgb()` ni colores arbitrarios de Tailwind (`bg-[#…]`); solo tokens.
2. R2: `app/globals.css` define la escala §5.3 como utilidades de Tailwind v4 (`--text-<nombre>` con `--line-height` y `--font-weight`): `page-title` 32/38 700, `title` 22/28 700, `subtitle` 17/22 600, `body` 14/19 400, `label` 13/17 500, `note` 12/16 400. La pila `--font-sans` no cambia.
3. R3: `public/brand/` contiene `madre-logo.svg`, `madre-logo-dark.svg` y `madre-mark.svg` según la sección «Logo en SVG» (contenido, colores, formato y tamaño), con fondo transparente y recortados al contenido; `madre-mark.svg` es el isotipo de Fase 2 (siluetas enfrentadas, formas turquesa y corazón con cruz, sin texto), no el de Fase 1. `docs/handoff/logo-madre-sin-fondo.png` es copia byte a byte de la fuente del checkout principal.
4. R4 (Fase 2; sustituye a la versión de Fase 1, que mostraba el isotipo de 28 px más «MADRE» con la fuente de la app): la cabecera de `AppSidebar`, en lugar del cuadrado «P»:
   - Expandido (260 px): muestra el **logo principal completo** con todos sus textos, `madre-logo.svg` en tema claro y `madre-logo-dark.svg` en oscuro, intercambiados por CSS (`dark:hidden` / `hidden dark:block`, como en la pantalla de referencia), con `alt="Centro Psicológico MADRE"`, ancho al espacio disponible junto a `CollapseButton` y alto proporcional (`viewBox` 1665 × 556, ≈ 3:1). Se retira el `<span>` con `APP_NAME` de la cabecera (la constante se conserva: la usan la cabecera móvil y CA-07).
   - Contraído (64 px): solo `madre-mark.svg` (isotipo de Fase 2), 28 × 28 px, `alt="MADRE"`, sin desbordarse; el logo completo no se muestra.
   - La altura de la cabecera puede crecer lo necesario para el logo, sin cambiar los anchos 260/64 px ni romper el layout del contenido del sidebar.
   - Limitación conocida, aceptada por el usuario: a ~220 px de ancho el lema queda de ~4 px de alto, solo decorativo; el usuario decidió mantener el logo completo.
   - El ítem activo sigue usando `text-primary`.
5. R5: `APP_NAME` es «MADRE»; `metadata.title` es «MADRE · Centro Psicológico», `metadata.description` «Centro Psicológico MADRE» y `metadata.icons.icon` es `/brand/madre-mark.svg`.
6. R6: `/dashboard/brand` renderiza, bajo el layout del dashboard existente (sidebar incluido), la pantalla de referencia con estas secciones en orden: Logo (`madre-logo.svg`/`madre-logo-dark.svg` y `madre-mark.svg`, cada uno sobre un panel claro y uno oscuro fijos, independientes del tema activo; el isotipo además a 24, 28 y 32 px), Paleta (muestras de `primary`, `primary-foreground`, `primary-soft`, `brand-pink`, `brand-teal` y neutros, cada una con nombre de token, HEX y contraste de la tabla), Tipografía (los seis estilos de R2 con un texto de ejemplo, más «Encabezado de fila» 14/19 600 y «Botón» 14/18 500 con el `Button` existente), Botones (primario `default`, secundario `secondary`/`outline`, destructivo `destructive`, y uno deshabilitado), Formulario (`Label` + `Input`, `Select`, `Input` con error `aria-invalid`), Badges (variantes existentes y estados success/warning ya presentes en la base), Tabla (`Table` dentro de `Card` con 3–4 filas de ejemplo ficticio no personal) y Card.
7. R7: la página solo compone: `await requirePermission("dashboard:view")` y `<BrandReference />` del módulo `brand`; la ruta no se añade a `NAV_ITEMS`.
8. R8: los textos visibles en español; identificadores en inglés.
9. R9 (Fase 3): en `madre-logo.svg` y `madre-logo-dark.svg`, «CENTRO PSICOLÓGICO», «MADRE» y el lema son trazos generados desde la tipografía real según «Textos desde la tipografía (Fase 3)», no trazados de raster; el símbolo (tres primeros paths) no cambia; nada toca el borde del `viewBox`; se mantienen las reglas de «Formato» (solo los cuatro HEX, `viewBox`, `role`, `<title>`, sin `<text>`, fuentes ni metadatos). La cabecera del sidebar sigue mostrando el logo completo (R4) salvo que el usuario decida otra cosa en Preguntas abiertas 6.

## Criterios de aceptación

CA-01 a CA-13 pertenecen a la Fase 1; CA-14 a CA-19, a la Fase 2; CA-20 a CA-25, a la Fase 3. CA-04 y CA-10 quedan reemplazados por los de Fase 2 (describían el isotipo y la cabecera de Fase 1). La cláusula de CA-17 «`madre-logo.svg` y `madre-logo-dark.svg` no cambian respecto a Fase 1» aplica solo al diff de Fase 2; Fase 3 los modifica.

Validación UAT de Fase 2 (registrada, sin marcar casillas): el usuario respondió «si, esta bien diseñado» y valida la composición de CA-14, CA-15 y CA-16 (siluetas enfrentadas, formas turquesa, corazón con cruz, logo completo en el sidebar expandido e isotipo en contraído), con la salvedad de la calidad de los textos del logo (letras superiores cortadas, lema borroso), que corrige Fase 3 (CA-20 a CA-25). CA-05 depende además de la legibilidad de los textos y se cierra junto con CA-20.

- [x] CA-01: Dado `app/globals.css`, cuando el reviewer lo inspecciona, entonces `--primary`, `--ring`, `--sidebar-primary` y `--sidebar-ring` valen `#21366D` en `:root` y `#8AA0DB` en `.dark`, `--primary-foreground`/`--sidebar-primary-foreground` valen `#ffffff`/`#1c1c1e`, existen `--brand-pink` y `--brand-teal` con sus `--color-*`, y los tokens neutros listados como «sin cambios» son idénticos a `main`.
- [x] CA-02: Dado el tema claro y el oscuro en `/dashboard/brand`, cuando se mide con las DevTools (o el cálculo WCAG de esta spec), entonces el texto del botón primario sobre su fondo, el texto `text-primary` sobre `background` y sobre el sidebar, y el texto primario sobre `primary-soft` superan 4.5:1 (valores esperados de la tabla de asignación).
- [x] CA-03: Dado el repositorio, cuando se ejecuta `rg -n "#[0-9A-Fa-f]{3,8}\b|rgb\(|\[#" components modules app --glob "*.tsx"`, entonces las únicas coincidencias son las etiquetas de texto HEX de `modules/brand/components/ColorPalette.tsx` (nunca en `className` ni `style`), y `rg -n "brand-gradient" app components modules` no devuelve nada.
- [ ] CA-04 (reemplazado por CA-14 y CA-16, Fase 2; no se verifica): Dado el sidebar expandido en tema claro y oscuro, cuando se carga cualquier página de `/dashboard`, entonces la cabecera muestra el isotipo MADRE y el texto «MADRE», no aparece la «P» ni ninguna marca de Lansier; contraído (64 px) muestra solo el isotipo sin desbordarse.
- [ ] CA-05: Dado `/dashboard/brand` junto a `docs/handoff/logo-madre-sin-fondo.png`, cuando el usuario los compara lado a lado sobre fondo claro y oscuro, entonces reconoce el mismo logo (composición, proporciones, siluetas, corazón con cruz y textos) y lo da por bueno; `madre-logo-dark.svg` muestra el texto legible sobre oscuro. La validación es del usuario; el reviewer solo comprueba que los paneles existen.
- [ ] CA-10 (reemplazado por CA-15 y CA-16, Fase 2; no se verifica): Dado el isotipo renderizado a 24, 28 y 32 px en la pantalla de referencia y en el sidebar, cuando se observa en ambos temas, entonces el corazón, la cruz y las formas turquesa se distinguen sin manchas ni detalles perdidos que lo hagan irreconocible.
- [x] CA-11: Dado `public/brand/*.svg`, cuando el reviewer ejecuta `rg -o -i "#[0-9a-f]{3,8}\b" public/brand` y `rg -n -i "rgb|hsl|fill=\"(white|black)|stroke=\"(white|black)" public/brand`, entonces los únicos HEX son `#21366D`, `#E43870`, `#67C1C1`, `#ADDADD` (`madre-logo-dark.svg` e isotipo sin `#21366D`) y la segunda búsqueda no devuelve nada.
- [x] CA-12: Dado `public/brand/*.svg`, cuando el reviewer los inspecciona, entonces cada raíz tiene `viewBox`, `role="img"` y `<title>`, y `rg -n -i "<text|font-family|@font-face|<image|data:|<metadata|inkscape:|sodipodi:|<script|<!--" public/brand` no devuelve nada.
- [ ] CA-13: Dado `public/brand/`, cuando se listan los tamaños, entonces `madre-logo.svg` y `madre-logo-dark.svg` pesan < 30 KB cada uno y `madre-mark.svg` < 8 KB; y la pestaña del navegador muestra el isotipo como favicon.
- [x] CA-06: Dado un usuario con `dashboard:view`, cuando abre `/dashboard/brand`, entonces ve las secciones de R6 en orden, cada componente viene de `components/ui` existente y la ruta no aparece en el sidebar; sin sesión, el layout existente lo redirige como al resto del dashboard.
- [x] CA-07: Dado el título del documento y la cabecera móvil del dashboard, cuando se carga la app, entonces muestran «MADRE · Centro Psicológico» y «MADRE» respectivamente.
- [ ] CA-08: Dado el cambio de tema en Configuración, cuando se alterna claro/oscuro/sistema, entonces la pantalla de referencia, el logo y el isotipo cambian sin parpadeo distinto al actual y el foco visible (`ring`) se ve en ambos temas.
- [x] CA-09: Dado el árbol de trabajo, cuando el reviewer ejecuta `npm run lint`, `npx vitest run` y `npm run build`, entonces pasan sin errores, `package.json`, `package-lock.json` y `next.config.*` no cambian, no se versionan scripts de generación ni fuentes, y no hay cambios en archivos con `auth` en el nombre, `proxy.*`, `middleware.*`, `lib/roles*` ni gobierno.

Fase 2:

- [ ] CA-14: Dado el sidebar expandido en tema claro y oscuro, cuando se carga cualquier página de `/dashboard`, entonces la cabecera muestra el logo principal completo (siluetas enfrentadas, formas turquesa, corazón con cruz, «CENTRO PSICOLÓGICO», «MADRE» y lema), `madre-logo.svg` en claro y `madre-logo-dark.svg` en oscuro, sin el texto «MADRE» escrito con la fuente de la app, sin «P» ni marca de Lansier, y el usuario lo reconoce como el logo principal de `docs/handoff/logo-madre-sin-fondo.png`. Validación del usuario; el reviewer comprueba en `AppSidebar.tsx` las dos `Image` con `dark:hidden`/`hidden dark:block`, el `alt` y que no se renderiza `APP_NAME` en la cabecera.
- [ ] CA-15: Dado `public/brand/madre-mark.svg`, cuando el usuario lo ve en `/dashboard/brand` (96, 24, 28 y 32 px, paneles claro y oscuro) y el reviewer inspecciona el archivo, entonces contiene las dos siluetas de las madres enfrentadas, las formas turquesa y el corazón con cruz, sin ningún texto ni path `#21366D`, con `viewBox` cuadrado; el usuario lo reconoce como el símbolo del logo principal.
- [ ] CA-16: Dado el sidebar contraído (64 px) y la pestaña del navegador, cuando se observan en ambos temas, entonces el sidebar muestra solo el isotipo de Fase 2 (28 × 28 px, sin desbordarse, sin logo completo) y el favicon es ese mismo isotipo (`metadata.icons.icon` sigue en `/brand/madre-mark.svg`); se acepta la pérdida de detalle de las siluetas a 16-32 px, pero la forma general (dos siluetas y corazón) se distingue.
- [x] CA-17: Dado el nuevo `public/brand/madre-mark.svg`, cuando el reviewer repite los comandos de CA-11 y CA-12 sobre `public/brand`, entonces los únicos HEX del isotipo son `#E43870`, `#67C1C1`, `#ADDADD`, no hay `rgb`/`hsl`/`white`/`black`, la raíz tiene `viewBox`, `role="img"`, `<title>MADRE</title>` y `aria-labelledby`, la búsqueda de `<text|font-family|@font-face|<image|data:|<metadata|inkscape:|sodipodi:|<script|<!--` no devuelve nada, y el archivo pesa < 8 KB. `madre-logo.svg` y `madre-logo-dark.svg` no cambian respecto a Fase 1.
- [ ] CA-18: Dado el sidebar expandido y contraído, cuando se alterna el ancho y el tema, entonces los anchos siguen siendo 260/64 px, la cabecera no desborda ni solapa `CollapseButton` ni la navegación, y el contenido del dashboard no se desplaza de forma distinta a la actual.
- [x] CA-19: Dado el árbol de trabajo tras Fase 2, cuando el reviewer ejecuta `npm run lint`, `npx vitest run` y `npm run build`, entonces pasan sin errores; `package.json`, `package-lock.json` y `next.config.*` no cambian; no se versionan scripts ni fuentes; y el diff de Fase 2 solo toca `components/shared/AppSidebar.tsx` y `public/brand/madre-mark.svg` (ninguna ruta sensible ni de gobierno).

Fase 3:

- [ ] CA-20: Dado `/dashboard/brand` (logo a tamaño grande en los paneles claro y oscuro) junto a `docs/handoff/logo-madre-sin-fondo.png`, cuando el usuario lo observa, entonces lee con nitidez «CENTRO PSICOLÓGICO», «MADRE» y las dos líneas del lema, sin letras cortadas ni bordes irregulares, con el contenido literal de R9 (tildes y comas), y reconoce la misma tipografía y disposición que el original. Validación del usuario.
- [x] CA-21: Dado el nuevo path de texto, cuando el reviewer lo inspecciona, entonces cada glifo es un subtrazado con comandos relativos, y los subtrazados de las tres «C» de «CENTRO PSICOLÓGICO» son idénticos entre sí salvo el `m` inicial (igual para dos «e» de la misma línea del lema), lo que demuestra que provienen de la fuente y no del trazado de raster; el resumen del developer registra fuente, licencia OFL (u otra que permita convertir a trazos e incrustar), pesos y herramienta.
- [x] CA-22: Dado `madre-logo.svg` y `madre-logo-dark.svg`, cuando el reviewer ejecuta en cada uno `grep -o '<path [^>]*>' <archivo> | head -3 | tr -d '\n' | sha256sum`, entonces obtiene `798203232ec16c62045b9db599b7a73418a25cabec792f06917883e885cf489b` (los tres paths del símbolo sin cambios respecto a Fase 2), y los paths de texto de ambos archivos tienen el mismo `d` (solo difiere el `fill`).
- [x] CA-23: Dado el `viewBox` final, cuando el reviewer lo compara con los extremos de los paths (o lo ve en `/dashboard/brand` con el contorno del panel), entonces hay margen ≥ 8 unidades por lado y ninguna tilde, letra ni silueta toca el borde; si la proporción del `viewBox` cambió, `AppSidebar.tsx` y `BrandReference.tsx` usan la nueva proporción y el logo no se deforma; si no cambió, esos archivos no aparecen en el diff.
- [x] CA-24: Dado `public/brand/`, cuando el reviewer repite los comandos de CA-11 y CA-12, entonces pasan igual que en Fase 1 (cuatro HEX, `madre-logo-dark.svg` sin `#21366D`, sin `<text>`, fuentes, `<image>`, `data:`, metadatos ni comentarios), cada logo completo pesa < 30 KB (o su exceso está justificado en el resumen) y `madre-mark.svg` no cambia.
- [x] CA-25: Dado el árbol de trabajo tras Fase 3, cuando el reviewer ejecuta `npm run lint`, `npx vitest run` y `npm run build`, entonces pasan sin errores; `package.json`, `package-lock.json` y `next.config.*` no cambian; no se versionan fuentes ni scripts; y el diff de Fase 3 solo toca `public/brand/madre-logo.svg`, `public/brand/madre-logo-dark.svg` y, solo si cambió la proporción del `viewBox`, `components/shared/AppSidebar.tsx` y `modules/brand/components/BrandReference.tsx` (ninguna ruta sensible ni de gobierno).

## Diseño técnico

- Rutas (app/): `app/dashboard/brand/page.tsx` (nuevo). Queda detrás del layout existente `app/dashboard/layout.tsx`, que ya exige `dashboard:view`; la página repite `requirePermission("dashboard:view")` como `settings/page.tsx`. Se importa `@/lib/auth` sin modificarlo. Ningún archivo sensible se edita.
- Estilos: `app/globals.css` (tokens de marca, escala tipográfica, retirada de `.brand-gradient`).
- Activos: `public/brand/madre-logo.svg`, `public/brand/madre-logo-dark.svg`, `public/brand/madre-mark.svg` (nuevos), según «Logo en SVG». Fuente visual: `docs/handoff/logo-madre-sin-fondo.png` (2200 × 2200, sin fondo, mejor calidad), copiada en T2 desde `C:\Users\ronal\mentec\app-madre\docs\handoff\codigo-inicial\MADRE_CODIGOS COMPLETOS CLERK-NEON\MADRE\public\logo-madre-sin-fondo.png`; `docs/handoff/logo.jpeg` como apoyo. Los HEX salen de la tabla de paleta, no se vuelven a muestrear.
- Componentes:
  - `Button`, `Badge`, `Input`, `Label`, `Select`, `Table`, `Card`, `Separator`: shadcn (instalado), en `components/ui/`.
  - `Image` de `next/image` para logo e isotipo (SVG servido sin optimizar de forma automática).
  - `AppSidebar`: existente (`components/shared/AppSidebar.tsx`), se modifica la cabecera. Fase 2 (R4): en `SidebarHeader`, dos `Image` del logo completo (`/brand/madre-logo.svg` con `dark:hidden` y `/brand/madre-logo-dark.svg` con `hidden dark:block`), ambas ocultas en contraído con `group-data-[collapsible=icon]:hidden`; una `Image` de `/brand/madre-mark.svg` visible solo en contraído (`hidden group-data-[collapsible=icon]:block`); se elimina el `<span>{APP_NAME}</span>` y el import de `APP_NAME` si queda sin uso. Las clases deben resolver bien la combinación tema × contraído (p. ej. envolver cada par en un contenedor que lleve la clase de contraído). Sigue siendo `"use client"` sin JS nuevo: todo por CSS.
  - `BrandReference`: revisado para Fase 2, **sin cambios**. Sus textos no describen el contenido del isotipo (solo «Isotipo sobre fondo claro/oscuro: 96, 24, 28 y 32 px (madre-mark.svg)»), carga el isotipo por ruta (`MARK_SRC`), así que muestra el nuevo automáticamente, y la página se renderiza bajo el layout del dashboard, por lo que la cabecera del sidebar de Fase 2 es visible en la misma pantalla. El `viewBox` del isotipo nuevo debe ser cuadrado para que `MarkSizes` (ancho = alto) no lo deforme ni lo descentre.
  - `app/layout.tsx`: sin cambios en Fase 2; `metadata.icons.icon` ya apunta a `/brand/madre-mark.svg`, que se sobrescribe.
  - `BrandReference`: nuevo, `modules/brand/components/BrandReference.tsx`. Componente de servidor presentacional que compone las secciones; no existe nada equivalente y solo lo usa esta ruta, por eso vive en un módulo y no en `components/shared`.
  - `ColorPalette`: nuevo, `modules/brand/components/ColorPalette.tsx`. Lista de muestras (token, HEX como texto, contraste) renderizadas con clases de token (`bg-primary`, `bg-brand-pink`…). Es el único lugar con HEX y solo como texto visible.
  - `TypeScale`: nuevo, `modules/brand/components/TypeScale.tsx`. Muestra la escala R2.
  - `modules/brand/index.ts`: nuevo, exporta solo `BrandReference`.
  - Logo según tema: dos `Image` con `dark:hidden` y `hidden dark:block` (CSS, sin JS ni `"use client"`).
  - Paneles fijos de la sección Logo (R6): el oscuro es `className="dark bg-background"` (los tokens de `.dark` se aplican al panel con cualquier tema); el claro usa `bg-white`, única excepción a R1, porque con `.dark` en `<html>` ningún token resuelve a claro.
- Fase 3: `public/brand/madre-logo.svg` y `public/brand/madre-logo-dark.svg` (modificados; solo paths de texto y, si hace falta, `viewBox`), según «Textos desde la tipografía (Fase 3)». `AppSidebar` y `BrandReference` sin cambios salvo que cambie la proporción del `viewBox` (solo los valores `width`/`height` del logo; ni clases ni estructura). Ningún componente nuevo ni shadcn.
- Hooks, services, schemas, stores: no aplica.
- Contrato de API: no aplica (sin datos ni endpoints).
- `"use client"`: ninguno nuevo; `AppSidebar` ya lo es.

## Reutilización

- Tokens neutros, sombras, radios, densidad y reducción de movimiento de `app/globals.css` (base verificada en `docs/handoff/05` §5).
- Pila tipográfica `--font-sans` e Inter de `app/layout.tsx` (D20b).
- Shell `app/dashboard/layout.tsx`, `SidebarProvider` y anchos 260/64 px, sin cambios.
- Todos los componentes de UI de la pantalla de referencia ya están instalados en `components/ui/`; no hace falta `npx shadcn add`.
- Tema claro/oscuro/sistema de `modules/account` (`THEME_INIT_SCRIPT`, `UiPreferencesRoot`), sin cambios.

## Tests

Según `docs/SETUP.md` «Unit testing», no se requieren unit tests nuevos: `BrandReference`, `ColorPalette` y `TypeScale` son presentacionales sin lógica, la página solo compone, `globals.css` y los SVG no son unidades testeables, y el cambio de `AppSidebar` es de marcado. Deben seguir pasando los existentes, en particular `lib/navigation.test.ts` (no depende de `APP_NAME`) y `app/page.test.tsx`. Los SVG se verifican con las búsquedas de CA-11 a CA-13. La verificación visual (CA-02, CA-04, CA-08, CA-10) la hace el reviewer y la aprobación final de la paleta y del parecido del logo (CA-05) el usuario/responsable en `/dashboard/brand`.

Fase 2: tampoco requiere unit tests nuevos (cambio de marcado en `AppSidebar` y un activo SVG). Se verifica con CA-17 (búsquedas y tamaño), la inspección de CA-14/CA-18 y la validación visual del usuario (CA-14, CA-15, CA-16). Los tests existentes deben seguir pasando.

Fase 3: sin unit tests nuevos (activos SVG y, como mucho, dos valores numéricos de marcado). Se verifica con CA-21 a CA-24 (inspección, hash del símbolo, búsquedas y tamaño), CA-25 (lint/vitest/build y alcance del diff) y la validación visual del usuario (CA-20, y con ella CA-05).

## Plan de tareas

### Fase 1

- [x] T1 — Tokens de marca (claro/oscuro) y escala tipográfica (R1, R2) · archivos: `app/globals.css` · depende de: — · secuencial (base)
- [x] T2 — Copiar la fuente visual y crear los SVG del logo e isotipo (R3) · archivos: `docs/handoff/logo-madre-sin-fondo.png`, `public/brand/madre-logo.svg`, `public/brand/madre-logo-dark.svg`, `public/brand/madre-mark.svg` · depende de: — · paralelo con T1 (archivos disjuntos; `public/` no es compartido)
- [x] T3 — Shell con marca MADRE: `madre-mark.svg` y nombre en el sidebar, `APP_NAME`, metadata y favicon, retirar `.brand-gradient` (R4, R5) · archivos: `components/shared/AppSidebar.tsx`, `lib/navigation.ts`, `app/layout.tsx`, `app/globals.css` · depende de: T1, T2 · secuencial (archivos compartidos)
- [x] T4 — Pantalla de referencia `/dashboard/brand`, con los tres SVG sobre fondo claro y oscuro (R6, R7, R8) · archivos: `modules/brand/components/BrandReference.tsx`, `modules/brand/components/ColorPalette.tsx`, `modules/brand/components/TypeScale.tsx`, `modules/brand/index.ts`, `app/dashboard/brand/page.tsx` · depende de: T1, T2 · paralelo con T3 (archivos disjuntos, sin dependencia mutua)

Total: 4 tareas, 13 archivos distintos.

### Fase 2 (corrección del logo)

- [x] T5 — Cabecera del sidebar: logo principal completo claro/oscuro en expandido, isotipo en contraído, retirar el texto `APP_NAME` de la cabecera, ajustar la altura sin cambiar 260/64 px (R4; CA-14, CA-16, CA-18) · archivos: `components/shared/AppSidebar.tsx` · depende de: — (usa `madre-logo*.svg` de Fase 1 y la ruta fija de `madre-mark.svg`) · secuencial (archivo compartido de `components/shared/`)
- [x] T6 — Isotipo nuevo: sobrescribir `madre-mark.svg` con el símbolo completo sin texto (siluetas enfrentadas, formas turquesa, corazón con cruz), `viewBox` cuadrado, formato de «Logo en SVG», < 8 KB; engrosar el trazo solo si hace falta a 16-32 px (R3; CA-15, CA-16, CA-17) · archivos: `public/brand/madre-mark.svg` · depende de: — · tras T5 por la regla de archivos compartidos (listas disjuntas; podría ir en paralelo con T5 si el orquestador lo admite, ya que T5 no lee ni escribe el SVG)

Total Fase 2: 2 tareas, 2 archivos. Verificación de cierre (reviewer): CA-17 y CA-19; validación visual del usuario: CA-05, CA-14, CA-15, CA-16.

### Fase 3 (textos del logo desde la tipografía)

- [x] T7 — Regenerar los textos del logo desde la tipografía (Poppins por confirmar, licencia OFL, conversión en scratch), sustituir solo los paths de texto en ambos logos conservando byte a byte los tres paths del símbolo, ajustar el margen del `viewBox` si hace falta, formato y tamaño de «Logo en SVG» (R9; CA-20 a CA-24) · archivos: `public/brand/madre-logo.svg`, `public/brand/madre-logo-dark.svg` · depende de: — · secuencial
- [x] T8 — **Condicional, solo si T7 cambia la proporción del `viewBox`**: actualizar `width`/`height` del logo completo en la cabecera del sidebar y `LOGO.width`/`LOGO.height` en la pantalla de referencia (CA-23) · archivos: `components/shared/AppSidebar.tsx`, `modules/brand/components/BrandReference.tsx` · depende de: T7 (necesita el `viewBox` final) · secuencial. Si la proporción no cambia, T8 se marca como no aplicable y esos archivos no se tocan.

Total Fase 3: 1-2 tareas, 2-4 archivos. Verificación de cierre (reviewer): CA-21 a CA-25; validación visual del usuario: CA-20 y CA-05.

## Preguntas abiertas

1. ¿Puede el centro entregar el vectorial oficial (`.ai`/`.svg`/`.pdf`) del logo y el isotipo? Esta fase usa una recreación SVG para la UI, no el archivo oficial; si llega, sustituye a `public/brand/*.svg` con los mismos nombres (y su variante oscura) en una iteración de esta spec.
2. Rol funcional del rosa y el turquesa: esta spec los limita a elementos gráficos de marca (logo, muestras). ¿Se quiere asignarles algún uso operativo posterior (p. ej. estado «informativo», resaltado de agenda)? Si se decide, va en otra spec con su contraste.
3. Visibilidad de `/dashboard/brand`: queda accesible por URL para cualquier usuario con `dashboard:view` y fuera del menú. ¿Debe restringirse a `users:manage` o retirarse tras la aprobación visual?
4. Tema oscuro del primario: se propone `#8AA0DB` (marino aclarado) con texto oscuro en los botones primarios. ¿El responsable acepta texto oscuro sobre botón primario en oscuro, o prefiere conservar el marino `#21366D` en botones (texto blanco, 11.58:1) y usar `#8AA0DB` solo para enlaces, iconos y foco? La segunda opción requiere separar tokens y se haría en una iteración de esta spec.
5. Cruz del isotipo: para no salir de los cuatro HEX se dibuja como hueco del corazón (blanca sobre fondo claro, del color del fondo en oscuro). ¿Se acepta, o se admite `#FFFFFF` como excepción para que la cruz sea blanca también en tema oscuro?
6. Lema en el sidebar (Fase 3): a ~188 px de ancho útil en la cabecera, el lema mide ~4-5 px de alto y seguirá siendo difícil de leer aunque quede nítido. Opciones: (a) mantener el logo completo en el sidebar, nítido pero diminuto (lo pedido hasta ahora y el comportamiento por defecto de Fase 3); (b) una variante de sidebar sin lema (nuevo SVG y cambio en `AppSidebar`), que iría en una iteración posterior de esta spec. Decide el usuario.
