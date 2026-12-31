# Fase 2 de `availability-templates`: pasadas de calidad de diseño

Alcance: «Mi horario» (`AvailabilityView`, `WeekStrip`, `WeekCalendar`, `BlockEditor`, `SendDialog`).

## Método y límites

- `critique` **DEGRADADO: un solo contexto**. La skill pide dos subagentes aislados; el agente developer no orquesta. La puntuación es una autoevaluación, no una revisión independiente.
- No se guardó la instantánea en `.impeccable/critique/` (fuera de los archivos asignados). No hay `PRODUCT.md` ni `DESIGN.md`: la autoridad visual es el sistema existente.
- Detector `impeccable detect modules/availability`: 0 hallazgos.
- Criterios aplicados: `impeccable` (`critique`, `distill`, `layout`, `adapt`, `polish`), `frontend-design`, `zizi-skills:frontend` (solo lo neutral) y `design-taste-frontend` (solo lo neutral; sin su kit ni sus scripts).
- Capturas: componente real montado con Vite y datos ficticios, con Inter (la fuente que la app usa en Windows), en Chrome. No es la app completa: barra superior y lateral son imitaciones. Teléfono real: NO EJECUTADO.
- `npm run build`: NO EJECUTADO (prohibido en la tarea); tipos con `npx tsc --noEmit`.

## Puntaje `critique` (después de las correcciones)

| # | Heurística | Puntos | Nota |
|---|---|---|---|
| 1 | Estado del sistema | 3 | Línea de estado, punto y diálogo de envío |
| 2 | Lenguaje del usuario | 3 | Palabras del dominio |
| 3 | Control y libertad | 3 | «Deshacer» de un nivel, «Cancelar» |
| 4 | Consistencia | 3 | El editor de plantilla difiere en título y subtítulo |
| 5 | Prevención de errores | 3 | Confirmaciones antes de perder cambios |
| 6 | Reconocer antes que recordar | 3 | Cantidad por día; estado de la semana solo en el nombre accesible |
| 7 | Flexibilidad | 3 | Teclado y arrastre con ratón |
| 8 | Minimalismo | 3 | La barra de edición ocupa tres filas en celular |
| 9 | Recuperación de errores | 3 | Mensaje junto a la acción, sin perder lo armado |
| 10 | Ayuda | 2 | Solo «Ayuda» dentro del menú |
| **Total** | | **29/40** | Bueno |

## Corregido

| Hallazgo | Pasada | Cambio |
|---|---|---|
| 360x640 editando: ningún turno a la vista | adapt, layout | Al cargar, cambiar de semana, de día o a 24 horas, el calendario se desplaza al primer turno del día. Editar no lo mueve |
| «Agregar» medía 28 px con ratón (AC-38) | adapt | 44 px en todos los anchos. La cabecera crece unos 16 px; a 1366x650 siguen las 6 columnas y se ven de 07:00 a 15:00 |
| La hora de un turno quedaba arriba en solo lectura y centrada al editar | polish | Centrada en ambos |
| `workdays` duplicado | polish | Una sola función en `utils/weeks.ts` |

Consecuencia del desplazamiento: las horas anteriores al primer turno quedan arriba, fuera de la vista, hasta que se desplaza el calendario.

## Mediciones (360x800, 360x640 y 1366x650, claro y oscuro)

- Sin desplazamiento horizontal; en celular, sin desplazamiento de página.
- Ningún botón, enlace o campo visible bajo 44x44 (excepciones abajo).
- AC-22: 3 fichas completas y ninguna cortada a 360 px; fichas pasadas con contraste 4.66:1 en claro y 6.52:1 en oscuro.
- Editando a 360x640, con la barra de 173 px, se ve entero el turno de 80 minutos (96 px).

## Excepciones a 44 px

| Elemento | Medida | Por qué se queda |
|---|---|---|
| Turnos cortos | Proporcional: 40 min son 48 px en celular y 32 px desde 1024 px | La altura es la duración (RN-40 de la spec anterior). Con teclado se opera igual |
| Asas de redimensionar | 8 px de alto | Solo con puntero fino (ocultas en táctil); hay alternativa: tocar el turno o Shift y flechas |

## Queda pendiente y por qué

| Hallazgo | Por qué no se corrige aquí |
|---|---|
| La barra de edición ocupa 173 px a 360x640 (alcance, «Deshacer» con la línea, dos botones) | El control «Solo esta semana / Repetir» se conserva hasta la fase 3 (pregunta 24); juntar más filas obliga a recortar textos que fija la spec |
| «Sin horario» y el contador «0» dicen lo mismo en un día vacío | Comportamiento existente y cubierto por pruebas; quitarlo es decisión de spec |
| `TemplateEditor` tiene subtítulo y un título con otro tamaño | Es de la fase 1, fuera de los archivos de esta tarea |
| `CopyDialog` no es hoja inferior como los otros diálogos | Fase 1; ya no se abre desde la semana |
| Borrado de domingos al guardar un borrador | Observación de spec; no se toca |
