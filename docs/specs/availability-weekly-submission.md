# Envío semanal de disponibilidad (INC-04A)

- Módulo: availability
- Estado: borrador
- ID: SPEC-availability-weekly-submission
- Riesgo: alto (migración de esquema, control de acceso por registro propio, plazo aplicado en servidor y escritura atómica de varias semanas). Las fases 2 y 3 son solo de pantalla: no cambian esquema, servidor, permisos ni historial
- Ruta: SDD-ADVANCED (disparador: esquema de base de datos y migración; autorización y permisos). La fase 3, por sí sola, no toca ningún disparador y usa la profundidad de SDD-LITE
- Fase actual: 3

## Objetivo

Que cada psicólogo envíe su programación de cada semana en pocos pasos (armar la semana, elegir a qué semanas aplica, enviar), antes del viernes 18:00 de la semana anterior, y que recepción y administración sepan quién falta.

## Relación con `docs/specs/availability-schedule.md`

Esa spec no se edita. Esta la sustituye solo en lo siguiente:

| De `availability-schedule` | Qué pasa |
|---|---|
| Horario semanal único recurrente y su edición (fase 1, firmada) | Sustituido por el envío semanal. La tabla `availability_schedules` se conserva intacta y solo se lee como prellenado inicial |
| AC-01, AC-02 (guardado), AC-06 y AC-07 de fase 1 | Sus reglas pasan a la semana concreta (AC-01, AC-03, AC-09 y AC-10 de esta spec). `saveScheduleAction` se elimina |
| RN-06, AC-10 y AC-11 (bloques fijos, fase 2 firmada) | Sustituidos por RN-13, AC-25 y AC-26 |
| Borrador de fase 2 «Carga rápida»: RN-11 a RN-13 y AC-18 a AC-28 | Sustituido por las fases 2 (copiar) y 5 (generar bloques) de esta spec |

Siguen vigentes en la spec anterior, y no se incluyen aquí: RN-01 (quién es profesional), RN-02 (propio o ajeno), AC-03 a AC-05 y AC-09, los servicios habilitados (RN-07, RN-08, AC-12 a AC-15) y el historial en pantalla (RN-10, AC-16, AC-17).

## Alcance y reglas

- Incluye: programación por semana calendario (lunes a domingo); borrador y envío; envío de una misma semana armada a varias semanas; sugerencia del horario habitual, con las opciones de usar la semana anterior o armar manualmente; plazo del viernes 18:00 (America/Lima); trazabilidad de cada guardado y envío; vista de calendario semanal con arrastre, edición por clic y teclado, y copia de un bloque o un día a otros días (fase 2); jerarquía de la pantalla, confirmación de envío y ayuda plegable (fase 3); aviso en la app a quien no envió y lista de quién falta (fase 4); generar bloques (fase 5).
- Cambio de fases: la «Vista calendario» es la fase 2 y la «Jerarquía de la pantalla» es la nueva fase 3; el aviso pasa de la fase 3 a la 4 y generar bloques de la 4 a la 5. Sus reglas, AC y tareas conservan sus números. La vista compacta de siete filas que se había propuesto se descarta.
- No incluye de la vista de calendario: vista mensual o por fechas sueltas, arrastrar bloques entre semanas, selección múltiple, copiar arrastrando con teclas modificadoras, desplazamiento automático al arrastrar hasta el borde de la pantalla, cambiar de día deslizando, zoom, rango de horas configurable o guardado por usuario, bloques que cruzan la medianoche, y cambios en esquema, servidor, permisos o historial (el modelo sigue siendo intervalos por día).
- No incluye: correo, SMS, push ni ningún aviso fuera de la app (versión siguiente); tareas programadas; citas, agenda, libre/ocupado o cronograma (INC-04B); servicios habilitados; historial en pantalla; feriados o excepciones por fecha como entidad propia; guardado automático; plantillas guardadas; copiar entre profesionales; exportar; cambios en admisión, `modules/patients`, `modules/users`, `lib/roles.ts`, `lib/navigation.ts` o `AppSidebar`; dependencias nuevas.

Reglas:

- RN-01: la programación es por profesional y semana, identificada por su lunes (`YYYY-MM-DD`). Cada intervalo cumple RN-03 y RN-04 de `availability-schedule` (día 1..7, fin posterior a inicio, sin superposición; contiguos permitidos).
- RN-02: el plazo de la semana que empieza el lunes L es el viernes anterior (L menos 3 días) a las 18:00 America/Lima. Está abierto mientras la hora del servidor es anterior; a las 18:00:00 ya venció.
- RN-03: semanas abiertas son las 4 consecutivas desde la primera cuyo plazo no venció. Además se muestran la semana en curso y, si venció su plazo, la siguiente.
- RN-04: con solo `availability:submit-own`, se ve lo propio y se guarda o envía únicamente en semanas abiertas; las otras son de solo lectura.
- RN-05: con `availability:submit-any` se guarda o envía en cualquier semana mostrada de cualquier profesional, incluida la que tiene el plazo vencido y la semana en curso. Queda registrado quién lo hizo.
- RN-06: estados de una semana: «Sin enviar» (sin registro), «Borrador» (guardada, no enviada) y «Enviada». Una enviada no vuelve a borrador: se modifica enviándola otra vez.
- RN-07: «Enviar» aplica los intervalos en pantalla a todas las semanas elegidas, o a ninguna. Una semana vacía se puede enviar y significa «no atiendo».
- RN-08: cada semana lleva una revisión. Si alguna de las elegidas cambió desde que se cargó la pantalla, no se escribe ninguna.
- RN-09: cada cambio registra, en la misma sentencia, profesional, semana, acción (borrador o envío), quién, cuándo, valor anterior y nuevo (estado e intervalos). Repetir lo ya guardado o enviado no registra nada. La aplicación no actualiza ni borra el historial.
- RN-10: de una semana se ofrecen tres puntos de partida: «Mi horario habitual», «Semana anterior» (la última semana enviada anterior a ella) y «Armar manualmente» (vacío). El horario habitual es, entre las últimas 4 semanas enviadas anteriores a ella (o las que haya), el conjunto de intervalos idéntico (mismos días, inicios y fines) que más se repite; en empate, el que aparece en la semana más reciente. Sin ninguna enviada es el horario recurrente de `0011`; sin este no hay habitual. Una semana sin registro se muestra con el habitual ya cargado y preseleccionado, o vacía con «Armar manualmente» si no lo hay. La regla es determinista, sin IA ni datos nuevos. Lo sugerido no se guarda por sí solo y la pantalla indica su origen.
- RN-11 (fase 4): falta quien es profesional y no tiene la semana en estado «Enviada».
- RN-12 (fase 2): copiar un día reemplaza por completo los días destino; no se copia un día vacío. Copiar un bloque lo añade a los días destino; si en alguno se superpone, no se copia en ninguno. «Agregar» crea un intervalo completo: 09:00-10:00 en un día vacío; si no, empieza en el fin más tardío con la duración del intervalo que termina allí, recortado a 23:59.
- RN-13 (fase 5): el generador crea solo bloques completos en los días elegidos; ante cualquier superposición no agrega ninguno.
- RN-14 (fase 2): el arrastre ajusta a pasos de 30 minutos contados desde las 00:00. Solo se ajusta lo que se mueve: un bloque guardado con otros minutos (09:10) no cambia si no se toca ese borde; mover conserva la duración. El último límite del día es 23:59. Por arrastre no se crean ni se reducen bloques a menos de 30 minutos. Las horas exactas se escriben en el editor del bloque.
- RN-15 (fase 2): la pantalla nunca queda con intervalos superpuestos, incompletos ni invertidos. Crear y redimensionar se detienen en el bloque vecino (contiguos permitidos, sin fusionarlos); mover o escribir sobre un horario ocupado se rechaza y el bloque queda como estaba.
- RN-16 (fase 2): la grilla muestra de 07:00 a 21:00 y se amplía a horas enteras para que se vea completo todo bloque de la semana; «Ver las 24 horas» muestra el día entero. Ningún bloque queda oculto ni recortado.
- RN-17 (fase 2): el último cambio hecho en el calendario (crear, mover, redimensionar, editar, quitar o copiar) se puede deshacer hasta el siguiente cambio, envío o cambio de semana.

## Actores y matriz de acceso

«Marcado» es recepción, admin o superadmin con la marca de psicólogo.

| Actor | Ver | Borrador y envío propio | Envío ajeno | Fuera de plazo | Lista de quién falta | Aviso propio |
|---|---|---|---|---|---|---|
| Psicólogo | Lo propio | Sí, semanas abiertas | No | No | No | Sí |
| Recepción, admin, superadmin | Cualquiera | Solo si está marcado | Sí | Sí | Sí | Solo si está marcado |
| `user`, sin sesión o cuenta no activa | No | No | No | No | No | No |

No se crean permisos: `availability:submit-own` y `availability:submit-any`. Sesión, permiso, registro propio, ventana de semanas y plazo se comprueban en el servidor en cada llamada.

## Diseño y dependencias

Modo Operate: sistema visual existente (tokens de `app/globals.css`), textos en español, usable con teclado y a 360 px.

### Flujo en `/dashboard/availability` (misma ruta y mismo menú)

1. **Elegir semana:** `ToggleGroup` de selección única con las semanas mostradas, cada una con su rango («5 al 11 ene») y un `Badge` de estado; las vencidas dicen «Plazo vencido». Al abrir queda elegida la primera semana abierta no enviada (o la primera abierta). Bajo la lista: «Envía antes del viernes <día> de <mes> a las 18:00.».
2. **Armar:** «Partir de» es un `ToggleGroup` de selección única con «Mi horario habitual» (preseleccionado en una semana sin registro), «Semana anterior» y «Armar manualmente»; las opciones sin origen quedan deshabilitadas. Debajo, los siete días con su fecha y el editor de intervalos existente: lo cargado por cualquier opción se puede editar. El origen se indica con «Tu horario habitual, tomado de la semana del <rango>. Aún no enviado.», «Tu horario habitual registrado. Aún no enviado.» (de `0011`) o «Copiado de la semana del <rango>. Aún no enviado.». Elegir una opción reemplaza lo que está en pantalla, sin guardar; si había ediciones sin guardar o contenido propio, se ofrece «Deshacer». Una semana con borrador o enviada muestra lo guardado, sin opción preseleccionada. Para otro profesional los textos no usan «Mi» ni «Tu».
3. **Aplicar y enviar:** «Aplicar a» es un `ToggleGroup` múltiple con las semanas editables (marcada la que se edita) y el atajo «Las 4 semanas». Si una elegida ya tiene otro horario guardado o enviado: «Se reemplazará el horario de: <rangos>.». Botones «Enviar horario» (principal) y «Guardar borrador» (solo si la semana en edición no está enviada).

El camino habitual es abrir y pulsar «Enviar horario». Cambiar de semana con cambios sin guardar pide confirmación con `AlertDialog`. Una semana de solo lectura no muestra controles de edición.

Mensajes: «Horario enviado para <rangos>.», «Borrador guardado.», «El plazo de la semana del <rango> venció. Pide a recepción que lo cargue.», «El horario cambió mientras tanto. Recarga la página.», «No se pudo completar la acción. Inténtalo de nuevo.». Semana vacía: «Enviarás la semana sin horarios.».

### Fase 2: vista calendario

Sustituye en el paso «Armar» las tarjetas por día y sus campos por una grilla. Semanas, «Partir de», «Aplicar a», envío, borrador, mensajes, confirmación al cambiar de semana y solo lectura se conservan.

**Grilla** (`WeekCalendar`). Lunes a domingo en columnas, con nombre y fecha en una cabecera fija al desplazar; eje de horas a la izquierda con líneas cada hora y una más tenue cada media hora; 48 px por hora. La altura la da el rango (RN-16) y desplaza la página, sin contenedor con desplazamiento propio. Cada bloque muestra «09:00 a 10:00» según su posición y duración; un día sin bloques dice «Sin horario». El rango no cambia mientras se arrastra. Encima: «Ver las 24 horas» y «Deshacer».

**Con ratón** (RN-14, RN-15):

| Gesto | Resultado |
|---|---|
| Arrastrar en vacío, hacia abajo o arriba | Crea un bloque que cubre las medias horas recorridas, con vista previa y sus horas visibles |
| Clic en vacío | Crea un bloque de 60 minutos desde la media hora pulsada, recortado en el siguiente bloque o a las 23:59 |
| Arrastrar borde superior o inferior | Cambia inicio o fin |
| Arrastrar el cuerpo | Mueve el bloque en hora y día; sobre un horario ocupado la vista previa lo marca como no válido (con texto, no solo color) |
| Clic en un bloque | Lo selecciona y abre el editor |
| `Escape` o `pointercancel` durante el arrastre | Deja todo como estaba |

Un movimiento menor de 4 px es un clic. Un arrastre que termina donde empezó no cuenta como cambio. Se usan pointer events nativos con captura del puntero; la posición se calcula contra la grilla en cada movimiento, así que sigue siendo correcta si se desplaza la página.

**Táctil y lápiz.** Desplazar el dedo por la grilla desplaza la página. Un toque en vacío crea un bloque de 60 minutos y lo selecciona; con un bloque seleccionado, el toque en vacío solo lo deselecciona. Solo el bloque seleccionado se arrastra y muestra los tiradores de sus bordes, con área de toque de 44 px (`touch-action: none` únicamente en ellos). No hay crear arrastrando en vacío.

**Menos de 1024 px.** Se ve un día por vez: un `ToggleGroup` con los siete días (nombre corto y fecha; los que tienen bloques lo indican con un punto y en su nombre accesible) y la columna del día elegido. Abre en el primer día con bloques, o el lunes. Sin desplazamiento horizontal a 360 px. Se resuelve con CSS, sin decidir el diseño por JavaScript. Un bloque se lleva a otro día con el campo «Día» del editor.

**Editor del bloque** (`BlockEditor`, alternativa completa sin arrastre). Panel no modal fijado al pie mientras hay un bloque seleccionado: «Día», «Inicio», «Fin», «Copiar a…», «Quitar» y «Cerrar». No tapa el bloque seleccionado. Un valor incompleto, invertido o superpuesto muestra «La hora de fin debe ser posterior a la de inicio.», «Completa la hora de inicio y de fin.» o «Ese horario se superpone con otro del <día>.» y no se aplica.

**Teclado.** Cada día tiene en su cabecera «Agregar» (nombre accesible «Agregar horario el lunes 11 ene», RN-12) y «Copiar a…». Cada bloque es un botón («lunes 11 ene, de 09:00 a 10:00»): `Enter` o espacio abre el editor y lleva el foco a «Inicio»; flechas arriba y abajo lo mueven 30 minutos; `Shift` con ellas cambia el fin; flechas izquierda y derecha lo cambian de día; `Supr` o `Retroceso` lo quita; `Escape` cierra el editor y devuelve el foco al bloque. Los cambios se anuncian en una región `aria-live`; al quitar, el foco va a «Agregar» de ese día. Una ayuda corta bajo la grilla nombra los gestos.

**Copiar** (`CopyDialog`, `Dialog`). Desde un bloque o un día: los otros seis días (`ToggleGroup` múltiple), atajo «Lunes a viernes», en el caso de un día el aviso de cuáles se reemplazan, y «Cancelar» y «Copiar». Si un bloque se superpone en algún destino: «No se copió: se superpone el <días>.».

**Solo lectura** (semana bloqueada) y **mientras se guarda.** La misma grilla sin tiradores, «Agregar», «Copiar a…» ni editor, y ningún gesto ni tecla cambia nada. En solo lectura los bloques siguen siendo legibles por lector de pantalla.

**Acabado.** Tokens de `app/globals.css`; bloques con `bg-primary` y `text-primary-foreground`, seleccionado y foco con anillo visible, cursores propios de crear, mover y redimensionar, horas con cifras tabulares y sin selección de texto al arrastrar. Sin animaciones de entrada.

**Generar bloques no entra en esta fase:** con arrastre y copia la carga ya es rápida, y sumarlo excede el tamaño de una fase.

### Fase 3: jerarquía de la pantalla

Pedido del usuario (textual): «y así la demás información queda denso, veo demasiado en la pantalla. y la acción principal queda relegada, además debe facilitarse reutilizar una planificación y en 2 o 3 pasos simples debe lograr completar su planificación semanal o para 4 semanas».

Poco a la vista, la acción principal arriba y reutilizar con un clic. Sustituye la disposición de «Flujo» y los controles «Semana», «Aplicar a» y los botones del final. Reglas RN-01 a RN-17, contrato de `saveWeeksAction`, mensajes de resultado y error, confirmación al cambiar de semana, editor del bloque y copia se conservan.

**Pasos hasta dejar enviado** (un paso es un clic, toque o activación por teclado), sobre la semana con la que abre la pantalla:

| Caso | Paso 1 | Paso 2 | Paso 3 |
|---|---|---|---|
| Habitual (abre ya prellenada) o borrador | «Enviar horario» | «Solo esta semana» o «4 semanas» | no hay |
| Reutilizar la semana anterior (o volver al habitual) | «Semana anterior» o «Mi horario habitual» | «Enviar horario» | «Solo esta semana» o «4 semanas» |

Cada botón de la confirmación envía: no hay un «Enviar» posterior. Elegir otra semana o armar un horario a mano añade pasos y queda fuera de este máximo.

**Primera vista** (semana editable, de arriba abajo, bajo el título y el selector de profesional):

1. **Semana y acción**, en una línea desde 640 px: `Select` «Semana» (su valor es el rango, «11 al 17 ene»; no se repite como título), `Badge` de estado (y «Plazo vencido» si corresponde), la línea de plazo y, a la derecha, «Guardar borrador» y «Enviar horario». El resultado o el error del envío aparece justo debajo.
2. **Reutilizar y vista**, en una línea desde 1024 px: «Partir de» sigue siendo un `ToggleGroup` visible (no un desplegable) con «Mi horario habitual», «Semana anterior» y «Armar manualmente» (deshabilitadas sin origen; sin «Mi» para otro profesional); «Deshacer» y «Cambio deshecho.» solo cuando aplican; al final, discretos, «Ver las 24 horas» y la ayuda (i). Va en la barra del calendario (prop `actions` de `WeekCalendar`), sin otra fila de controles.
3. **Origen**, una línea corta, solo si lo cargado es una sugerencia: «Habitual: semana del <rango>.», «Habitual registrado.» (de `0011`) o «Copiado de la semana del <rango>.». No repite «Aún no enviado.»: ya lo dice el estado.
4. **Calendario.**

En pantallas más angostas las líneas 1 y 2 pueden partirse, sin desplazamiento horizontal. En un portátil de 1366x768 (área visible del navegador de 1366x650, zoom 100 %) el calendario empieza sin desplazar: se ven la cabecera de días y al menos de 07:00 a 09:00, también con el selector de profesional.

**Acción principal.** «Enviar horario» es el único botón con relleno principal de la pantalla. «Guardar borrador» es discreto (`variant="ghost"`), solo si la semana no está enviada. Los demás controles usan estilos secundarios.

**En segundo plano:**

| Qué | Dónde queda |
|---|---|
| Texto de ayuda de gestos, hoy bajo la grilla | Tras la ayuda (i), cerrada por defecto |
| Horas fuera del rango de RN-16 | «Ver las 24 horas», apagado por defecto |
| Las demás semanas y sus estados | Dentro del `Select` «Semana»; cada opción dice rango, estado y «Plazo vencido» si corresponde |
| Semanas a las que se envía y aviso de reemplazo | En la confirmación; no hay «Aplicar a» en la pantalla |
| «Deshacer», «Cambio deshecho.», resultado, errores | Solo cuando aplican |
| «Enviarás la semana sin horarios.» | Solo en la confirmación y con la semana vacía |

Bajo la grilla no quedan controles, botones de envío ni textos explicativos; se conserva la región `aria-live` de cambios y errores.

**Confirmación de envío** (`SubmitWeeksDialog`, sobre `Dialog`). «Enviar horario» no envía: abre el diálogo «Enviar horario» con:

- «Solo esta semana» (principal del diálogo y con el foco inicial): envía la semana en edición.
- «4 semanas»: envía la semana en edición y las editables posteriores, hasta 4 en total. Si quedan menos, el botón dice cuántas son («3 semanas», «2 semanas»); sin posteriores no se ofrece. Debajo, en texto pequeño, el rango que cubre.
- Avisos solo cuando aplican: junto al botón afectado, «Se reemplazará el horario de: <rangos>.»; con la semana vacía, «Enviarás la semana sin horarios.».
- «Cancelar». Cancelar o `Escape` no envía, conserva los cambios y devuelve el foco a «Enviar horario».

El mensaje «Elige de 1 a 4 semanas.» desaparece. Ya no se eligen semanas sueltas. «Guardar borrador» sigue siendo directo y solo de la semana en edición. En solo lectura quedan «Semana», estado, motivo y el calendario.

**Ayuda (i).** Botón de 44 px con icono `Info` de `lucide-react` y nombre accesible «Ayuda del calendario», hecho con `<details>`/`<summary>` nativos: abre y cierra con clic, toque, `Enter` y espacio, sin JavaScript ni dependencias. Al abrirse muestra el texto de ayuda actual, sin cambios. No se ofrece en solo lectura ni mientras se guarda. No se usa `Tooltip` (no sirve en táctil).

**AC de las fases 1 y 2 que se adaptan.** Sus casillas no se tocan; donde difieran, vale esta tabla.

| AC | Qué cambia en la fase 3 |
|---|---|
| AC-01, AC-08 | Enviar son dos pasos: «Enviar horario» y «Solo esta semana» |
| AC-02 | Se envía desde la confirmación con «4 semanas»: la semana en edición y las tres siguientes (ya no se pueden elegir semanas sueltas ni anteriores) |
| AC-04, AC-05 | Cambian los textos de origen (ver «Origen») y la ubicación de «Partir de» y «Deshacer»; el comportamiento no |
| AC-06, AC-07 | Solo cambia la ubicación; el estado de las demás semanas se ve al abrir «Semana» |
| AC-12 | «Enviarás la semana sin horarios.» se muestra en la confirmación |
| AC-13, AC-43 (pendientes) | La semana se elige en el `Select`; las semanas de envío, en la confirmación |
| AC-34, AC-38 | «Deshacer» está en la barra de controles; con teclado, enviar incluye confirmar |

Los demás AC de ambas fases no cambian.

### Fase 4: aviso y quién falta

- Aviso (`ReminderBanner`) para quien tiene `submit-own`, en `/dashboard` y en «Mi horario», sobre la semana siguiente mientras no esté enviada: antes del plazo, «Falta enviar tu horario del <rango>. Vence el viernes <fecha> a las 18:00.»; vencido, «No enviaste tu horario del <rango> y el plazo venció. Pide a recepción que lo cargue.». Con enlace a `/dashboard/availability`. No se puede descartar.
- Lista (`SubmissionStatusList`) para `submit-any`, arriba de «Disponibilidad»: semana (por defecto la siguiente), «Faltan n de m», y cada profesional con «Falta», «Borrador», «Enviado» o «Enviado por recepción o administración». Cada fila enlaza a `?professional=<id>&week=<lunes>`.

### Fase 5: generar bloques

- «Generar bloques»: `Dialog` con «Desde», «Hasta», «Duración (minutos)», días y vista previa. Mensajes: «La duración debe ser un número de minutos mayor que cero.», «La duración no entra en el rango.», «La hora de fin debe ser posterior a la de inicio.», «Hay horarios que se superponen.», «No se pueden superar 500 intervalos por semana.».

### Archivos

Rutas sin prefijo: `modules/availability/`.

| Archivo | Origen | Fase |
|---|---|---|
| `utils/weeks.ts` | nuevo: lunes, plazo, ventana y sugerencias (habitual y semana anterior); no hay utilidades de semana en el proyecto | 1 |
| `schemas/availability.schema.ts`, `types/availability.types.ts` | existentes, se extienden | 1 |
| `services/availability.service.ts`, `actions/availability.actions.ts`, `server.ts` | existentes, se extienden | 1, 4 |
| `components/AvailabilityView.tsx` | existente, pasa a ser semanal, compone el calendario y ordena la jerarquía | 1, 2, 3, 5 |
| `app/dashboard/availability/page.tsx` | existente; lee `?professional` y, desde fase 1, `?week` (semana elegida al abrir, si es una de las mostradas; la vista se reinicia al cambiar) | 1, 4 |
| `components/SubmitWeeksDialog.tsx` | nuevo sobre `Dialog` y `Button`: no hay confirmación de envío y `AvailabilityView` no debe crecer con ella | 3 |
| `components/WeekCalendar.tsx` | existente; ayuda plegable y barra de controles en una línea (la prop `actions` se conserva) | 3 |
| `utils/calendar.ts` | nuevo: lógica pura de RN-12 y RN-14 a RN-16 (minutos, ajuste, crear, mover, redimensionar, rango, copiar); valida superposiciones con `scheduleSchema` | 2 |
| `components/WeekCalendar.tsx`, `hooks/useBlockDrag.ts` | nuevos: no hay grilla horaria ni arrastre en el proyecto; `Calendar` de shadcn es un selector de fechas y agrega dependencia | 2 |
| `components/BlockEditor.tsx`, `components/CopyDialog.tsx` | nuevos sobre `Input`, `Label`, `Select`, `Button`, `Dialog` y `ToggleGroup` | 2 |
| `components/ReminderBanner.tsx`, `components/SubmissionStatusList.tsx` | nuevos: no hay aviso ni lista equivalente | 4 |
| `app/dashboard/page.tsx` | existente; compone el aviso | 4 |
| `utils/generateBlocks.ts`, `components/GenerateBlocksDialog.tsx` | nuevos: RN-13 | 5 |

UI: `Button`, `Input`, `Label`, `Select`, `Card`, `Badge`, `ToggleGroup`, `AlertDialog`, `Dialog`: shadcn (instalado). `Alert`: shadcn (instalar en fase 4: `npx shadcn@latest add alert`). La ayuda de la fase 3 usa `<details>` nativo; `Popover` no se instala. Sin dependencias nuevas.

## Contratos y datos

```ts
// Fase 1
const weekStart = z.iso.date(); // refinement: must be a Monday
const saveWeeksSchema = z.strictObject({
  professionalId: z.uuid(),
  intent: z.enum(["draft", "submit"]),
  intervals: scheduleSchema, // existing
  weeks: z.array(z.strictObject({ weekStart, revision: z.number().int().min(0) })).min(1).max(4),
  // refinements: unique weekStart; "draft" takes exactly one week. revision 0 = no record
});

type WeekState = {
  weekStart: string;
  deadline: string; // ISO instant
  status: "none" | "draft" | "submitted";
  revision: number;
  intervals: Schedule; // stored ones; empty when status is "none"
  usual: { intervals: Schedule; from: string | "recurring" } | null; // RN-10; from = weekStart of the most recent occurrence
  previous: { intervals: Schedule; from: string } | null; // latest earlier submitted week
  locked: boolean; // read-only for this actor
};

getPlanningWeeks(professionalId: string, now: Date, canLoadLate: boolean): Promise<WeekState[]>;
saveWeeksAction(input: unknown): Promise<ActionResult>;

// Fase 2: sin cambios de contrato con el servidor. Funciones puras de utils/calendar.ts
type Range = { from: number; to: number }; // minutes from 00:00
// Each edit returns the next sorted schedule, or null when it would overlap (RN-15).
createBlock(schedule: Schedule, weekday: number, anchor: number, pointer: number): Schedule | null;
moveBlock(schedule: Schedule, block: Interval, weekday: number, delta: number): Schedule | null;
resizeBlock(schedule: Schedule, block: Interval, edge: "start" | "end", delta: number): Schedule;
addDefaultBlock(schedule: Schedule, weekday: number): Schedule | null; // RN-12
copyDay(schedule: Schedule, from: number, to: number[]): Schedule;
copyBlock(schedule: Schedule, block: Interval, to: number[]): Schedule | null;
visibleRange(schedule: Schedule, fullDay: boolean): Range; // RN-16

// Fase 3: sin cambios de contrato con el servidor; "Enviar" llama a saveWeeksAction como hasta ahora.
type SubmitWeeksDialogProps = {
  week: WeekState; // the one being edited, always sent
  following: WeekState[]; // next editable weeks, oldest first, at most 3
  schedule: Schedule;
  onConfirm: (weeks: WeekState[]) => void; // `[week]` or `[week, ...following]`
  onClose: () => void;
};

// Fase 4
getSubmissionStatus(weekStart: string): Promise<
  { professionalId: string; name: string; status: "none" | "draft" | "submitted"; byStaff: boolean }[]
>;
```

`saveWeeksAction` revisa en este orden sesión y permiso, schema, registro propio, semanas permitidas (RN-03 a RN-05) y «enviada no vuelve a borrador» (RN-06, en la escritura), y revalida `/dashboard/availability` (y `/dashboard` desde fase 4). Solo se registra en consola el código del error.

### Migración `db/migrations/0013_availability_weeks.sql` (fase 1; `0012` es de INC-05)

Solo crea tablas; no altera las de `0011` ni datos existentes. Down manual en comentario (patrón de `0011`).

- `availability_weeks`: `professional_id uuid references app_users(id) on delete cascade`, `week_start date check (extract(isodow from week_start) = 1)`, `intervals jsonb not null` (arreglo), `status text check (status in ('draft','submitted'))`, `revision integer not null check (revision > 0)`, `submitted_at timestamptz`, `submitted_by text`, `updated_at timestamptz not null default now()`; clave primaria `(professional_id, week_start)`; `submitted_at` y `submitted_by` presentes si y solo si está enviada; índice `(week_start)`.
- `availability_week_changes`: `id bigint identity`, `professional_id uuid not null` (sin FK), `week_start date not null`, `action text check (action in ('draft','submit'))`, `actor_id text not null check (btrim(actor_id) <> '')`, `changed_at timestamptz not null default now()`, `before jsonb` (null si no había registro), `after jsonb not null`; índice `(professional_id, week_start, changed_at desc)`.

La escritura de todas las semanas y su historial es una sola sentencia que aborta entera si alguna semana no cumple la revisión, también ante guardados simultáneos. Ni esta spec ni su aprobación autorizan aplicar la migración en una base real o compartida: requiere orden expresa. La UAT la necesita aplicada en la base de pruebas.

### Impacto sobre INC-04B

La agenda deberá leer `availability_weeks` en estado `submitted` por fecha, no `availability_schedules`. Queda para INC-04B decidir qué ofrece en una semana sin envío y qué pasa con citas ya reservadas cuando recepción cambia una semana. El historial en pantalla de la spec anterior deberá incluir `availability_week_changes`.

## No funcionales

- Privacidad: la lista y el selector muestran solo nombre (o correo si no hay nombre).
- Zona horaria: el plazo y «la semana en curso» se calculan en America/Lima con la hora del servidor; el navegador no decide.
- Accesibilidad: semanas, días y botones tienen nombre accesible con su fecha; el estado se expresa con texto, no solo color.

## Fallos, seguridad y recuperación

| Fallo o amenaza | Detección | Respuesta | Recuperación |
|---|---|---|---|
| Id ajeno en la acción o en la URL (IDOR) | Registro propio en servidor | Rechazo genérico o se ignora el parámetro | No requiere |
| Envío fuera de plazo manipulando la llamada o con la pantalla abierta | Plazo calculado en el servidor | Rechazo con mensaje, sin escribir | Recepción lo carga |
| Semana fuera de la ventana o pasada | RN-03 en la acción | Rechazo | No requiere |
| Guardado simultáneo | Revisión (RN-08) | Ninguna semana se escribe | Recargar y repetir |
| Error de base de datos | Excepción | Mensaje genérico; sin cambios ni historial parcial | Reintentar |
| Cuenta eliminada | Cascade | Se borran sus semanas; el historial queda | No recuperable desde la app |

## Criterios de aceptación

### Fase 1: enviar la semana

- [x] AC-01 (RN-01) Dado un psicólogo en una semana abierta, cuando agrega intervalos y pulsa «Enviar horario», entonces al recargar la semana figura «Enviada» con esos intervalos ordenados y las demás no cambian.
- [x] AC-02 (RN-03, RN-07) Dadas varias semanas abiertas, cuando marca «Las 4 semanas» y envía, entonces las cuatro quedan enviadas con los mismos intervalos; si alguna tenía otro horario, antes se nombra en el aviso de reemplazo.
- [x] AC-03 (RN-01, negativo) Dado un intervalo incompleto, con fin no posterior o superpuesto, cuando se envía o guarda borrador, entonces se rechaza y no cambia ninguna semana.
- [x] AC-04 (RN-10) Dada una semana sin registro, cuando se elige, entonces aparece con el horario habitual ya cargado, «Mi horario habitual» preseleccionado, el origen indicado y sigue «Sin enviar» hasta enviarla: con las últimas 4 enviadas A, B, A, C usa A; con A, B, B, A (de más reciente a más antigua) usa A por ser la más reciente; una quinta semana más antigua no cuenta; sin ninguna enviada usa el horario de `0011`; sin este queda vacía con «Armar manualmente» seleccionado y «Mi horario habitual» deshabilitado.
- [x] AC-05 (RN-10) Dada una semana abierta, cuando elige «Mi horario habitual», «Semana anterior» o «Armar manualmente» con una sola acción, entonces la pantalla muestra respectivamente el habitual, la última enviada anterior o ningún intervalo, sin guardar, indica el origen de lo sugerido y permite editarlo; si había ediciones sin guardar o contenido propio, «Deshacer» restaura los intervalos y la opción previos; sin semana enviada anterior, «Semana anterior» está deshabilitada.
- [x] AC-06 (RN-06) Dada una semana no enviada, cuando pulsa «Guardar borrador», entonces al recargar figura «Borrador»; una enviada no ofrece esa opción y la acción rechaza `draft` sobre ella.
- [x] AC-07 (RN-02, RN-04, negativo) Dado un psicólogo y la semana del lunes L, cuando envía el viernes anterior a las 17:59:59 de Lima se acepta, y a las 18:00:00 se rechaza con el mensaje de plazo, aunque la pantalla se haya cargado antes; la semana aparece en solo lectura con «Plazo vencido».
- [x] AC-08 (RN-05) Dada recepción o administración, cuando envía para un profesional la semana con plazo vencido o la en curso, entonces se guarda como enviada y el historial registra a quien la cargó.
- [ ] AC-09 (RN-08, negativo) Dado un envío a varias semanas de las que una cambió desde que se cargó, cuando se envía, entonces se rechaza con «El horario cambió mientras tanto. Recarga la página.» y no se escribe ninguna.
- [x] AC-10 (negativo) Dado un psicólogo con id ajeno, un `user`, alguien sin sesión, un id que no es profesional o una semana fuera de la ventana, cuando llama a la acción, entonces se rechaza sin escribir; `?professional=<otro>` no muestra datos ajenos.
- [ ] AC-11 (RN-09) Dado un borrador, envío o reenvío con cambios, cuando termina, entonces hay una fila de historial por semana con quién, cuándo, acción, anterior y nuevo; repetir sin cambios no crea filas.
- [x] AC-12 (RN-07) Dada una semana vacía, cuando se envía, entonces se muestra «Enviarás la semana sin horarios.» antes y queda «Enviada» después.
- [ ] AC-13 Dado solo el teclado y 360 px de ancho, cuando elige semana, edita, elige semanas y envía, entonces puede completarlo sin desplazamiento horizontal; cambiar de semana con cambios sin guardar pide confirmación y cancelar los conserva.

### Fase 2: vista calendario

AC-19 a AC-24 (vista de filas y copia sobre ella) quedan retirados sin haberse implementado; sus números no se reutilizan.

- [ ] AC-27 (RN-16) Dada una semana y una pantalla de 1024 px o más, cuando se abre, entonces se ven los siete días en columnas con su fecha, las horas en el eje y cada intervalo como un bloque a la altura de su inicio y con el alto de su duración; no hay tarjetas ni filas por día.
- [x] AC-28 (RN-14) Dado un día vacío y un ratón, cuando arrastra de las 09:00 a las 12:00, en cualquiera de los dos sentidos, entonces queda un bloque 09:00 a 12:00 visible durante y después del arrastre, sin guardar; un clic sin arrastrar a las 15:10 crea 15:00 a 16:00.
- [x] AC-29 (RN-14) Dado un bloque 09:00 a 10:00, cuando arrastra su borde inferior hasta las 13:00 queda 09:00 a 13:00; con el borde superior cambia el inicio; no baja de 30 minutos ni pasa de 23:59.
- [x] AC-30 (RN-14) Dado un bloque 09:10 a 10:00, cuando arrastra el cuerpo dos horas más abajo y a otro día, entonces queda en ese día de 11:00 a 11:50; un clic sin moverlo lo deja en 09:10 a 10:00 y la semana sin cambios pendientes.
- [x] AC-31 (RN-15, negativo) Dados 09:00 a 10:00 y 11:00 a 12:00 el mismo día, cuando estira el primero hasta las 11:30 se detiene en 11:00 y quedan contiguos; cuando mueve uno encima del otro, vuelve a su sitio y se muestra «Ese horario se superpone con otro del <día>.».
- [x] AC-32 (negativo) Dado un arrastre en curso, cuando pulsa `Escape` o el sistema cancela el puntero, entonces no cambia ningún intervalo.
- [x] AC-33 Dado un bloque seleccionado, cuando en el editor cambia día, inicio o fin (con minutos exactos, p. ej. 09:50) entonces el bloque se actualiza; con un valor incompleto, fin no posterior o superpuesto se muestra el mensaje y el bloque no cambia; «Quitar» lo elimina.
- [x] AC-34 Dado solo el teclado, puede agregar, seleccionar, mover de hora y de día, cambiar la duración, quitar, copiar, deshacer y enviar; cada bloque anuncia día y horas, los cambios se anuncian y el foco no se pierde.
- [x] AC-35 (RN-12) Dado un día vacío, «Agregar» crea 09:00-10:00; con 09:00-10:30 crea 10:30-12:00; con 22:00-23:30 crea 23:30-23:59; si termina a las 23:59 no agrega y avisa.
- [x] AC-36 (RN-12) Dado un lunes con intervalos, cuando se copia el día a martes y jueves, entonces quedan iguales, el resto no cambia y no se guarda; «Lunes a viernes» marca esos días menos el origen y se nombran los que se reemplazan; un día vacío tiene «Copiar a…» deshabilitado.
- [x] AC-37 (RN-12, negativo) Dado un bloque, cuando se copia a otros días, entonces se añade a cada uno sin quitar los suyos; si en alguno se superpone, no se añade en ninguno y se nombran esos días.
- [x] AC-38 (RN-17) Dado un cambio hecho en el calendario, cuando pulsa «Deshacer», entonces la semana vuelve a como estaba antes de ese cambio; tras enviar, guardar o cambiar de semana no se ofrece.
- [x] AC-39 (RN-16) Dado un bloque guardado de 05:30 a 06:30 o de 22:00 a 23:00, cuando se abre la semana, entonces la grilla se amplía y se ve entero; sin ellos va de 07:00 a 21:00 y «Ver las 24 horas» permite crear fuera de ese rango.
- [x] AC-40 (RN-04, negativo) Dada una semana de solo lectura o un guardado en curso, cuando intenta arrastrar, hacer clic o usar el teclado, entonces nada cambia; en solo lectura los bloques se ven y no hay «Agregar», «Copiar a…», tiradores ni editor.
- [ ] AC-41 Dado 360 px de ancho, cuando abre la semana, entonces ve un día por vez, elige cualquiera de los siete, distingue cuáles tienen bloques y puede crear, ajustar, copiar y enviar sin desplazamiento horizontal.
- [ ] AC-42 Dado un teléfono real, cuando desliza el dedo sobre la grilla o sobre un bloque sin seleccionar, la página se desplaza y no cambia nada; cuando toca en vacío se crea un bloque seleccionado y arrastrando su borde amplía el horario del día.
- [ ] AC-43 (RN-06, RN-07, RN-10) Dado lo editado en el calendario, cuando envía, guarda borrador, aplica a varias semanas, elige un punto de partida o cambia de semana con cambios, entonces se comporta como en los AC-01, AC-02, AC-05, AC-06, AC-12 y AC-13.

### Fase 3: jerarquía de la pantalla

- [ ] AC-44 (RN-10) Dada una semana sin registro con horario habitual, cuando abre la pantalla y pulsa «Enviar horario» y «Solo esta semana», entonces queda enviada en 2 pasos; con «4 semanas» quedan enviadas las cuatro, también en 2 pasos.
- [ ] AC-45 (RN-10) Dada una semana con semana anterior enviada, cuando pulsa «Semana anterior», «Enviar horario» y «Solo esta semana» o «4 semanas», entonces queda enviado lo de la semana anterior en 3 pasos, sin abrir menús ni desplazarse para encontrar esos controles.
- [ ] AC-46 (RN-10, RN-17) Dada una semana editable, entonces «Mi horario habitual» y «Semana anterior» están visibles sin abrir nada; al pulsar uno carga lo mismo que antes y muestra su origen en una sola línea; sin origen está deshabilitado; si había ediciones o contenido propio, «Deshacer» restaura intervalos y opción.
- [ ] AC-47 Dada una semana editable, entonces arriba del calendario está «Enviar horario» como único botón con relleno principal y «Guardar borrador» discreto (ausente si está enviada); no existe «Aplicar a» ni hay botones, controles o textos de ayuda bajo la grilla.
- [ ] AC-48 Dada una semana editable recién abierta, entonces no se muestran la lista de semanas, el texto de ayuda, el aviso de reemplazo, «Enviarás la semana sin horarios.», «Deshacer» ni resultados o errores; las horas fuera del rango solo aparecen con «Ver las 24 horas».
- [ ] AC-49 Dado un viewport de 1366x650 (portátil de 1366x768) al 100 %, cuando abre la pantalla como psicólogo o como recepción con un profesional elegido, entonces sin desplazar se ven «Enviar horario», los controles de reutilizar, la cabecera de días y la grilla de 07:00 a 09:00.
- [ ] AC-50 (RN-07) Dada una semana editable, cuando pulsa «Enviar horario», entonces se abre la confirmación y nada se envía; «Solo esta semana» envía solo esa; «4 semanas» envía la semana en edición y las posteriores, nunca más de 4 ni una bloqueada, con el botón diciendo cuántas son si quedan menos; «Cancelar» o `Escape` no envía, conserva los cambios y devuelve el foco a «Enviar horario».
- [ ] AC-51 (RN-07) Dada la confirmación, cuando una semana que un botón enviaría tiene otro horario guardado o enviado, se nombra junto a ese botón en «Se reemplazará el horario de: <rangos>.»; con la semana vacía se muestra «Enviarás la semana sin horarios.»; si no aplican, no aparecen.
- [ ] AC-52 (RN-04, negativo) Dada una semana de solo lectura, entonces se ven «Semana», estado y motivo, y no hay «Enviar horario», «Guardar borrador», «Partir de», «Deshacer» ni ayuda; mientras se guarda no se puede enviar otra vez.
- [ ] AC-53 Dada una semana editable, entonces el texto de ayuda está oculto; el botón «Ayuda del calendario» lo muestra y lo oculta con clic, toque, `Enter` y espacio.
- [ ] AC-54 Dado solo el teclado y 360 px de ancho, cuando elige semana, punto de partida, edita y envía desde la confirmación, entonces lo completa sin desplazamiento horizontal y sin perder el foco; cambiar de semana con cambios sin guardar pide confirmación.

### Fase 4: aviso y quién falta

- [ ] AC-14 (RN-11) Dado un profesional sin la semana siguiente enviada y plazo abierto, cuando abre `/dashboard` o «Mi horario», entonces ve el aviso con el rango y la fecha límite; un borrador no lo quita.
- [ ] AC-15 (RN-02) Dado el plazo vencido sin envío, entonces el aviso cambia al texto de vencido.
- [ ] AC-16 (negativo) Dado que ya envió, o no es profesional, entonces no ve aviso.
- [ ] AC-17 (RN-11) Dada recepción o administración, cuando abre «Disponibilidad», entonces ve «Faltan n de m» para la semana siguiente y cada profesional con su estado, puede cambiar de semana y el enlace abre ese profesional y semana.
- [ ] AC-18 (negativo) Dado un psicólogo o un `user`, entonces no se consulta ni se muestra la lista.

### Fase 5: generar bloques

- [ ] AC-25 (RN-13) Dado 09:00 a 12:00, 50 minutos, lunes y miércoles, la vista previa muestra 09:00-09:50, 09:50-10:40 y 10:40-11:30, y al confirmar cada día los recibe sin guardar.
- [ ] AC-26 (RN-13, negativo) Dada una duración no positiva o mayor que el rango, rango invertido, superposición o más de 500 intervalos, no se agrega nada y se muestra el mensaje; sin días no se puede confirmar.

## Trazabilidad

| RN | Contrato o tabla | AC | Prueba |
|---|---|---|---|
| RN-01 | `scheduleSchema`, `saveWeeksSchema` | AC-01, AC-03 | schema, componente |
| RN-02 | `utils/weeks.ts` | AC-07, AC-15 | `utils/weeks.test.ts`, acción |
| RN-03 a RN-05 | ventana y `saveWeeksAction` | AC-02, AC-07, AC-08, AC-10 | `utils/weeks.test.ts`, acción |
| RN-06 | `status` | AC-06 | servicio, acción, componente |
| RN-07, RN-08 | escritura atómica, `revision` | AC-02, AC-09, AC-12 | servicio, componente |
| RN-09 | `availability_week_changes` | AC-11 | servicio |
| RN-10 | `usual`, `previous` | AC-04, AC-05 | `utils/weeks.test.ts`, servicio, componente |
| RN-11 | `getSubmissionStatus` | AC-14 a AC-18 | servicio, componentes, páginas |
| RN-12 | `utils/calendar.ts` | AC-35 a AC-37 | `utils/calendar.test.ts`, componentes |
| RN-13 | `generateBlocks` | AC-25, AC-26 | `utils/generateBlocks.test.ts`, diálogo |
| RN-14 | `utils/calendar.ts` | AC-28 a AC-30 | `utils/calendar.test.ts`, `WeekCalendar.test.tsx` |
| RN-15 | `utils/calendar.ts`, `scheduleSchema` | AC-31, AC-33 | utils, componentes |
| RN-16 | `visibleRange` | AC-27, AC-39 | utils, componente |
| RN-17 | `AvailabilityView` | AC-38 | `AvailabilityView.test.tsx` |

## Tests

Rutas sin prefijo: `modules/availability/`. Reloj siempre inyectado o con `vi.setSystemTime`.

| AC | Prueba | Casos |
|---|---|---|
| AC-01, AC-02 | `actions/availability.actions.test.ts`, `services/availability.service.test.ts`, `components/AvailabilityView.test.tsx` | una y cuatro semanas, atajo, aviso de reemplazo |
| AC-03 | `schemas/availability.schema.test.ts`, componente | inválidos, no-lunes, semanas repetidas, más de 4, borrador con dos |
| AC-04 | `utils/weeks.test.ts`, servicio, componente | más repetida, empate, menos de 4, quinta ignorada, borrador y semanas posteriores no cuentan, orden de intervalos irrelevante, recurrente, vacío, preselección y etiqueta de origen |
| AC-05 | componente | las tres opciones, deshabilitadas sin origen, edición posterior, origen indicado, deshacer con ediciones y con contenido propio |
| AC-06 | acción, servicio, componente | borrador, botón ausente, rechazo sobre enviada |
| AC-07, AC-08 | `utils/weeks.test.ts`, acción, componente | 17:59:59 y 18:00:00 (23:00 UTC), cambio de mes y año, ventana antes y después del plazo, fin de semana, medianoche UTC, psicólogo contra staff |
| AC-09 | servicio, componente | una semana desactualizada entre varias, error mostrado |
| AC-10 | acción, `app/dashboard/availability/page.test.tsx` | cada actor, propio y ajeno, no profesional, fuera de ventana |
| AC-11 | servicio | historial en la misma sentencia, sin filas si no hay cambios, actor |
| AC-12, AC-13 | componente; teclado y 360 px por UAT | aviso de vacío, confirmación y cancelación |
| AC-14 a AC-16 | `components/ReminderBanner.test.tsx`, `app/dashboard/page.test.tsx`, página | antes, vencido, borrador, enviado, sin permiso |
| AC-17, AC-18 | servicio, `components/SubmissionStatusList.test.tsx`, página | estados, conteo, «por recepción», enlaces, sin consulta para psicólogo |
| AC-28 a AC-32, AC-39 | `utils/calendar.test.ts` | pasos de 30 min, ambos sentidos, clic, mínimo, 00:00 y 23:59, duración al mover, 09:10 intacto, delta cero, vecino y contiguo, rechazo, rango por defecto, ampliado y 24 h |
| AC-27 a AC-32, AC-34, AC-40 | `components/WeekCalendar.test.tsx` (pointer events simulados con `getBoundingClientRect` y captura sustituidos) | crear, mover, redimensionar, umbral de 4 px, `Escape`, `pointercancel`, toque sin seleccionar, teclas, solo lectura, deshabilitado, nombres accesibles |
| AC-33, AC-34 | `components/BlockEditor.test.tsx` | cambio de día y horas, cada mensaje, quitar, foco |
| AC-35 a AC-37 | `utils/calendar.test.ts`, `components/CopyDialog.test.tsx` | casos de cada AC, atajo, reemplazo nombrado, superposición |
| AC-38, AC-43 | `components/AvailabilityView.test.tsx` | deshacer por tipo de cambio; los casos de fase 1 adaptados a la grilla y al editor sin debilitar sus comprobaciones. El caso «no envía un intervalo incompleto» pasa a que el editor no lo aplica; el rechazo del servidor sigue en el schema |
| AC-27, AC-41, AC-42 | UAT manual (jsdom no calcula diseño ni desplazamiento táctil) | ratón, 360 px, teléfono real, tableta |
| AC-25, AC-26 | `utils/generateBlocks.test.ts`, `components/GenerateBlocksDialog.test.tsx` | ejemplo, resto descartado, contiguo, cada rechazo |
| AC-44, AC-45, AC-50, AC-51 | `components/SubmitWeeksDialog.test.tsx`, `components/AvailabilityView.test.tsx` | foco inicial, cada botón llama a `onConfirm` con sus semanas, 4, menos de 4 y sin posteriores, rango cubierto, avisos solo si aplican y junto a su botón, cancelar y `Escape` sin llamar; en la vista, envío en 2 y 3 pulsaciones desde la apertura |
| AC-53 | `components/WeekCalendar.test.tsx` | cerrada por defecto, el clic en `summary` abre y cierra, nombre accesible, ausente en solo lectura y deshabilitado (`Enter`, espacio y toque son nativos: UAT) |
| AC-46 a AC-48, AC-52 | `components/AvailabilityView.test.tsx` | punto de partida visible y de una pulsación, textos de origen, deshacer, un solo botón principal, sin «Aplicar a» ni textos bajo la grilla, nada condicional al abrir, `Select` de semana, borrador directo, solo lectura. Los casos de las fases 1 y 2 se adaptan según la tabla sin debilitar sus comprobaciones |
| AC-45, AC-49, AC-53, AC-54 | UAT manual (jsdom no calcula diseño) | 1366x650 como psicólogo y como recepción, conteo de pasos, 360 px, teclado y teléfono real (incluida la ayuda) |

Las pruebas con `getDb` mockeado no ejecutan SQL: la atomicidad de AC-09, los constraints y la migración se comprueban en una base local o desechable con orden expresa; si no, se informan como NO EJECUTADO.

## Matriz de pruebas

| Cambio | Unit | Integración | E2E / manual | Seguridad | Migración / rollback |
|---|---|---|---|---|---|
| Permisos por registro y plazo | Acción y páginas | Sesión por rol en UAT | Acceso por perfil | IDOR, escalada, cuenta revocada, envío fuera de plazo | No |
| Esquema de base de datos | Schema y servicio | SQL en base desechable | Envío múltiple | No aplica | Up y down solo en base local o desechable |
| Pantalla semanal, calendario, aviso y bloques | Utils y componentes | No | UAT por fase | Sin permisos nuevos | No |

La UAT aceptada de la fase 1 anterior queda como registro; sus casos de editor, guardado y acceso se rehacen sobre el flujo semanal. La fase 2 cambia el editor, así que la UAT de la fase 2 repite sobre el calendario los casos de AC-01 a AC-07, AC-10, AC-12 y AC-13. AC-09 y AC-11 siguen pendientes y se prueban sobre la nueva pantalla. La fase 3 cambia cómo se elige la semana y cómo se envía: su UAT repite AC-01, AC-02, AC-05, AC-06, AC-12 y AC-13 adaptados.

## Reutilización

- `lib/roles.ts` (`can`), `lib/auth.ts` (`getActor`, `requirePermission`), `lib/db.ts` (`getDb`), sin modificarlos.
- `scheduleSchema`, `listProfessionals`, `getProfessional`, `getSchedule`, la condición `IS_PROFESSIONAL`, `AvailabilityError` y el patrón de sentencia única con historial de `availability.service.ts`.
- Editor de intervalos y selector de profesional de `AvailabilityView.tsx`.
- `Intl.DateTimeFormat` con America/Lima, como en `CatalogHistorySheet.tsx`; sin librería de fechas.

## Plan de tareas

Rutas sin prefijo: `modules/availability/`. Las fases 2 a 5 se entregan por separado. Las fases 2 y 3 no tocan archivos sensibles.

### Fase 1
Enviar la semana (15 archivos)

- [x] T1 — Migración · archivos: `db/migrations/0013_availability_weeks.sql` · depende de: — · paralelo (con T2)
- [x] T2 — Semanas, plazo, ventana, schema y tipos · archivos: `utils/weeks.ts`, `utils/weeks.test.ts`, `schemas/availability.schema.ts`, `schemas/availability.schema.test.ts`, `types/availability.types.ts` · depende de: — · paralelo (con T1)
- [x] T3 — Lectura de semanas y escritura atómica con historial · archivos: `services/availability.service.ts`, `services/availability.service.test.ts` · depende de: T2 · paralelo (con T1)
- [x] T4 — Acción y pantalla semanal (reemplaza `saveScheduleAction`) · archivos: `actions/availability.actions.ts`, `actions/availability.actions.test.ts`, `components/AvailabilityView.tsx`, `components/AvailabilityView.test.tsx` · depende de: T3 · secuencial
- [x] T5 — Ruta, entrada de servidor y retiro del guardado recurrente · archivos: `server.ts`, `app/dashboard/availability/page.tsx`, `app/dashboard/availability/page.test.tsx`, `services/availability.service.ts`, `services/availability.service.test.ts`, `schemas/availability.schema.ts`, `schemas/availability.schema.test.ts`, `types/availability.types.ts` · depende de: T1, T4 · secuencial

### Fase 2
Vista calendario (11 archivos)

- [x] T16 — Lógica pura del calendario · archivos: `utils/calendar.ts`, `utils/calendar.test.ts` · depende de: — · secuencial (base)
- [x] T17 — Grilla y arrastre (ratón, táctil, teclado, solo lectura, un día en pantallas angostas) · archivos: `components/WeekCalendar.tsx`, `components/WeekCalendar.test.tsx`, `hooks/useBlockDrag.ts` · depende de: T16 · paralelo (con T18, T19)
- [x] T18 — Editor del bloque · archivos: `components/BlockEditor.tsx`, `components/BlockEditor.test.tsx` · depende de: T16 · paralelo (con T17, T19)
- [x] T19 — Copiar bloque o día · archivos: `components/CopyDialog.tsx`, `components/CopyDialog.test.tsx` · depende de: T16 · paralelo (con T17, T18)
- [x] T20 — Componer en la vista semanal, deshacer y retirar las tarjetas por día · archivos: `components/AvailabilityView.tsx`, `components/AvailabilityView.test.tsx` · depende de: T17, T18, T19 · secuencial

### Fase 3
Jerarquía de la pantalla (6 archivos)

- [ ] T21 — Confirmación de envío · archivos: `components/SubmitWeeksDialog.tsx`, `components/SubmitWeeksDialog.test.tsx` · depende de: — · paralelo (con T22)
- [ ] T22 — Ayuda (i) plegable y barra de controles del calendario en una línea · archivos: `components/WeekCalendar.tsx`, `components/WeekCalendar.test.tsx` · depende de: — · paralelo (con T21)
- [ ] T23 — Reordenar la vista: semana y acción arriba, «Partir de» y «Deshacer» en la barra del calendario, origen corto y envío con confirmación · archivos: `components/AvailabilityView.tsx`, `components/AvailabilityView.test.tsx` · depende de: T21, T22 · secuencial

### Fase 4
Aviso y quién falta (15 archivos)

- [ ] T6 — Instalar `alert` · archivos: `components/ui/alert.tsx` · depende de: — · secuencial (base)
- [ ] T7 — Estado de envíos por semana · archivos: `services/availability.service.ts`, `services/availability.service.test.ts`, `server.ts` · depende de: — · paralelo (con T8, T9)
- [ ] T8 — Aviso · archivos: `components/ReminderBanner.tsx`, `components/ReminderBanner.test.tsx` · depende de: T6 · paralelo
- [ ] T9 — Lista de quién falta · archivos: `components/SubmissionStatusList.tsx`, `components/SubmissionStatusList.test.tsx` · depende de: — · paralelo
- [ ] T10 — Integrar en ambas rutas y revalidar `/dashboard` · archivos: `index.ts`, `app/dashboard/page.tsx`, `app/dashboard/page.test.tsx`, `app/dashboard/availability/page.tsx`, `app/dashboard/availability/page.test.tsx`, `actions/availability.actions.ts`, `actions/availability.actions.test.ts` · depende de: T7, T8, T9 · secuencial

### Fase 5
Generar bloques (6 archivos)

- [ ] T11 — Lógica de bloques · archivos: `utils/generateBlocks.ts`, `utils/generateBlocks.test.ts` · depende de: — · secuencial (base)
- [ ] T14 — Diálogo de bloques · archivos: `components/GenerateBlocksDialog.tsx`, `components/GenerateBlocksDialog.test.tsx` · depende de: T11 · secuencial
- [ ] T15 — Integrar el generador · archivos: `components/AvailabilityView.tsx`, `components/AvailabilityView.test.tsx` · depende de: T14 · secuencial

## Preguntas abiertas

Si se aprueba la spec sin cambios, vale el valor propuesto. Las 1 a 4 son propuestas del orquestador, no requisitos del usuario.

1. (Propuesta del orquestador) Pasado el plazo, ¿el psicólogo queda sin poder enviar y lo carga recepción o administración, con registro? Propuesto: sí (RN-04, RN-05).
2. (Propuesta del orquestador) ¿El psicólogo puede modificar lo enviado hasta el plazo? Propuesto: sí, reenviando.
3. (Propuesta del orquestador) ¿Hay estado borrador además de enviado? Propuesto: sí, con «Guardar borrador» opcional (RN-06). Alternativa más simple: solo «Enviar».
4. (Propuesta del orquestador) ¿Qué pasa con el horario recurrente de `0011`? Propuesto: se conserva sin edición y solo prellena la primera semana (RN-10).
5. ¿Recepción puede cargar la semana en curso y las 4 abiertas, pero ninguna pasada? Propuesto: sí.
6. Un recepcionista o admin marcado como psicólogo, ¿puede enviar su propio horario fuera de plazo por tener `submit-any`? Propuesto: sí, queda registrado.
7. Tras el viernes 18:00, ¿las 4 semanas se cuentan desde la subsiguiente? Propuesto: sí (RN-03).
8. ¿Se puede enviar una semana sin horarios («no atiendo»)? Propuesto: sí.
9. ¿Los feriados alteran el plazo? Propuesto: no.
10. ¿Recepción necesita además el aviso de faltantes en «Inicio»? Propuesto: no; la lista está en «Disponibilidad».
11. ¿Sirve el orden de fases (envío, calendario, jerarquía, aviso, generar bloques)? Propuesto: sí. «Generar bloques» no cabe en la fase 2.
12. (Propuesta, pendiente de confirmar) ¿Qué es la «programación habitual»? Propuesto: la semana que más se repite entre las últimas 4 enviadas; en empate, la más reciente; sin historial, el horario de `0011`; sin nada, vacío (RN-10). Una semana enviada sin horarios cuenta como cualquier otra.
13. ¿Sirve el paso de 30 minutos al arrastrar? Propuesto: sí (RN-14). Alternativa: 15 minutos, más fino pero más difícil de acertar, sobre todo en táctil.
14. ¿Sirve mostrar de 07:00 a 21:00 por defecto? Propuesto: sí (RN-16); es un supuesto, no se conoce el horario del centro.
15. En táctil, ¿sirve que un toque cree el bloque y luego se arrastre su borde, en vez de crear arrastrando en vacío? Propuesto: sí; así deslizar el dedo sigue desplazando la página.
16. Al copiar un bloque sobre un horario ocupado, ¿no copiar en ningún día es lo esperado? Propuesto: sí (RN-12). Copiar un día sí reemplaza.
17. (Fase 3) Para enviar en 3 pasos como máximo, la confirmación ofrece solo «Solo esta semana» o «4 semanas»; ¿sirve dejar de elegir 2 o 3 semanas sueltas? Propuesto: sí. Si la pantalla abre en una semana con menos de tres posteriores, el segundo botón envía las que haya y lo dice.
18. (Fase 3) ¿Sirve que la ayuda (i) se abra en la propia página y se cierre con el mismo botón (`<details>` nativo)? Propuesto: sí. Alternativa: `npx shadcn@latest add popover` (flotante, cierra con `Escape` o al pulsar fuera; sin dependencias nuevas, un archivo más en `components/ui/`).

## Definition of Done

AC de la fase con evidencia en el veredicto del reviewer; lo no ejecutado de la matriz figura como NO EJECUTADO con su motivo.
