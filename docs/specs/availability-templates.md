# Plantillas de horario y semanas que se confirman solas

- Módulo: availability
- Estado: borrador
- ID: SPEC-availability-templates
- Riesgo: alto (esquema de base de datos y migraciones; reglas de quién puede cambiar la disponibilidad; aprobaciones de administrador; en fases posteriores, datos de pacientes y citas). La fase 3 (actual) es de riesgo alto: reemplaza el flujo de escritura y la lectura de la disponibilidad, y el psicólogo deja de tener el plazo del viernes como bloqueo (puede cambiar cualquier fecha propia desde hoy, también de semanas confirmadas, RN-06). Sin migraciones ni cambios en `lib/roles.ts`; usa las tablas de `0015`
- Ruta: SDD-ADVANCED (disparadores: esquema de base de datos, autorización, datos personales)
- Fase actual: 3

## Camino feliz

Psicólogo, en el celular:

1. Completa su plantilla una vez (Lunes a sábado, hora de inicio y fin de cada turno).
2. Recepción reserva hasta 24 sesiones sobre las semanas proyectadas.
3. El viernes mira su semana. Si está bien, no hace nada: a las 18:00 queda confirmada.
4. Atiende y marca la hora de inicio de cada sesión.

Los pasos 2 y 4 dependen de `patients-history` (fases 7 a 9).

## Objetivo

Que el psicólogo declare su disponibilidad una sola vez y solo intervenga cuando algo cambia, y que recepción pueda reservar meses adelante sabiendo qué está confirmado y qué es proyección.

## Relación con `docs/specs/availability-weekly-submission.md`

Esa spec no se edita. Donde difieran, vale esta, desde la fase indicada.

| De la spec anterior | Qué pasa | Desde |
|---|---|---|
| Envío semanal: borrador, envío, diálogo de confirmación, `saveWeeksAction` (RN-06, RN-07, RN-09, RN-31, RN-32) | Se retira. Los cambios se guardan directo, con historial. La revisión para detectar guardados simultáneos (RN-08) se conserva | 3 |
| «Enviar horario», «Enviar cambios», «Editar semana», «Guardar borrador» (RN-27, RN-28) | Se retiran | 3 |
| «Falta enviar», «Sin armar», «Borrador», «Plazo vencido», segunda fila de aviso (RN-42, RN-45, RN-46, AC-94) | Se retiran. Estados nuevos (RN-12) y avisos (RN-13) | 3 y 4 |
| Plazo del viernes 18:00 como límite para enviar (RN-02, RN-04, RN-05) | El viernes 18:00 pasa a ser el momento en que la semana se confirma sola | 3 |
| «Repetir <n> semanas», horizonte de envío (RN-24, RN-33) | Se retiran: la plantilla principal proyecta todas las semanas futuras | 3 |
| Horario habitual inferido que precarga la semana (RN-10) | Solo sirve como sugerencia al crear la plantilla (RN-02) | 1 y 3 |
| «Copiar a…», «Usar la semana anterior», «Usar horario habitual», «Vaciar la semana» (RN-12, RN-34) | Fuera de la semana. Copiar un día queda solo en el editor de plantilla | 2 y 3 |
| Arrastrar y redimensionar en táctil (RN-30); turnos punteados y ✓ (RN-47); dos fichas en celular (RN-48) | Se retiran o cambian (RN-10, RN-11, RN-20) | 2 |
| Deslizar cambia de semana (RN-50) | Pasa a cambiar de día | 4 |
| Palabras, íconos, «Esta semana» y franja de colores (RN-44 a RN-46, AC-94) | Se retiran de la vista (RN-20 a RN-22; detalle abajo) | 2 |
| Fase 3E (pendiente) | El selector de fecha pasa a la fase 4; el aviso al salir se retira (el guardado es directo) | 4 |
| Fase 3F (pendiente) | El punto «Falta enviar» se reemplaza por el punto del viernes (RN-13) | 4 |
| Fases 4 y 5 (ratificación, plantilla única, enviar 26 semanas; migración `0015` de confirmaciones) | Se retiran. La confirmación es automática; hay varias plantillas. `0015` cambia de contenido | 1 y 3 |
| Fase 6 (quién falta) | Deja de aplicar como está: nadie «falta enviar» | — |
| RN-21 y pregunta 45 (solo se reserva sobre semanas confirmadas) | Recepción reserva sobre semanas proyectadas y confirmadas (RN-07) | 7 |
| Citas en solo lectura, 3C «Mi día», 3D y solicitudes | Pasan a las fases 7 a 9 o quedan pendientes. La franja de envío de «Mi día» se retira | — |
| Fase 7 (generar bloques) | No se incluye aquí | — |

No se implementa ninguna tarea pendiente de la spec anterior que esta reemplace.

### Fase 3G: implementada sin commit

Las fases de esta spec modifican los mismos archivos. Antes de la fase 2 conviene que el usuario decida el commit de la 3G como línea base.

| Qué | Decisión |
|---|---|
| `WeekStrip` (tira con `ToggleGroup`, foco, `scrollLeft`, flechas en escritorio) | Se conserva; cambian fichas, ancho y aspecto (fase 2) |
| `WeekStatusBanner` (franja de colores) | Se elimina (fase 2); la reemplaza una línea junto al botón, con `aria-live` en la vista |
| `utils/weekStatus.ts` (fechas y horas en Lima) | Se conservan las utilidades y las marcas; los textos de la franja se reemplazan por la línea de estado (fase 2) |
| Pantalla a alto completo en celular (RN-49), orden de foco de «⋯» y «Profesional» | Se conservan |
| `useWeekSwipe` | Se conserva el mecanismo; pasa a cambiar de día (pregunta 9) |
| Turnos punteados, ✓ y prop `sent` de `WeekCalendar` (RN-47) | Se retiran |
| Textos de envío y aviso «Falta enviar» | Se retiran |
| Cambios de `docs/roadmap-psicologo.md` | Se conservan; el roadmap se actualiza aparte |

### Fase 2: qué reemplaza de la spec anterior

El envío semanal (borrador, «Enviar», «Enviar cambios», «Cancelar», diálogo de envío, «Repetir <n> semanas», plazos y permisos) sigue vigente hasta la fase 3. Esta fase cambia cómo se ve. Desde la fase 2, donde difieran vale la columna derecha.

| Spec anterior | Vale desde la fase 2 |
|---|---|
| RN-44, RN-45; AC-136, AC-138: ficha con rango, ícono, palabra y «Esta semana» | Solo fechas; hoy con relleno, elegida con línea inferior, punto si falta enviar (RN-20, RN-21). El estado queda en el nombre accesible |
| RN-46; AC-139, AC-140, AC-94: franja de colores y segunda fila «Falta enviar tu horario…» con «Ver semana» | Sin franja ni segunda fila: una línea junto al botón (RN-22); la semana siguiente se señala con su punto |
| RN-47; AC-141, AC-142: turnos con ✓ o punteados, leídos como «Enviado» o «Sin enviar» | Un solo color sólido con su horario; no se lee estado en cada turno (RN-11) |
| RN-48; AC-145, AC-148: dos fichas completas y las vecinas asomando | Tres fichas completas (RN-20). RN-49 (pantalla a alto completo) se conserva |
| RN-27, AC-95: «Enviada el <día> a las <hora>.» y «Editar semana» como acción principal | Sin mensaje; «Editar semana» como botón secundario en el mismo lugar (RN-23) |
| RN-28, AC-96: texto «Estás editando. Recepción sigue viendo…» | Solo con cambios en pantalla: «Recepción aún ve lo anterior» (RN-22) |
| RN-30; AC-99, AC-127: «Editar horario» con «Día», «Aplicar», «Cancelar», «Copiar a…»; arrastre táctil | «Inicio», «Fin», «Quitar», «Listo»; sin arrastre táctil (RN-10) |
| RN-34, AC-117: línea «Cargada con…» y «Copiada de…» | Se retira (pregunta 21). El menú «⋯» no cambia |
| RN-36; AC-112, AC-113: «Enviada», «Borrador», «Semana pasada. Solo lectura.», «No hay horario registrado…» a la vista | Calendario sin botones; solo un borrador pasado dice «No se envió» (RN-22) |
| RN-31, AC-101: resumen de lunes a domingo en el envío; rangos de lunes a domingo | Lunes a sábado en la tira, el diálogo y los mensajes (RN-24) |

AC-100 (tocar espacios crea turnos), AC-152 a AC-157 (deslizar cambia de semana) y el menú «⋯» siguen vigentes.

## Alcance y reglas

- Incluye: varias plantillas por psicólogo con una principal; sugerencia desde turnos ya enviados; confirmación automática y proyección; cambios por día y por semana; pantalla «Mi horario» para celular; avisos dentro de la app; «Bloquear día» con aprobación; feriados de Perú; contrato de citas y asistencia con `patients-history`.
- No incluye: correo, SMS, push o WhatsApp automáticos; tareas programadas (cron); rotación automática de plantillas; vacaciones por rango; servicios por psicólogo; crear, mover o reasignar citas (es de `patients-history`); cambios en admisión o `modules/patients`; honorarios; vista mensual; dependencias o componentes shadcn nuevos; importar feriados de un servicio externo.

### Plantillas y semanas

- RN-01: una plantilla es un nombre y turnos de lunes a sábado (hora de inicio y fin, fin posterior, sin superposición; contiguos permitidos). Domingo no se trabaja. Una plantilla guardada tiene al menos un turno. Un psicólogo tiene una o varias (tope técnico supuesto: 10) y exactamente una principal. El nombre se propone desde sus días («Lu-Mi-Vi»), es editable y no se repite.
- RN-02: al crear la primera plantilla, la app la precarga desde el hábito: el conjunto de turnos más repetido de las últimas 4 semanas enviadas, o el horario recurrente anterior (`0011`), sin domingos. Es solo una sugerencia rotulada: nada se guarda sin «Listo» y la app nunca cambia la principal ni una plantilla sola.
- RN-03: cada semana usa una sola plantilla: la elegida para esa semana o, si no hay elección, la principal. No se suman. El psicólogo puede elegir de antemano la de cualquier semana futura.
- RN-04: la semana que empieza el lunes L se confirma sola el viernes L menos 3 días a las 18:00 (America/Lima, hora del servidor). No hay botón «Enviar». Su contenido confirmado es el que había en ese instante: cambiar después la principal o una plantilla no la altera. Completar la plantilla es su confirmación.
- RN-05: al crear la primera plantilla con la semana en curso o la siguiente ya pasadas de plazo, esas semanas toman la plantilla y quedan confirmadas al guardar. Ninguna semana anterior a la semana en curso de ese momento la toma.
- RN-06: un cambio por fecha (turnos de un día concreto) o la elección de plantilla de una semana no alteran ninguna plantilla. Vale en cualquier fecha desde hoy, antes o después de la confirmación. Precedencia de una fecha: bloqueo o feriado, cambio de ese día, plantilla elegida para la semana, semana enviada con el flujo anterior, plantilla principal. Las fechas pasadas son de solo lectura.
- RN-07: toda semana futura se muestra proyectada con la principal (o la elegida) y distinguida de la confirmada. Recepción puede reservar sobre ambas; sin disponibilidad no se reserva. Un paciente tiene como máximo 24 sesiones en el cronograma (lo aplica `patients-history`).
- RN-08: cambiar la principal, una plantilla o la elección de semana no mueve ni cancela citas reservadas.

### Guardado y pantalla

- RN-09: cada cambio de semana o de fecha se guarda directo, sin pasos de envío, con «Deshacer» (que guarda la vuelta atrás y queda también en el historial). La plantilla se guarda con «Listo». Si el dato cambió desde que se cargó, no se escribe y se pide recargar.
- RN-10: en celular no se arrastra ni se redimensiona: tocar un turno abre «Inicio», «Fin», «Quitar» y «Listo»; tocar un espacio agrega un turno. En escritorio con ratón se conserva el arrastre.
- RN-11: los turnos se ven en un solo color sólido con su horario, sin ✓, transparencia ni borde punteado. En celular, el selector de día muestra bajo cada fecha su cantidad de turnos. No hay domingo, ni subtítulo con la fecha repetida («Martes 5»), ni «Copiar a…».
- RN-12: cada semana tiene un estado, que va en el nombre accesible de su ficha (sin ícono ni palabra visibles, RN-21), en este orden de prioridad: «Sin plantilla», «Libre» (ningún turno), «Con cambios» (algún cambio de fecha), «Según plantilla». Una semana que contiene un feriado muestra además «Feriado» (fase 6). «Sin plantilla» es una semana sin plantilla ni horario del flujo anterior; una semana del flujo anterior sin cambios de fecha se lee «Horario enviado antes» (si no tiene turnos, «Libre»). Qué semana está proyectada lo dice la línea de RN-25.
- RN-13: viernes antes de las 18:00 (desde las 00:00): «Hoy a las 6 pm se confirma tu semana del <rango> con la plantilla <nombre>» con «Revisar». Desde las 18:00 no hay aviso ni «confirmada ✓» (pregunta 25). El viernes antes de las 18:00 hay además un punto junto a «Mi horario» en el menú. Sin plantilla no se muestran.
- RN-25 (fase 3; reemplaza la tabla de RN-22): junto a las acciones de la semana hay como máximo una línea de estado, en `text-muted-foreground` y con `aria-live`. En este orden:

  | Semana en pantalla | Línea |
  |---|---|
  | Sin plantilla ni horario anterior, no pasada | «Completa tu plantilla» si es propia; «Sin plantilla» si es ajena |
  | Posterior a la semana en curso y sin confirmar | «Se confirma el vie <d mmm>, 18:00» (viernes anterior, hora de Lima del servidor) |
  | Confirmada, en curso o pasada | ninguna |

  Los errores (`role="alert"`) y «Cambio deshecho.» se muestran en el mismo lugar.
- RN-14: hay selector de fecha. En celular se ve un día, la página no se desplaza y el calendario ocupa todo el alto restante; en escritorio se ve la semana. El aspecto de la tira es el de RN-20.

### Limpieza visual (fase 2)

Minimalista, sin subtítulos. Jerarquía: 1) turnos, 2) acción, 3) semanas.

- RN-20: la ficha de semana muestra solo sus fechas, sin borde ni fondo, salvo: la semana de hoy (la semana en curso) con relleno del color principal; la elegida con una línea inferior, visible también sobre el relleno; las pasadas tenues pero legibles (texto 4.5:1). En celular se ven 3 fichas completas, con la elegida al centro (en los extremos, las tres primeras o las tres últimas), sin flechas. Desde 640 px siguen las flechas «‹» y «›». Cada ficha mide al menos 44 px de alto y sus fechas pueden ocupar dos líneas, sin cortarse.
- RN-21: una ficha lleva un punto si falta enviar (marcas `pending` y `expired` de hoy; no «Sin armar», «Enviada» ni las pasadas). El punto es forma además de color y contrasta 3:1, también sobre el relleno. No hay «Esta semana», «Enviada» ni otras palabras o íconos de estado visibles. El nombre accesible se conserva: «Semana del <rango>, <estado>» y «, esta semana» en la de hoy.
- RN-22: el estado de la semana es una sola línea de texto junto al botón (sin fondo ni ícono), anunciada con `aria-live`, y solo existe cuando hay algo que hacer o algo que se perdería sin ella:

  | Semana | Línea | Botón |
  |---|---|---|
  | Sin enviar, la primera abierta | «Vence vie 18:00» | «Enviar» |
  | Sin enviar, posterior | «Vence vie 15 ene» (el viernes de esa semana) | «Enviar» |
  | Plazo vencido, quien puede cargarla | «Plazo vencido» | «Enviar» |
  | Plazo vencido, bloqueada | «Plazo vencido. Pide a recepción que lo cargue.» | ninguno |
  | Enviada | ninguna | «Editar semana» si puede escribirla; si no, ninguno |
  | Enviada en edición, sin cambios | ninguna | «Cancelar» y «Enviar cambios» |
  | Enviada en edición, con cambios | «Recepción aún ve lo anterior» | «Cancelar» y «Enviar cambios» |
  | Enviada en edición, plazo vencido | «Plazo vencido» | «Cancelar» y «Enviar cambios» |
  | Pasada con borrador sin enviar | «No se envió» | ninguno |
  | Pasada, enviada o sin registro | ninguna | ninguno |

  «Plazo vencido» va en `text-destructive`; el resto, en `text-muted-foreground`. Los errores (`role="alert"`) y «Borrador guardado.» (`role="status"`) se muestran en el mismo lugar, además de la línea, y «Cambio deshecho.» no cambia. La línea no usa el reloj del navegador.
- RN-23: «Editar semana» es un botón secundario (`outline`) donde estaría «Enviar»: en la barra inferior en celular y en la cabecera desde 640 px. «Mi plantilla» pasa a botón `ghost` para no competir con la acción. La barra inferior no se muestra si no tiene ni línea, ni botón, ni «Deshacer».
- RN-24: la semana es de lunes a sábado: rangos («4 al 9 ene»), grilla, selector de día y resumen de envío. Los turnos de domingo guardados no se muestran ni se vuelven a enviar; no se borran en la base fuera de un reenvío.

### Bloqueos, feriados y citas

- RN-15: «Bloquear día» (día completo, un toque desde el día) sin citas exige motivo y aprobación de un administrador; recepción no puede aprobarlo. Con citas sigue el proceso con recepción (RN-18).
- RN-16: el administrador carga los feriados de Perú. Un feriado deja sin disponibilidad a todos. Un psicólogo puede atender en feriado con autorización del administrador.
- RN-17: las citas pendientes de una fecha feriada o bloqueada se muestran «Por reprogramar» y recepción las mueve. Es un estado calculado, no un `status` escrito (contrato CT-03).
- RN-18: un cambio que afecta una cita es una solicitud a recepción, que valida con el paciente y registra la respuesta. Hasta aprobarse, la cita no se mueve. Con fuerza mayor la solicitud no se rechaza: recepción reprograma o reasigna aunque el paciente no acepte fecha. Recepción la ve pendiente en la app; al paciente, sin app, le avisa recepción por teléfono o WhatsApp y marca «Paciente avisado».
- RN-19: toda escritura registra quién, cuándo, valor anterior y nuevo. Toda solicitud o bloqueo registra quién la pidió, motivo, quién decidió, cuándo y resultado. La aplicación no borra historial.

## Actores y matriz de acceso

«Marcado» es recepción, admin o superadmin con la marca de psicólogo.

| Actor | Ver disponibilidad | Editar plantilla, semana y fecha propias | Editar ajenas | Aprobar bloqueo y feriado en que se atiende | Cargar feriados |
|---|---|---|---|---|---|
| Psicólogo | La propia | Sí | No | No | No |
| Recepción | Cualquiera | Si está marcado | Sí (se conserva el permiso actual; pregunta 6) | No | No |
| Admin, superadmin | Cualquiera | Si está marcado | Sí | Sí, nunca la propia (pregunta 13) | Sí |
| `user`, sin sesión, cuenta no activa | No | No | No | No | No |

Sin cambios en `lib/roles.ts`: editar propio es `availability:submit-own`, ajeno `availability:submit-any`, y aprobar o cargar feriados `exceptions:authorize` (ya es solo de administradores). Los nombres de permisos se conservan aunque ya no se «envíe». Sesión, permiso y registro propio se comprueban en el servidor en cada llamada.

## Diseño y dependencias

Rutas sin prefijo: `modules/availability/`.

| Pieza | Origen | Fase |
|---|---|---|
| `app/dashboard/availability/template/page.tsx` | nuevo: no hay ruta de plantilla | 1 |
| `components/TemplateEditor.tsx` | nuevo sobre `Input type="time"`, `Button`, `Label`: lista por día de lunes a sábado, sin grilla | 1 |
| `components/CopyDialog.tsx` | existente; sin fechas obligatorias, lunes a sábado | 1 |
| `components/WeekCalendar.tsx`, `BlockEditor.tsx`, `hooks/useBlockDrag.ts`, `components/AvailabilityView.tsx` | existentes | 2 |
| `components/WeekStrip.tsx`, `utils/weekStatus.ts`, `utils/weeks.ts` | existentes (3G) | 2 |
| `components/WeekStatusBanner.tsx` | se elimina | 2 |
| `components/SendDialog.tsx` | existente; resumen de lunes a sábado. Se elimina en la fase 3 | 2 y 3 |
| `utils/templates.ts` | nuevo: resolver los turnos de una fecha (RN-03 a RN-06); `utils/` no tiene nada que lea plantillas por versión | 3 |
| `utils/weeks.ts`, `components/WeekCalendar.tsx`, `hooks/useBlockDrag.ts` | existentes; horizonte de 26 semanas y días pasados de solo lectura | 3 |
| `components/AvailabilityView.tsx`, `WeekStrip.tsx`, `utils/weekStatus.ts`, `app/dashboard/availability/page.tsx` | existentes; la plantilla de la semana se elige con `Select` dentro de la vista y «Volver a la plantilla» es un `Button`, sin componente nuevo | 3 |
| `hooks/useWeekSwipe.ts` | existente (3G) | 4 |
| `components/shared/AppSidebar.tsx`, `app/dashboard/layout.tsx` | existentes; punto del viernes, cambio mínimo | 4 |

La línea de estado vive en `AvailabilityView`; su texto sale de una función pura `getStatusLine` en `utils/weekStatus.ts`, que reemplaza a `getWeekBanner` y `getReminderText` (fase 2) y sigue RN-25 desde la fase 3. No hay componente nuevo.

UI: `Button`, `Input`, `Label`, `Dialog`, `AlertDialog`, `ToggleGroup`, `DropdownMenu`, `Select`: shadcn (instalado). Selector de fecha: `Input type="date"`. Íconos: `lucide-react`. Sin instalaciones.

Reutilización: `scheduleSchema`, `getUsualSchedule`, `getWeekDeadline`, `getProfessional`, `listProfessionals`, `IS_PROFESSIONAL`, `AvailabilityError`, el patrón de sentencia única con control de revisión de `saveWeeks`, y `requirePermission`, `getActor`, `can`, `getDb`.

Calidad de las pantallas (fases 1 a 6): pasadas de `/impeccable adapt`, `polish` y `critique` (en la fase 2, además `distill` y `layout`) y de las skills `zizi-skills:frontend` (está orientada a Vue: solo aplican sus criterios neutrales, como estados de carga y error y tema claro y oscuro) y `design-taste-frontend`, sobre el sistema visual existente; capturas reales en móvil (360x800) y escritorio (1366x650) como evidencia. No se ejecuta `npm run build` mientras haya un `next start` en el puerto 3000: en ese caso se usa `npx tsc --noEmit` y el build figura como NO EJECUTADO.

## Contratos y datos

### Fase 1

```ts
type Template = { id: string; name: string; intervals: Schedule };
type TemplateSet = { revision: number; templates: Template[]; principalId: string };

const templateSchema = z.strictObject({
  id: z.uuid(),
  name: z.string().trim().min(1).max(30),
  intervals: scheduleSchema, // refinements: at least one, weekday 1..6
});
const saveTemplatesSchema = z.strictObject({
  professionalId: z.uuid(),
  revision: z.number().int().min(0), // 0: no templates yet
  templates: z.array(templateSchema).min(1).max(10), // unique ids and names
  principalId: z.uuid(), // one of templates
});
getTemplateSet(professionalId: string): Promise<TemplateSet | null>;
getTemplateSuggestion(professionalId: string): Promise<Schedule | null>; // RN-02
saveTemplatesAction(input: unknown): Promise<ActionResult>;
```

### Fase 3

```ts
type DaySource = "day" | "week" | "legacy" | "principal" | "none";
// Named apart from the current WeekState so both can coexist until the old flow is removed.
type ResolvedWeek = {
  weekStart: string;
  deadline: string; // ISO
  past: boolean;
  confirmed: boolean; // deadline passed and source is not "none"
  source: Exclude<DaySource, "day">; // what the week rests on, day changes apart
  intervals: Schedule; // effective ones, weekday 1..6
  templateName: string | null; // null when source is "legacy" or "none"
  templateId: string | null; // explicit choice for this week
  choiceRevision: number;
  dayRevisions: number[]; // Monday to Saturday
  changedDays: number[];
};
// 8 past weeks, the current one and the 26 that follow, oldest first.
getResolvedWeeks(professionalId: string, now: Date): Promise<ResolvedWeek[]>;
chooseWeekTemplateAction(input: { professionalId; weekStart; templateId: string | null; revision }): Promise<ActionResult>;
saveDaysAction(input: {
  professionalId;
  days: { date; intervals: Interval[] | null; revision }[]; // 1..6, atomic; null: back to the template
}): Promise<ActionResult>;
```

Validación en servidor, con la hora de Lima: `saveDaysAction` acepta fechas de lunes a sábado, sin repetir, desde hoy (incluido) hasta el sábado de la semana 26; `chooseWeekTemplateAction` solo semanas posteriores a la semana en curso y hasta la 26 (la semana en curso ya está confirmada; sus días se cambian por fecha), con un `templateId` del conjunto vigente o `null`. `intervals` cumple `scheduleSchema` con el `weekday` de su fecha y admite arreglo vacío. «Deshacer» envía el valor anterior: la elección previa, o por fecha los turnos previos (`null` si no tenía cambio). `saveTemplatesAction` pasa a revalidar también `/dashboard/availability`.

El contenido de la plantilla de una semana se lee de la última versión con `changed_at` no posterior al corte: ahora si el plazo no venció; si venció, el mayor entre el plazo y la última elección explícita de esa semana. Si no había versión al corte, vale la primera solo en los casos de RN-05. Así la confirmación no necesita cron ni escritura a las 18:00.

### Migración `db/migrations/0015_availability_templates.sql` (fase 1)

Solo crea tablas, todas de solo inserción (la fila vigente es la de mayor `revision`, y el resto es el historial). No modifica datos ni tablas existentes. Down manual en comentario.

| Tabla | Columnas y constraints |
|---|---|
| `availability_template_sets` | `professional_id uuid`, `revision int > 0`, `templates jsonb` (arreglo), `principal_id uuid`, `actor_id text` no vacío, `changed_at timestamptz default now()`; PK `(professional_id, revision)` |
| `availability_week_choices` | `professional_id`, `week_start date` (lunes), `revision`, `template_id uuid` nulo (vuelve a la principal), `actor_id`, `changed_at`; PK `(professional_id, week_start, revision)` |
| `availability_day_changes` | `professional_id`, `day date` (`isodow` de 1 a 6), `revision`, `intervals jsonb` nulo o arreglo (nulo vuelve a la plantilla), `actor_id`, `changed_at`; PK `(professional_id, day, revision)` |

Sin FK a `app_users`, como los historiales existentes: el registro sobrevive a la cuenta. Las dos últimas se usan desde la fase 3; van juntas porque solo hay dos números asignados (pregunta 16). La clave primaria rechaza dos guardados simultáneos de la misma revisión.

### Migración `db/migrations/0016_availability_exceptions.sql` (fases 5 y 6; se detalla y se lista al pasar a la fase 5)

| Tabla | Contenido |
|---|---|
| `availability_requests` | profesional, tipo (`block_day`), fecha, motivo no vacío, estado (`pending`, `approved`, `rejected`, `cancelled`), solicitado por y cuándo, decidido por y cuándo, comentario del resultado. Una decisión solo actualiza una fila `pending`; nunca se borra; una sola pendiente o aprobada por profesional y fecha |
| `availability_holidays` | fecha, nombre, activo, revisión, quién y cuándo (solo inserción) |
| `availability_holiday_authorizations` | profesional, fecha, permitido, revisión, quién y cuándo (solo inserción) |

Los avisos a pacientes y las citas afectadas necesitan una tabla ligada a `package_sessions`: se define en la fase 8, con número por asignar.

### Datos existentes

| Dato | Qué pasa |
|---|---|
| Semanas enviadas (`availability_weeks`, estado `submitted`) actuales o futuras | Se leen y tienen precedencia sobre la principal hasta que el psicólogo cambie esa semana o fecha (RN-06). No se migran ni se borran |
| Semanas enviadas pasadas | Se siguen viendo en solo lectura |
| Borradores | Se conservan en la base y dejan de usarse (pregunta 15) |
| Turnos de domingo (semanas, recurrente `0011`) | Se conservan en la base; no se muestran como disponibilidad, no se sugieren y no se pueden crear |
| `availability_schedules` (`0011`) | Solo fuente de sugerencia |
| `availability_week_changes` | Queda como historial; no se escribe más |
| Psicólogo sin plantilla | Sus semanas futuras muestran solo lo enviado antes; el resto, sin disponibilidad |

La aprobación de esta spec no autoriza aplicar migraciones en una base real, compartida o de producción: requiere una orden expresa. Se prueban en una base local o desechable.

### Contratos con `patients-history` (fases 7 a 9; sin código aquí)

`package_sessions` (`0014`) y duración, grupo y participantes (`0017`) no están en esta rama. Según `docs/roadmap-psicologo.md`, `patients-history` crea y edita citas; horarios escribe solo `status`.

| Contrato | Lo ofrece | Contenido |
|---|---|---|
| CT-01 `getAvailability(professionalId, from, to)` | horarios | Por fecha: turnos, `confirmed` o `projected`, y motivo de no disponibilidad (feriado, bloqueo, bloqueo pendiente). Recepción solo reserva una sesión que entra completa en un turno |
| CT-02 `listSessions(professionalId, from, to)` | patients-history | Id, fecha, inicio, duración, grupo, estado, paciente, servicio y número de sesión. Sin notas, diagnóstico, motivo de consulta ni cobros |
| CT-03 «Por reprogramar» | ambos | Cita `pending` en fecha feriada o bloqueada; calculado, sin columna |
| CT-04 Margen | patients-history | Sesión de 40 min; recomendado 10 a 15 de margen; con menos de 10 entre citas del mismo profesional no se guarda. Excepción: `is_group` con igual inicio y duración. El importador carga y marca |
| CT-05 Inicio y asistencia | horarios | El psicólogo marca la hora de inicio de cada sesión; recepción confirma la asistencia; la marca sin confirmar no cuenta |
| CT-06 Máximo | patients-history | Hasta 24 sesiones por paciente en el cronograma |

## No funcionales

- Zona horaria America/Lima con la hora del servidor; el navegador no decide plazos ni el viernes.
- Accesibilidad: cada estado con texto; objetivos táctiles de 44 px; sin desplazamiento horizontal a 360 px; uso completo con teclado.
- Privacidad: el psicólogo nunca recibe datos clínicos ni de cobro; los motivos de bloqueo solo los ven su autor, recepción y administración; en consola solo se registra el código del error.

## Fallos, seguridad y recuperación

| Fallo o amenaza | Detección | Respuesta | Recuperación |
|---|---|---|---|
| Id ajeno en acción o URL | Registro propio en servidor | Rechazo genérico o se ignora | No requiere |
| Guardado simultáneo o toques seguidos | Revisión en la clave primaria; guardados en serie en el cliente | No se escribe; «El horario cambió mientras tanto. Recarga la página.» | Recargar |
| Cambio de fecha pasada o domingo | Validación en servidor | Rechazo | No requiere |
| Sin conexión al guardar | Falla la llamada | La pantalla vuelve a lo guardado y avisa | Reintentar |
| Cambio accidental por un toque | Visible al instante | «Deshacer» | El historial conserva el valor anterior |
| Recepción aprueba un bloqueo o carga un feriado | `exceptions:authorize` en servidor | Rechazo | No requiere |
| Administrador aprueba su propio bloqueo | Comparación de actor | Rechazo | Otro administrador |
| Doble decisión sobre una solicitud | Actualización condicionada a `pending` | La segunda se rechaza | Recargar |
| Reserva fuera de disponibilidad | CT-01 en la escritura de `patients-history` | Rechazo | No requiere |
| Error de base de datos | Excepción | Mensaje genérico, sin escritura parcial | Reintentar |
| Revertir el código de una fase | — | El código anterior ignora las tablas nuevas y sigue leyendo las antiguas | Los cambios hechos con el flujo nuevo no se ven en el anterior |

## Criterios de aceptación

### Fase 1: plantillas

- [x] AC-01 (RN-01) Dado un psicólogo sin plantillas, cuando carga turnos de lunes, miércoles y viernes y pulsa «Listo», entonces queda una plantilla «Lu-Mi-Vi» marcada como principal y al recargar se ve igual.
- [x] AC-02 (RN-01) Dadas dos plantillas, cuando marca otra como principal, entonces hay exactamente una principal; puede copiar un día a otros días de lunes a sábado al llenarla.
- [x] AC-03 (RN-01, negativo) Una plantilla vacía, con fin no posterior, superpuesta, con domingo, con nombre repetido o una principal que no existe se rechaza en servidor sin escribir.
- [x] AC-04 (RN-02) Dado un psicólogo con semanas enviadas, la primera plantilla aparece precargada con el patrón más repetido y rotulada como sugerencia; salir sin «Listo» no escribe nada.
- [x] AC-05 (RN-19) Cada guardado deja una revisión con quién, cuándo y el contenido completo; la anterior se conserva.
- [x] AC-06 (negativo) Un psicólogo no lee ni escribe plantillas ajenas; `user` y sin sesión son rechazados.
- [x] AC-07 (RN-09, negativo) Dos guardados sobre la misma revisión: el segundo no escribe y pide recargar.
- [ ] AC-08 Dado 360x800, el editor se completa sin desplazamiento horizontal, con botones de 44 px y sin usar arrastre; en esta fase ningún texto afirma que la plantilla ya confirma semanas.

### Fase 2: calendario para celular y limpieza visual

- [x] AC-09 (RN-10) En táctil, tocar un turno abre «Inicio», «Fin», «Quitar» y «Listo»; tocar un espacio agrega un turno; deslizar el dedo nunca mueve ni redimensiona uno. Con ratón el arrastre sigue funcionando. Con teclado, Enter abre el editor y las flechas no llevan un turno al domingo.
- [x] AC-10 (RN-11) Los turnos son de un solo color sólido con su horario, enviados o no, sin punteado, ✓ ni transparencia; en celular cada día muestra su cantidad y no la repite en una cabecera con la fecha; no hay columna ni selector de domingo, ni «Copiar a…».
- [x] AC-11 (RN-09) Quitar un turno ofrece «Deshacer», que lo restaura.
- [x] AC-12 (RN-24, negativo) Una semana guardada con domingo se abre sin error, sin cambios pendientes; el domingo no se muestra, no figura en el diálogo de envío y no se vuelve a enviar.
- [x] AC-22 (RN-20) A 360x800 se ven 3 fichas completas y sin flechas; la de hoy tiene relleno principal aunque se mire otra; la elegida, línea inferior (también si es la de hoy); las pasadas son tenues con contraste de 4.5:1, en claro y oscuro.
- [x] AC-33 (RN-20, RN-21) Cada ficha muestra solo sus fechas; las que faltan enviar llevan un punto y ninguna otra; no hay «Esta semana», «Enviada» ni íconos; un lector de pantalla oye rango, estado y «esta semana».
- [x] AC-34 (RN-22) Cada fila de la tabla muestra exactamente su línea y su botón; no hay franja de colores, segunda fila, «Ver semana», «Enviada el…» ni línea «Cargada con…».
- [x] AC-35 (RN-23) Una semana enviada no muestra mensaje y ofrece «Editar semana» como botón secundario; al pulsarlo se edita como hoy, con «Cancelar» y «Enviar cambios». Una bloqueada o pasada no lo ofrece.
- [x] AC-36 (RN-22, negativo) Un envío o guardado fallido muestra su mensaje junto al botón o en el diálogo sin perder lo armado; el diálogo de envío, «Repetir <n> semanas», «Guardar borrador» y las confirmaciones por cambios sin guardar se comportan como antes.
- [x] AC-37 (RN-24) Los rangos van de lunes a sábado en tira, diálogo y mensajes; a 1366x650 se ven 6 columnas.
- [x] AC-38 A 360x640, 360x800 y 1366x650, en claro y oscuro: sin desplazamiento horizontal ni de página en celular, objetivos de 44 px, foco visible, y los turnos destacan sobre la acción y la acción sobre las semanas (capturas y `critique`).

### Fase 3: semana según plantilla, sin «Enviar»

Se verifican en pantalla al cerrar la entrega 3B; la 3A verifica su parte de servidor (AC-13 a AC-15, AC-19, AC-20).

- [ ] AC-13 (RN-03) Con dos plantillas, una semana sin elección muestra la principal; al elegir la otra para esa semana muestra solo sus turnos y las demás semanas no cambian.
- [ ] AC-14 (RN-04) El viernes a las 17:59:59 la semana siguiente refleja un cambio de principal; a las 18:00:00 figura confirmada y un cambio posterior de principal o de plantilla no la altera.
- [ ] AC-15 (RN-05) Al crear la primera plantilla un sábado, la semana en curso y la siguiente la toman y figuran confirmadas; las anteriores no.
- [ ] AC-16 (RN-06, RN-09) Al cambiar los turnos de un martes dentro de 5 semanas, se guarda sin botón de envío, ese martes cambia y la plantilla y los demás martes no; «Deshacer» y «Volver a la plantilla» lo revierten.
- [ ] AC-17 (RN-07) Cualquier semana futura muestra turnos proyectados con la principal y se distingue de una confirmada.
- [ ] AC-18 (RN-06) Una semana enviada con el flujo anterior conserva sus turnos hasta que se cambie; una pasada se ve en solo lectura.
- [ ] AC-19 (RN-06, negativo) Una fecha pasada, un domingo, un id ajeno o una plantilla inexistente se rechazan en servidor sin escribir, aunque se llame la acción directamente.
- [ ] AC-20 (RN-19) Cada elección de semana y cambio de fecha deja quién, cuándo, anterior y nuevo.
- [ ] AC-21 (RN-12) No existen «Enviar», «Guardar borrador», «Editar semana», «Repetir», «Vence» ni el punto de «falta enviar»; el nombre accesible de cada ficha dice su estado según RN-12, sin palabra ni ícono visibles.
- [ ] AC-39 (RN-25) Cada fila de la tabla muestra exactamente su línea; una semana confirmada, en curso o pasada no muestra ninguna.
- [ ] AC-40 (RN-06, negativo) En la semana en curso, los días anteriores a hoy no se agregan, editan, mueven ni quitan (toque, ratón y teclado); hoy sí.

### Fase 4: fecha, día y avisos

- [ ] AC-23 (RN-14) Elegir una fecha abre su semana y su día; a 360x800 y 360x640 la página no se desplaza y se ve un día; a 1366x650, la semana.
- [ ] AC-24 (RN-14) Deslizar de lado sobre el calendario cambia de día sin crear ni abrir turnos (sujeto a la pregunta 9).
- [ ] AC-25 (RN-13) El viernes a las 00:00 y 17:59 se ve el aviso previo con «Revisar» y el punto del menú; a las 18:00, ningún aviso ni punto.
- [ ] AC-26 (RN-13, negativo) De lunes a jueves, sin plantilla o para otro rol no hay aviso ni punto, ni consulta nueva a la base de datos de lunes a jueves.

### Fase 5: bloquear día

- [ ] AC-27 (RN-15) Dado un día sin citas, «Bloquear día» con motivo crea una solicitud pendiente; al aprobarla un administrador, la fecha queda sin disponibilidad.
- [ ] AC-28 (RN-15, negativo) Sin motivo no se crea; recepción y el propio solicitante no pueden decidirla; una decidida no se vuelve a decidir.
- [ ] AC-29 (RN-19) Queda registrado solicitante, motivo, decisor, fecha y resultado, también al rechazar o cancelar.

### Fase 6: feriados

- [ ] AC-30 (RN-16) Un feriado cargado deja la fecha sin disponibilidad para todos y la ficha muestra «Feriado».
- [ ] AC-31 (RN-16) Con autorización del administrador, ese psicólogo tiene sus turnos en el feriado y los demás no.
- [ ] AC-32 (RN-16, negativo) Recepción y psicólogo no cargan feriados ni autorizan; quitar un feriado conserva el historial.

Las fases 7 a 9 no tienen AC hasta que existan los contratos CT-01 a CT-06.

## Trazabilidad

| RN | Contrato o tabla | AC | Prueba |
|---|---|---|---|
| RN-01 | `saveTemplatesSchema`, `availability_template_sets` | AC-01 a AC-03 | schema, servicio, editor |
| RN-02 | `getTemplateSuggestion` | AC-04 | servicio, editor |
| RN-03 a RN-05 | `utils/templates.ts`, `availability_week_choices` | AC-13 a AC-15 | `utils/templates.test.ts` |
| RN-06 | `availability_day_changes`, `saveDaysAction` | AC-16, AC-18, AC-19 | templates, acción, servicio |
| RN-07 | resolución por fecha, CT-01 | AC-17 | templates, vista |
| RN-08 | contrato CT-01 (las citas no se tocan) | fase 7 | contrato |
| RN-09 | revisiones | AC-07, AC-11, AC-16 | servicio, vista |
| RN-10, RN-11 | `WeekCalendar`, `useBlockDrag`, `BlockEditor` | AC-09 a AC-12 | componentes, teléfono real |
| RN-12 | `getWeekMark` | AC-21 | weekStatus, tira |
| RN-13 | `weekStatus`, `AppSidebar` | AC-25, AC-26 | weekStatus, menú, layout |
| RN-25 | `getStatusLine`, vista | AC-39 | weekStatus, vista |
| RN-06 (días pasados) | `WeekCalendar`, `useBlockDrag` | AC-40 | calendario |
| RN-14 | `useWeekSwipe`, vista | AC-23, AC-24 | componentes, verificación visual |
| RN-20, RN-21 | `WeekStrip`, `getWeekMark` | AC-22, AC-33 | tira, verificación visual |
| RN-22, RN-23 | `getStatusLine`, vista | AC-34 a AC-36, AC-38 | weekStatus, vista |
| RN-24 | `weekRange`, `WeekCalendar`, `SendDialog` | AC-12, AC-37 | weeks, calendario, diálogo, vista |
| RN-15 | `availability_requests` | AC-27, AC-28 | schema, servicio, acción |
| RN-16 | `availability_holidays` y autorizaciones | AC-30 a AC-32 | servicio, acción, templates |
| RN-17, RN-18 | CT-02, CT-03 | fases 7 y 8 | contrato |
| RN-19 | tablas de solo inserción y solicitudes | AC-05, AC-20, AC-29 | servicio, SQL desechable |

## Tests

TDD: la prueba de cada AC falla antes del código. Reloj inyectado o `vi.setSystemTime`; `getDb` mockeado.

| Unidad | Casos |
|---|---|
| `schemas/availability.schema.test.ts` | plantilla vacía, domingo, superpuesta, contigua, nombres e ids repetidos, principal inexistente, tope 10 y 11; fechas pasadas y domingo |
| `services/availability.service.test.ts` | revisión nueva y en conflicto, sugerencia sin domingo (patrón, recurrente, nada), lecturas de la fase |
| `actions/availability.actions.test.ts` | cada actor, propio y ajeno, sesión ausente, error genérico, revalidación |
| `utils/templates.test.ts` | precedencia completa, 17:59:59 y 18:00:00 de Lima, primera plantilla pasado el plazo, elección después del plazo, plantilla borrada, semana enviada anterior, cambio de año |
| `utils/weeks.test.ts`, `utils/weekStatus.test.ts` (fase 2) | rango lunes a sábado con cambio de mes y año; cada fila de RN-22, con hora de Lima; marcas con punto |
| Componentes | editor (agregar, quitar, copiar, «Listo», sugerencia), grilla táctil y con ratón, sin domingo y sin estado en turnos, editor de turno de 4 controles, tira (solo fechas, punto, nombre accesible), línea de estado y botón por caso, envío sin domingo, «Deshacer», menú con punto |
| Fase 3 | resolución de 27 semanas, `source` de cada caso; fecha de ayer, hoy, domingo y semana 27; elegir la semana en curso se rechaza; guardados en serie y revisión en conflicto; días pasados en el calendario; `page.test.tsx` con la lectura nueva y sin el permiso de carga tardía |
| Verificación visual y teléfono real | AC-08 a AC-10, AC-16, AC-17, AC-22 a AC-24, AC-38 a AC-40, con capturas. Lo no ejecutado, NO EJECUTADO |
| SQL en base desechable, con orden expresa | constraints, claves y down de `0015` y `0016` |

Las pruebas de envío que se retiran se eliminan con su código; las que cubren comportamiento que sigue vigente se adaptan sin debilitarlas.

## Matriz de pruebas

| Cambio | Unit | Integración | E2E / manual | Seguridad | Migración / rollback |
|---|---|---|---|---|---|
| Esquema | Schema y servicio | SQL desechable | No | No aplica | Up y down en base desechable |
| Permisos y aprobaciones | Acciones y páginas | Sesión por rol en UAT | Acceso por perfil | IDOR, escalada, autoaprobación, cuenta revocada | No |
| Confirmación por plazo | Utils con reloj | No | UAT un viernes o con reloj de prueba | No | No |
| Pantalla | Componentes | No | 360x640, 360x800, 1366x650, teléfono real | No | No |

## Archivos sensibles

La fase 3 (actual) no tiene archivos sensibles: no toca `db/`, `lib/roles.ts`, `lib/db*` ni rutas con `auth`. La migración `0015` se creó en la fase 1 y no se vuelve a tocar; publicar la 3B requiere que esté aplicada en esa base, con orden expresa. La fase 5 listará `0016` cuando pase a ser la actual. No hay cambios de gobierno ni de `lib/roles.ts`.

## Plan de tareas

Rutas sin prefijo: `modules/availability/`; `app/`, `db/`, `lib/` y `components/shared/` van desde la raíz. Una fase por sesión.

### Fase 1
Plantillas (17 archivos; cuatro son cambios mínimos)

- [x] T1 — Migración de plantillas, semanas y fechas · archivos: `db/migrations/0015_availability_templates.sql` · depende de: — · paralelo (con T2)
- [x] T2 — Schemas y tipos de plantilla · archivos: `schemas/availability.schema.ts`, `schemas/availability.schema.test.ts`, `types/availability.types.ts` · depende de: — · paralelo (con T1)
- [x] T3 — Lectura, sugerencia, guardado con revisión y acción · archivos: `services/availability.service.ts`, `services/availability.service.test.ts`, `actions/availability.actions.ts`, `actions/availability.actions.test.ts` · depende de: T2 · secuencial
- [x] T4 — Editor de plantilla y copia de día sin domingo · archivos: `components/TemplateEditor.tsx`, `components/TemplateEditor.test.tsx`, `components/CopyDialog.tsx`, `components/CopyDialog.test.tsx` · depende de: T2 · paralelo (con T3)
- [x] T5 — Ruta, exportaciones y enlace «Mi plantilla» · archivos: `app/dashboard/availability/template/page.tsx`, `app/dashboard/availability/template/page.test.tsx`, `index.ts`, `server.ts`, `components/AvailabilityView.tsx` · depende de: T3, T4 · secuencial

### Fase 2
Calendario para celular y limpieza visual (18 archivos: dos se eliminan y en `weeks.ts`, `weeks.test.ts`, `actions.test.ts` y `SendDialog` el cambio es mínimo; funciona con el flujo actual)

- [x] T6 — Rango de lunes a sábado y texto de la línea de estado (`getStatusLine`, sin retirar aún lo que usa la vista) · archivos: `utils/weeks.ts`, `utils/weeks.test.ts`, `utils/weekStatus.ts`, `utils/weekStatus.test.ts`, `actions/availability.actions.test.ts` · depende de: — · secuencial (base)
- [x] T7 — Tira de 3 fichas: solo fechas, hoy, elegida y punto · archivos: `components/WeekStrip.tsx`, `components/WeekStrip.test.tsx` · depende de: T6 · paralelo (con T8 y T9)
- [x] T8 — Grilla de lunes a sábado, turnos sólidos, cantidad por día, sin «Copiar a…», sin arrastre táctil ni selección que solo servía para él; el «Agregar» del día en celular no ocupa fila y sigue disponible para teclado y lector de pantalla · archivos: `components/WeekCalendar.tsx`, `components/WeekCalendar.test.tsx`, `hooks/useBlockDrag.ts` · depende de: T6 · paralelo (con T7 y T9)
- [x] T9 — Editor de turno de cuatro controles y resumen de envío de lunes a sábado · archivos: `components/BlockEditor.tsx`, `components/BlockEditor.test.tsx`, `components/SendDialog.tsx`, `components/SendDialog.test.tsx` · depende de: T6 · paralelo (con T7 y T8)
- [x] T10 — Vista: línea y botón, «Editar semana» secundario, «Mi plantilla» `ghost`, domingo filtrado, «Deshacer», texto de «Ayuda» sin arrastre táctil ni copia; retira la franja y los textos sin uso; capturas y pasadas de calidad · archivos: `components/AvailabilityView.tsx`, `components/AvailabilityView.test.tsx`, `components/WeekStatusBanner.tsx`, `components/WeekStatusBanner.test.tsx`, `utils/weekStatus.ts`, `utils/weekStatus.test.ts` · depende de: T7, T8, T9 · secuencial

### Fase 3
Semana según plantilla, sin «Enviar» (requiere fases 1 y 2). Son unos 30 archivos distintos con las eliminaciones y la limpieza, así que se hace en tres entregas, una por sesión, cada una dentro del límite de 5 tareas y ~15 archivos. La aprobación de la fase 3 cubre las tres.

#### Entrega 3A: base nueva, sin cambio visible (15 archivos)
Solo agrega: la pantalla y el envío actuales siguen igual y nada llama todavía a las acciones nuevas. Puede publicarse sola.

- [ ] T11 — Resolución por fecha, tipos y horizonte · archivos: `utils/templates.ts`, `utils/templates.test.ts`, `types/availability.types.ts`, `utils/weeks.ts`, `utils/weeks.test.ts` · depende de: — · paralelo (con T13)
- [ ] T12 — Lectura `getResolvedWeeks`, guardado por fecha y elección de plantilla · archivos: `schemas/availability.schema.ts`, `schemas/availability.schema.test.ts`, `services/availability.service.ts`, `services/availability.service.test.ts`, `actions/availability.actions.ts`, `actions/availability.actions.test.ts`, `server.ts` · depende de: T11 · secuencial (paralelo con T13)
- [ ] T13 — Días pasados de solo lectura en el calendario (prop opcional) · archivos: `components/WeekCalendar.tsx`, `components/WeekCalendar.test.tsx`, `hooks/useBlockDrag.ts` · depende de: — · paralelo (con T11 y T12)

#### Entrega 3B: cambio de pantalla y retiro del envío (12 archivos, dos se eliminan)
Se publica entera: lectura nueva, guardado directo y retiro de `saveWeeksAction` van juntos, para que ni una pestaña abierta pueda escribir semanas «enviadas», que tienen precedencia sobre la principal.

- [ ] T14 — Estados de ficha sin punto de envío y línea de RN-25 · archivos: `utils/weekStatus.ts`, `utils/weekStatus.test.ts`, `components/WeekStrip.tsx`, `components/WeekStrip.test.tsx` · depende de: entrega 3A · secuencial (base)
- [ ] T15 — Vista con guardado directo, «Deshacer», elección de plantilla y «Volver a la plantilla»; página con `getResolvedWeeks` y `getTemplateSet`; retira `SendDialog` y `saveWeeksAction`; capturas y pasadas de calidad · archivos: `components/AvailabilityView.tsx`, `components/AvailabilityView.test.tsx`, `components/SendDialog.tsx`, `components/SendDialog.test.tsx`, `app/dashboard/availability/page.tsx`, `app/dashboard/availability/page.test.tsx`, `actions/availability.actions.ts`, `actions/availability.actions.test.ts` · depende de: T14 · secuencial

#### Entrega 3C: limpieza del código sin uso (10 archivos)
Sin cambio de comportamiento; las tablas y sus datos se conservan.

- [ ] T16 — Retirar `saveWeeks`, `getPlanningWeeks`, `saveWeeksSchema`, `SaveWeeksInput`, `WeekState`, `getWritableWeeks`, `getPreviousWeek` y `diffSchedule`, con sus pruebas · archivos: `services/availability.service.ts`, `services/availability.service.test.ts`, `server.ts`, `schemas/availability.schema.ts`, `schemas/availability.schema.test.ts`, `types/availability.types.ts`, `utils/weeks.ts`, `utils/weeks.test.ts`, `utils/calendar.ts`, `utils/calendar.test.ts` · depende de: entrega 3B · secuencial

`index.ts` no cambia: la vista importa las acciones directamente y no exporta nada de lo retirado.

### Fase 4
Fecha, día y avisos (12 archivos)

- [ ] T17 — Menú con punto · archivos: `components/shared/AppSidebar.tsx`, `components/shared/AppSidebar.test.tsx` · depende de: — · secuencial (base)
- [ ] T18 — 52 semanas atrás y textos del viernes · archivos: `utils/weeks.ts`, `utils/weeks.test.ts`, `utils/weekStatus.ts`, `utils/weekStatus.test.ts` · depende de: T17 · paralelo (con T19)
- [ ] T19 — Deslizar por día · archivos: `hooks/useWeekSwipe.ts`, `hooks/useWeekSwipe.test.ts` · depende de: — · paralelo (con T18)
- [ ] T20 — Vista (selector de fecha, avisos) y layout · archivos: `components/AvailabilityView.tsx`, `components/AvailabilityView.test.tsx`, `server.ts`, `app/dashboard/layout.tsx` · depende de: T17, T18, T19 · secuencial

### Fase 5
Bloquear día. Se detalla (archivos exactos y ruta sensible `0016`) antes de ser la actual. Previsión: migración; schema, servicio y acción; resolución por fecha; botón en la vista; lista de decisiones en `app/dashboard/availability/exceptions/`, enlazada desde «Disponibilidad» sin tocar `lib/navigation.ts`.

### Fase 6
Feriados y autorización para atender. Previsión: carga y autorización en la misma ruta de excepciones, resolución por fecha y ficha «Feriado».

### Fase 7
Disponibilidad para reservar y citas en «Mi horario» (CT-01 a CT-04, CT-06). No aprobable hasta integrar `0014` y `0017`.

### Fase 8
Solicitudes con cita, fuerza mayor y «Paciente avisado» (RN-17, RN-18). No aprobable hasta la fase 7 y acordar quién escribe el cambio de cita.

### Fase 9
Hora de inicio, confirmación de asistencia (CT-05) y sugerencias de plantilla desde pacientes atendidos. No aprobable hasta las fases 7 y 8 y las dependencias de asistencia del roadmap.

## Preguntas abiertas

Si se aprueba sin cambios, vale lo propuesto en las preguntas de la fase aprobada. «Contradicción» y «hueco» señalan puntos de las decisiones recibidas que no se resuelven en silencio.

1. (Fase 3, contradicción) Las plantillas «se alternan», pero sin hacer nada vale la principal. Quien alterna tendría que elegir semana por medio, y la proyección para recepción usaría la principal en semanas que serán de la otra. ¿Hace falta rotación automática? Propuesta: no en esta entrega; elige la plantilla de las semanas futuras que quiera. Aprobar la fase 3 sin cambios fija «sin rotación».
2. (Fase 3, hueco) Quitar uno a uno todos los turnos de un día, o elegir una plantilla sin ese día, equivale a bloquearlo sin aprobación. Propuesta: desde la fase 5, dejar sin turnos una fecha que los tenía solo se logra con «Bloquear día»; cambiar de plantilla sigue libre. Hasta la fase 5 se permite.
3. (Fase 8, contradicción) «Cambiar de plantilla no mueve citas» y «un cambio con cita es una solicitud»: ¿qué pasa si la plantilla nueva deja citas fuera? Propuesta: se guarda, las citas quedan «Fuera de tu horario» y se avisa cuántas; no se crea solicitud sola. Lo mismo para semanas proyectadas.
4. (Fase 5, sin confirmar) Mientras el administrador no responde un bloqueo, ¿recepción no puede reservar ese día? Propuesta: no puede.
5. (Fase 1, hueco) «Completar la plantilla es su confirmación»: si la edita recepción o administración, ¿queda confirmada igual? Propuesta: sí, con el autor registrado.
6. (Fase 1) Hoy recepción edita el horario de cualquiera y la spec anterior preveía dejarla solo en consulta. ¿Cuál vale? Con edición puede vaciar un día que no puede bloquear. Propuesta: conservar el permiso actual hasta que se decida; si pasa a solo consulta, se cambia `lib/roles.ts` en una fase con la ruta listada.
7. (Fase 2) ¿Cuánto dura el turno creado al tocar un espacio? Propuesta: 40 minutos, como hoy. Para turnos largos, 4 horas ahorraría pasos.
8. (Fase 3) ¿«Cualquier fecha futura» incluye hoy? Propuesta: sí, el día completo, incluidos los turnos cuya hora ya pasó.
9. (Fase 4) ¿Deslizar sobre el calendario cambia de día, reemplazando el cambio de semana de la 3G? Propuesta: sí; al pasar el sábado sigue con el lunes siguiente.
10. (Fase 4, contradicción) El texto del viernes no cabe en una línea a 360 px. Propuesta: permitir dos líneas solo en ese aviso, sin acortar el texto.
11. (Fase 4) «Desde la mañana»: ¿desde qué hora del viernes? Propuesta: 00:00. El aviso previo y el punto del menú, solo viernes hasta las 18:00.
12. (Fase 3) «Libre», «Según plantilla», «Con cambios» y «Feriado» describen días; la ficha es de una semana. ¿Sirve la prioridad de RN-12, con «Feriado» como marca adicional? Propuesta: sí, y la semana del flujo anterior sin cambios se lee «Horario enviado antes».
13. (Fase 5) ¿Un administrador que además es psicólogo puede aprobar su propio bloqueo? Propuesta: no. Si es el único administrador, quedaría sin aprobador.
14. (Fases 3 y 4) ¿Qué alcance tienen la tira y el selector de fecha? Propuesta: 26 semanas adelante desde la fase 3 (suficiente para 24 sesiones semanales), con las 8 pasadas de hoy; 52 atrás con el selector de la fase 4.
15. (Fase 3) ¿Se descartan de la pantalla los borradores del flujo anterior? Propuesta: sí; se conservan en la base.
16. (Fase 5, contradicción) El roadmap asigna `0016` a la marca de asistencia y aquí la usan bloqueos y feriados; además las solicitudes con cita necesitan otra tabla. Propuesta: `0015` y `0016` como dice esta spec y los siguientes números libres para lo demás, avisando a `patients-history`.
17. (Fase 8, contradicción) Recepción debe reprogramar o reasignar, pero hoy `rescheduled` solo llega importado y el roadmap deja las solicitudes para después de copiar el Excel. Falta acordar con `patients-history` la pantalla de recepción y cómo queda la cita anterior. Propuesta: la mueve recepción en Pacientes; horarios solo registra la solicitud.
18. (Fase 7, hueco) «Verificar el pago antes de reservar» frente a hasta 24 sesiones reservadas de una vez y DEC-26: ¿qué pago se exige? Propuesta: lo define `patients-history`; esta spec no lo valida.
19. (Fase 3) Al elegir otra plantilla para una semana con cambios por fecha, ¿se conservan esos cambios? Propuesta: sí, y la ficha dice «Con cambios».
20. (Fase 1) ¿Sirve el tope de 10 plantillas? Propuesta: sí.
21. (Fase 2) Al quitar los subtítulos desaparece «Cargada con tu horario habitual…»: una semana precargada solo se distingue de una enviada por «Vence…» y «Enviar». ¿Vale? Propuesta: sí.
22. (Fase 2) En una semana enviada, ¿«Editar semana» como botón secundario en el lugar de «Enviar», o dentro de «⋯»? Propuesta: botón secundario, a un toque.
23. (Fase 2) El diálogo de envío termina diciendo «Recepción ya ve este horario». ¿Cuenta como el mensaje «Enviado» que se pidió quitar? Propuesta: se conserva; es la respuesta a «Confirmar» y desaparece en la fase 3.
24. (Fase 2) El control «Solo esta semana / Repetir 4 semanas» suma ruido junto a la línea. Propuesta: se conserva hasta la fase 3, porque es parte del envío vigente.
25. (Fases 3 y 4, contradicción) La decisión recibida pedía decir «confirmada o proyectada» y un aviso «confirmada ✓», y eso choca con «solo cuando hay algo que hacer». Rige si se aprueba sin cambios: la tabla de RN-25 (línea solo en semanas sin confirmar o sin plantilla), aviso previo del viernes en la fase 4 (RN-13) y ningún «confirmada ✓».

## Definition of Done

AC de la fase con evidencia en el veredicto del reviewer; capturas reales móvil y escritorio y las pasadas de calidad en las fases con pantalla; lo no ejecutado de la matriz figura como NO EJECUTADO con su motivo.
