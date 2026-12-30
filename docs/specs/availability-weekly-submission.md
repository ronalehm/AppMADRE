# Envío semanal de disponibilidad (INC-04A)

- Módulo: availability
- Estado: borrador
- ID: SPEC-availability-weekly-submission
- Riesgo: medio en la fase 3 (solo pantalla y reglas de edición del calendario; sin permisos, servidor ni esquema); alto en la fase 4 (quién puede ver y editar, qué horario es reservable y una migración)
- Ruta: SDD-ADVANCED (disparadores: autorización y permisos; reglas de negocio; esquema de base de datos y migración `0015`)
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

Siguen vigentes en la spec anterior, y no se incluyen aquí: RN-01 (quién es profesional), AC-03 a AC-05 y AC-09, los servicios habilitados (RN-07, RN-08, AC-12 a AC-15) y el historial en pantalla (RN-10, AC-16, AC-17). RN-02 (propio o ajeno) la sustituye RN-18 en lo que toca a disponibilidad.

### Sustituciones dentro de esta spec

Las fases 1 y 2 están implementadas; sus reglas, AC y casillas no se editan. Desde la fase indicada, donde difieran vale la columna derecha.

| Fases 1 y 2 | Desde | Vale |
|---|---|---|
| Lista de semanas como `ToggleGroup` | 3 | `Select` «Semana» (RN-26) |
| RN-07, AC-01, AC-02, AC-12, AC-13: «Aplicar a», «Las 4 semanas» y envío directo | 3 | Diálogo de envío con confirmación: «Solo esta semana» o las semanas consecutivas, hasta 4 (RN-26) |
| AC-04, AC-05 y flujo de fase 1: «Armar manualmente» | 3 | «Desde cero» (RN-26) |
| RN-12, RN-14, AC-28 a AC-30, AC-35: pasos de 30 minutos y bloques de 60 | 3 | Pasos de 20 y turnos de 40 minutos (RN-25) |
| AC-36: atajo «Lunes a viernes» | 3 | «Lunes a sábado» |
| AC-34, AC-39 (dónde están «Ver las 24 horas» y la ayuda) | 3 | Barra del calendario; la ayuda en un diálogo (RN-26) |
| RN-04, RN-05, matriz de acceso: recepción edita y carga fuera de plazo | 4 | RN-18: recepción solo consulta |
| AC-07: «Pide a recepción que lo cargue.» | 4 | «Pide a administración que lo cargue.» |
| AC-08 y AC-10 (quién carga por otro) | 4 | Solo administración o superadmin (AC-55, AC-57) |
| RN-06, AC-01, AC-06: estado «Enviada» y botón «Enviar horario» | 4 | «Publicada» o «Confirmada» (RN-19); el botón pasa a «Publicar horario» |
| RN-10, AC-04, AC-05: habitual deducido de las últimas semanas | 5 | Plantilla guardada (RN-23) |
| RN-03, AC-02: 4 semanas abiertas y hasta 4 por envío | 5 | Horizonte de 26 semanas (RN-24) |
| AC-43 (pendiente) | 3 a 5 | Se comprueba sobre los controles vigentes en cada fase |

AC-09, AC-11, AC-13, AC-27 y AC-41 a AC-43 siguen sin marcar. Quedan retirados y ningún número se reutiliza: AC-19 a AC-24 (retirados antes); AC-44 a AC-54 con T21 a T23, AC-76 a AC-79 con T34 a T37, y AC-84 y AC-85 con T40 (el menú «⋯») (borradores anteriores, nunca aprobados ni implementados).

## Alcance y reglas

- Incluye: programación por semana calendario (lunes a domingo); borrador y publicación; plazo del viernes 18:00 (America/Lima); trazabilidad; vista de calendario semanal (fases 1 y 2); pantalla en 2 o 3 pasos y turnos de 40 minutos, con hasta las 4 semanas actuales (fase 3); recepción solo consulta y ratificación semanal por el psicólogo (fase 4); plantilla habitual guardada y publicación de hasta 26 semanas (fase 5).
- Fases posteriores, fuera de esta entrega: seguimiento de recepción y recordatorios (fase 6); generar bloques (fase 7).
- Cambio de fases (decisión del usuario: «sí, adelantá la pantalla a la fase 3»): la pantalla pasa a la fase 3, permisos y ratificación a la 4, y plantilla y horizonte a la 5; aviso (6) y generar bloques (7) no cambian. La fase 3 no depende de la ratificación, la plantilla guardada ni el horizonte de 26 semanas: usa el habitual deducido de RN-10.
- No incluye de la vista de calendario: vista mensual o por fechas sueltas, arrastrar bloques entre semanas, selección múltiple, copiar arrastrando con teclas modificadoras, desplazamiento automático al arrastrar hasta el borde de la pantalla, cambiar de día deslizando, zoom, rango de horas configurable o guardado por usuario, bloques que cruzan la medianoche, y cambios en esquema, servidor, permisos o historial (el modelo sigue siendo intervalos por día).
- No incluye la fase 3: cambios en permisos, `lib/roles.ts`, `lib/navigation.ts`, acciones, servicios, schemas, tipos, contratos con el servidor, esquema ni migraciones; estados nuevos, ratificación, plantilla guardada ni más de 4 semanas por envío.
- No incluye: correo, SMS, push ni ningún aviso fuera de la app; tareas programadas; citas, reservas, agenda, libre/ocupado o cronograma (INC-04B; saldrán de `package_sessions` de patients-history); «No puedo atender»; servicios por psicólogo; disponibilidad libre; DEC-32; historial en pantalla; feriados o excepciones por fecha como entidad propia; guardado automático; varias plantillas por profesional; copiar entre profesionales; exportar; cambios en admisión, `modules/patients`, `modules/users` o `AppSidebar`; dependencias nuevas. `lib/roles.ts` y `lib/navigation.ts` solo cambian lo que indica la fase 4.
- Reglas futuras que se dejan asentadas y no se implementan aquí: un paciente por psicólogo y horario, salvo sesión grupal, de pareja o familia; las citas son fijas. Reservar solo será posible sobre semanas confirmadas (RN-21).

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
- RN-11 (fase 6): falta quien es profesional y no tiene la semana confirmada (RN-19).
- RN-12 (fase 2): copiar un día reemplaza por completo los días destino; no se copia un día vacío. Copiar un bloque lo añade a los días destino; si en alguno se superpone, no se copia en ninguno. «Agregar» crea un intervalo completo: 09:00-10:00 en un día vacío; si no, empieza en el fin más tardío con la duración del intervalo que termina allí, recortado a 23:59.
- RN-13 (fase 7): el generador crea solo bloques completos en los días elegidos; ante cualquier superposición no agrega ninguno.
- RN-14 (fase 2): el arrastre ajusta a pasos de 30 minutos contados desde las 00:00. Solo se ajusta lo que se mueve: un bloque guardado con otros minutos (09:10) no cambia si no se toca ese borde; mover conserva la duración. El último límite del día es 23:59. Por arrastre no se crean ni se reducen bloques a menos de 30 minutos. Las horas exactas se escriben en el editor del bloque.
- RN-15 (fase 2): la pantalla nunca queda con intervalos superpuestos, incompletos ni invertidos. Crear y redimensionar se detienen en el bloque vecino (contiguos permitidos, sin fusionarlos); mover o escribir sobre un horario ocupado se rechaza y el bloque queda como estaba.
- RN-16 (fase 2): la grilla muestra de 07:00 a 21:00 y se amplía a horas enteras para que se vea completo todo bloque de la semana; «Ver las 24 horas» muestra el día entero. Ningún bloque queda oculto ni recortado.
- RN-17 (fase 2): el último cambio hecho en el calendario (crear, mover, redimensionar, editar, quitar o copiar) se puede deshacer hasta el siguiente cambio, envío o cambio de semana.
- RN-18 (fase 4): `availability:read-any` (recepción, admin, superadmin) solo permite consultar. `availability:submit-any` queda en admin y superadmin: editan, publican y cargan fuera de plazo por cualquiera. `availability:submit-own` no cambia. Quien solo consulta recibe del servidor lo publicado o confirmado: nada de borradores ni sugerencias. Recepción marcada como psicólogo edita lo propio como cualquier psicólogo (semanas abiertas) y consulta lo ajeno.
- RN-19 (fase 4): estados de una semana: «Sin horario» (sin registro), «Borrador», «Publicada» (antes «Enviada»; falta confirmar) y «Confirmada». «Confirmada» significa que existe una ratificación del contenido vigente (misma revisión).
- RN-20 (fase 4): publicar y ratificar son actos distintos. Ratificar es un evento propio, solo del propio profesional (nadie ratifica por otro, tampoco admin o superadmin), con quién, cuándo, semana, revisión e intervalos. Se registra aunque no cambie nada. Publicar nunca ratifica. Repetir la ratificación de la misma revisión no agrega eventos. La aplicación no actualiza ni borra ratificaciones.
- RN-21 (fase 4): solo una semana confirmada es reservable. La plantilla, lo sugerido, un borrador y lo publicado o cargado por administración sin ratificar no habilitan reserva. Si el contenido cambia después de ratificar, la semana vuelve a «Publicada»; publicar lo mismo la deja confirmada. Esta entrega no crea reservas: la regla queda como contrato para INC-04B y se muestra en el estado.
- RN-22 (fase 4): se ratifican la semana en curso y la siguiente. La siguiente debe ratificarse antes del viernes 18:00. Mientras el plazo está abierto el profesional puede «Se mantiene» (ratifica lo mostrado; si no estaba publicado, publica y ratifica a la vez) o «Hacer cambios» (edita y confirma). Vencido el plazo solo puede ratificar sin cambios lo ya publicado, por él o por administración; queda con su fecha y hora, de la que se deduce que fue fuera de plazo.
- RN-23 (fase 5): la plantilla habitual es un horario de lunes a domingo, uno por profesional, que se guarda de forma explícita; no se deduce. Se reutiliza `availability_schedules` y cada cambio queda en `availability_changes` (quién, cuándo, anterior y nuevo). La editan el propio profesional y `submit-any`. Usarla solo rellena la pantalla. Guardarla no publica ni ratifica nada.
- RN-24 (fase 5): se publica a «Solo esta semana», 4, 12 o 24 semanas consecutivas desde la que está en pantalla, o hasta una fecha (incluye la semana de esa fecha). Tope: 26 semanas desde la primera abierta. Solo entran semanas que el actor puede escribir; la operación es atómica (RN-07, RN-08).
- RN-25 (fase 3): turnos de 40 minutos. El clic en la grilla crea 40; el arrastre y las flechas ajustan a pasos de 20 minutos, con mínimo de 20; el editor sigue aceptando minutos exactos. «Agregar» crea 40 minutos: en un día vacío, 10:00-10:40; si no, desde el fin más tardío; si así terminaría después de las 13:00 y no hay nada desde las 15:00, crea 15:00-15:40 (ver pregunta 23). El sábado es un día como los demás.
- RN-26 (fase 3): hay una sola acción destacada, arriba, con «Guardar borrador» discreto y visible al lado. Reutilizar («Partir de») está visible, es de un clic y va en la barra del calendario. Copiar queda en cada día; «Ver las 24 horas» y la ayuda, en la barra del calendario. No hay menú de acciones. Enviar siempre pide confirmación en un diálogo, donde se elige el alcance. Ningún estado se expresa solo con color.

## Actores y matriz de acceso

«Marcado» es recepción, admin o superadmin con la marca de psicólogo.

Matriz vigente desde la fase 4. Hasta entonces rige la implementada: el psicólogo edita lo propio en semanas abiertas, y recepción, admin y superadmin editan y cargan fuera de plazo por cualquiera (RN-05).

| Actor | Ver | Editar y publicar propio | Editar ajeno | Cambiar fuera de plazo | Ratificar | Seguimiento (fase 6) |
|---|---|---|---|---|---|---|
| Psicólogo | Lo propio | Sí, semanas abiertas | No | No | Lo propio (RN-22) | No |
| Recepción | Cualquiera, solo publicado o confirmado | Solo si está marcada, semanas abiertas | No | No | Solo lo propio si está marcada | Sí |
| Admin, superadmin | Cualquiera | Solo si está marcado | Sí | Sí | Solo lo propio si está marcado | Sí |
| `user`, sin sesión o cuenta no activa | No | No | No | No | No | No |

Permisos: se agrega `availability:read-any` y `availability:submit-any` se restringe a admin y superadmin. Sesión, permiso, registro propio, ventana de semanas y plazo se comprueban en el servidor en cada llamada.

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

### Fase 3: pantalla en 2 o 3 pasos y turnos de 40 minutos

Pedido del usuario (textual): «y así la demás información queda denso, veo demasiado en la pantalla. y la acción principal queda relegada, además debe facilitarse reutilizar una planificación y en 2 o 3 pasos simples debe lograr completar su planificación semanal o para 4 semanas».

Solo cambia la pantalla y las reglas de edición del calendario. Acciones, servicios, contratos, permisos y estados («Sin enviar», «Borrador», «Enviada») son los implementados.

| Caso | Paso 1 | Paso 2 | Paso 3 |
|---|---|---|---|
| Enviar esta semana con lo ya cargado (habitual) | «Enviar horario» | «Solo esta semana» | no hay |
| Enviar lo ya cargado a varias semanas | «Enviar horario» | «4 semanas» | no hay |
| Reutilizar la semana anterior y enviar | «Semana anterior» | «Enviar horario» | «Solo esta semana» o «4 semanas» |

Editar bloques a mano o elegir otra semana suma pasos y queda fuera del máximo.

Referencia visual: el prototipo de `docs/handoff/front/` (`LEEME.md` y la interfaz de `horario.patch`). El parche no se aplica; si difiere de esta sección, vale esta sección.

**Cabecera**, en este orden (título, «Profesional» y «Semana» comparten fila cuando el ancho alcanza):

- Selector «Profesional», solo quien administra.
- La semana es el selector (`Select` «Semana»): cada opción con rango, estado y «Plazo vencido». La semana que abre no cambia.
- `Badge` de estado con texto: «Sin enviar», «Borrador», «Enviada» o «Cambios sin enviar» (hay registro y lo que está en pantalla difiere de lo cargado al abrir la semana). Aparte, «Plazo vencido» cuando corresponde.
- Una sola línea de plazo: «Envía antes del viernes <día> de <mes> a las 18:00.»; enviada y abierta, «Puedes actualizarlo hasta el viernes <día> de <mes> a las 18:00.»; vencida y editable, «El plazo de esta semana venció.»; vencida y bloqueada, «El plazo de la semana del <rango> venció. Pide a recepción que lo cargue.».
- «Enviar horario», única acción con relleno principal, y visible a su lado, discreto, «Guardar borrador» (solo si la semana no está enviada).
- **Aviso de la semana siguiente**, solo en la vista propia y con los datos ya cargados (`weeks[1]`, sin consulta nueva): si la semana siguiente no está enviada y no es la mostrada, «Falta enviar tu horario del <rango>. Vence el viernes <día> de <mes> a las 18:00.»; vencido su plazo, «Falta enviar tu horario del <rango>. El plazo venció. Pide a recepción que lo cargue.». «Ver semana» la elige, con la misma confirmación por cambios sin guardar. Los mensajes de resultado y de error van a continuación, arriba del calendario.

**Barra del calendario**:

- «Partir de», control segmentado de un clic (`ToggleGroup` de selección única): «Mi horario habitual», «Semana anterior» y «Desde cero»; en móvil se lee «Habitual», «Anterior» y «Desde cero», con el nombre accesible completo. Para otro profesional, «Horario habitual». Las opciones sin origen quedan deshabilitadas. «Deshacer» junto a él, solo cuando aplica.
- A la derecha, discretos: «Ver 24 h» (nombre accesible «Ver las 24 horas», con estado pulsado) y el botón (i) «Ayuda del calendario», que abre un `Dialog` con el texto de gestos.
- El origen de lo sugerido va dentro del calendario, bajo la barra: «Habitual: semana del <rango>.», «Habitual registrado.» o «Copiado de la semana del <rango>.».

**Días y grilla**: cada cabecera de día conserva «Agregar» y «Copiar a…», compactos (icono con nombre accesible y `title`), siempre visibles; «Copiar a…» deshabilitado en un día vacío. Bajo la grilla no quedan controles ni textos visibles salvo el editor del bloque seleccionado; se conserva la región `aria-live`.

**Envío** (`SendDialog`): «Enviar horario» no escribe; abre un diálogo con dos botones grandes, cada uno con sus fechas: «Solo esta semana» y, si desde la mostrada hay 2 o más semanas editables consecutivas, «<n> semanas», con n de hasta 4. Elegir uno confirma y envía. Cada botón tiene asociado su aviso «Se reemplazará el horario de: <rangos>.»; con la semana vacía se lee antes «Enviarás la semana sin horarios.». «Cancelar» o `Escape` no envía. Reemplaza a «Aplicar a» y «Las 4 semanas».

**Solo lectura:** sin acción principal, «Guardar borrador», «Partir de», «Agregar», «Copiar a…» ni ayuda; «Ver las 24 horas» se conserva.

**Tamaños:** en 1366x650 (portátil 1366x768, zoom 100 %) se ven sin desplazar la acción principal, «Partir de», la cabecera de días y la grilla de 07:00 a 13:00, también con el aviso (ver pregunta 29). A 360 px no hay desplazamiento horizontal.

**Turnos** (RN-25): líneas tenues cada 20 minutos, clic y «Agregar» de 40, arrastre cada 20 (el prototipo no los trae), atajo «Lunes a sábado». Los bloques ya guardados con otros minutos no cambian.

No se toma del prototipo en esta fase: reservas, `BookingDialog`, citas fijas, permisos, «Pide a administración», pendientes en Inicio ni migraciones.

### Fase 4: recepción solo consulta y ratificación semanal

Sobre la pantalla de la fase 3: la ratificación ocupa el lugar de la acción principal y «Enviar horario» pasa a «Publicar horario» (mismo diálogo), que queda discreto al lado cuando no es la principal, igual que «Hacer cambios».

- **Permisos** (RN-18): en `lib/roles.ts` una entrada nueva (`availability:read-any`) y una línea cambiada (`availability:submit-any` pasa a `ADMINS`). En `lib/navigation.ts`, «Disponibilidad» pide `availability:read-any`. Otro trabajo en curso puede tocar `lib/roles.ts`: el diff se limita a esas líneas.
- **Acceso por registro:** la página y la acción calculan sobre el profesional elegido `any` (`submit-any`), `own` (`submit-own` y es el propio) o `read` (`read-any`). Con `read` todo es de solo lectura, sin «Partir de», envío, borrador ni texto de plazo.
- **Estados** (RN-19): `Badge` con texto «Sin horario», «Borrador», «Publicada» o «Confirmada». Con `read`, una semana no confirmada añade «No reservable»; un borrador se muestra como «Sin horario».
- **Ratificar** (RN-20, RN-22), solo en la semana en curso y la siguiente, propias y sin confirmar. La pantalla abre en la siguiente si falta confirmarla.
  - Con horario a la vista (publicado, borrador o sugerido) el calendario abre sin edición, con «Se mantiene» (principal) y «Hacer cambios».
  - «Hacer cambios» habilita el calendario y «Partir de»; los botones pasan a «Confirmar con cambios» y «Cancelar» (vuelve a lo anterior).
  - Sin nada que mostrar, abre editable con «Confirmar semana».
  - Vencido el plazo solo queda «Se mantiene», y únicamente si está publicada.
  - Mensajes: «Semana confirmada.»; en una confirmada, «Confirmada el <fecha> a las <hora>.». Editar una confirmada avisa «Al cambiarla tendrás que confirmarla otra vez.».

| Caso | Paso 1 | Paso 2 | Paso 3 |
|---|---|---|---|
| La semana siguiente se mantiene | «Se mantiene» | no hay | no hay |
| Confirmar con la semana anterior | «Hacer cambios» | «Semana anterior» | «Confirmar con cambios» |

### Fase 5: plantilla habitual y publicar varias semanas

- **Plantilla** (RN-23): «Guardar como plantilla», acción discreta en la barra del calendario, guarda lo que está en pantalla; «Mi plantilla» reemplaza a «Mi horario habitual» en «Partir de» y queda deshabilitada sin plantilla. Las filas existentes de `availability_schedules` ya valen como plantilla. Mensaje: «Plantilla guardada.».
- **Publicar** (RN-24): el diálogo de envío (`SendDialog`) pasa a ofrecer «Solo esta semana», «4 semanas», «12 semanas», «24 semanas» y «Hasta una fecha» (`Input type="date"` y «Publicar»). Cada opción dice el rango que cubre. Reemplaza a las dos opciones de la fase 3.
- Antes de publicar, el diálogo dice cuántas semanas tienen otro horario y cuántas de ellas están confirmadas: «Se reemplazarán 3 semanas; 1 dejará de estar confirmada.».
- La lista «Semana» llega hasta el horizonte de 26 semanas.

### Fase 6: seguimiento y recordatorios (posterior; se detalla antes de aprobarla)

Recordatorios solo dentro de la app: miércoles 9:00, jueves 16:00 y viernes 12:00 y 18:00 (America/Lima), sobre la ratificación pendiente. Donde el texto de abajo y AC-14 a AC-18 dicen «enviado», debe leerse «confirmado».

- Aviso (`ReminderBanner`) para quien tiene `submit-own`, en `/dashboard` y en «Mi horario», sobre la semana siguiente mientras no esté enviada: antes del plazo, «Falta enviar tu horario del <rango>. Vence el viernes <fecha> a las 18:00.»; vencido, «No enviaste tu horario del <rango> y el plazo venció. Pide a administración que lo cargue.». Con enlace a `/dashboard/availability`. No se puede descartar.
- Lista (`SubmissionStatusList`) para `submit-any`, arriba de «Disponibilidad»: semana (por defecto la siguiente), «Faltan n de m», y cada profesional con «Falta», «Borrador», «Enviado» o «Enviado por recepción o administración». Cada fila enlaza a `?professional=<id>&week=<lunes>`.

### Fase 7: generar bloques (posterior)

- «Generar bloques»: `Dialog` con «Desde», «Hasta», «Duración (minutos)», días y vista previa. Mensajes: «La duración debe ser un número de minutos mayor que cero.», «La duración no entra en el rango.», «La hora de fin debe ser posterior a la de inicio.», «Hay horarios que se superponen.», «No se pueden superar 500 intervalos por semana.».

### Aprovechable de `docs/handoff/front/horario.patch` en fases posteriores

Se anota, no se detalla ni se aprueba aquí.

- Fase 4: separar permisos de consulta total y de reserva (`availability:read-all`, `availability:book` en el parche; RN-18 usa hoy `availability:read-any`). El parche además quita a la recepción marcada la edición propia, lo que difiere de RN-18.
- Fase 6: aviso en Inicio y lista de pendientes.
- INC-04B: restricción de exclusión en base de datos contra citas superpuestas, con excepción para sesión grupal, de pareja o familia (el parche no la contempla). Su migración usa el número `0014`, ya ocupado por patients-history.

### Archivos

Rutas sin prefijo: `modules/availability/`.

| Archivo | Origen | Fase |
|---|---|---|
| `utils/weeks.ts` | nuevo en fase 1: lunes, plazo, ventana y sugerencias; no había utilidades de semana | 1, 5 |
| `schemas/availability.schema.ts`, `types/availability.types.ts` | existentes, se extienden | 1, 4, 5 |
| `services/availability.service.ts`, `actions/availability.actions.ts` | existentes, se extienden | 1, 4, 5, 6 |
| `server.ts` | existente | 1, 6 |
| `components/AvailabilityView.tsx` | existente, semanal; compone el calendario | 1 a 5, 7 |
| `app/dashboard/availability/page.tsx` | existente; lee `?professional` y `?week` | 1, 4, 6 |
| `db/migrations/0015_availability_confirmations.sql` | nuevo: no hay dónde registrar la ratificación | 4 |
| `lib/roles.ts`, `lib/navigation.ts` | existentes, cambio mínimo (RN-18) | 4 |
| `components/SendDialog.tsx` | nuevo sobre `Dialog` y `Button` (y `Input` en fase 5): no hay confirmación de envío con alcance | 3, 5 |
| `components/WeekCalendar.tsx`, `components/CopyDialog.tsx`, `utils/calendar.ts` | existentes; turnos de 40 y paso de 20, barra con «Ver las 24 horas» y ayuda, origen, cabecera de día compacta, atajo «Lunes a sábado» | 3 |
| `utils/calendar.ts` | nuevo: lógica pura de RN-12 y RN-14 a RN-16 (minutos, ajuste, crear, mover, redimensionar, rango, copiar); valida superposiciones con `scheduleSchema` | 2 |
| `components/WeekCalendar.tsx`, `hooks/useBlockDrag.ts` | nuevos: no hay grilla horaria ni arrastre en el proyecto; `Calendar` de shadcn es un selector de fechas y agrega dependencia | 2 |
| `components/BlockEditor.tsx`, `components/CopyDialog.tsx` | nuevos sobre `Input`, `Label`, `Select`, `Button`, `Dialog` y `ToggleGroup` | 2 |
| `components/ReminderBanner.tsx`, `components/SubmissionStatusList.tsx` | nuevos: no hay aviso ni lista equivalente | 6 |
| `app/dashboard/page.tsx` | existente; compone el aviso | 6 |
| `utils/generateBlocks.ts`, `components/GenerateBlocksDialog.tsx` | nuevos: RN-13 | 7 |

UI: `Button`, `Input`, `Label`, `Select`, `Card`, `Badge`, `ToggleGroup`, `AlertDialog`, `Dialog`: shadcn (instalado). `Alert`: shadcn (instalar en fase 6: `npx shadcn@latest add alert`). Sin dependencias nuevas.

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

// Fase 3: sin cambios de contrato con el servidor. Props de los componentes nuevos
type SendDialogProps = {
  title: string; // "Enviar horario"
  weeks: WeekState[]; // consecutive writable weeks from the one on screen, oldest first, 1 to 4
  schedule: Schedule;
  onConfirm: (weeks: WeekState[]) => void;
  onClose: () => void;
};
// WeekCalendar keeps `onCopyDay` and `actions` («Partir de» and «Deshacer» go there)
// and gains `origin?: string | null`.

// Fase 4
// saveWeeksSchema.intent: "draft" | "submit" | "confirm"; "confirm" takes exactly one week.
// "confirm" publishes the intervals if they differ from the stored ones and records the ratification.
type Access = "any" | "own" | "read";
type WeekState = /* fase 1 */ & {
  confirmedAt: string | null; // ISO instant; only a ratification of the current revision
  confirmable: boolean; // own record, current or next week, not yet confirmed
};
getPlanningWeeks(professionalId: string, now: Date, access: Access): Promise<WeekState[]>;
// With "read": drafts come as status "none" with no intervals; usual and previous are null; all locked.

// Fase 5
saveTemplateAction(input: {
  professionalId: string;
  intervals: Schedule;
  expected: Schedule; // the template loaded on screen
}): Promise<ActionResult>;
// saveWeeksSchema.weeks: max 26. WeekState.usual is the saved template: { intervals } | null.
// SendDialogProps.weeks: every writable week up to the horizon.

// Fase 6
getSubmissionStatus(weekStart: string): Promise<
  { professionalId: string; name: string; status: "none" | "draft" | "submitted"; byStaff: boolean }[]
>;
```

`saveWeeksAction` revisa en este orden sesión y permiso, schema, registro propio, semanas permitidas (RN-03 a RN-05) y «enviada no vuelve a borrador» (RN-06, en la escritura), y revalida `/dashboard/availability` (y `/dashboard` desde fase 6). Solo se registra en consola el código del error.

Desde la fase 4, «semanas permitidas» depende del acceso: `read` no escribe nada; `confirm` exige registro propio y `submit-own` (también para admin), semana en curso o siguiente y, sin `submit-any` y con el plazo vencido, una semana ya publicada con esos mismos intervalos. Ratificar y publicar van en la misma sentencia que su historial. En `availability_week_changes` la publicación hecha al confirmar se registra como `submit`.

### Migración `db/migrations/0015_availability_confirmations.sql` (fase 4)

`0012` es de admisión, `0013` ya está aplicada en la base de pruebas y `0014` es de patients-history. Solo crea una tabla; no altera las anteriores ni datos. Down manual en comentario.

- `availability_week_confirmations`: `professional_id uuid not null` (sin FK: el registro sobrevive a la cuenta), `week_start date not null check (extract(isodow from week_start) = 1)`, `revision integer not null check (revision > 0)`, `intervals jsonb not null` (arreglo), `confirmed_by text not null check (confirmed_by = professional_id::text)`, `confirmed_at timestamptz not null default now()`; clave primaria `(professional_id, week_start, revision)`.

Las semanas ya enviadas quedan «Publicadas», sin ratificación; no hay relleno de datos. La migración debe aplicarse antes de desplegar el código. Las fases 3 y 5 no necesitan migración (RN-23).

### Migración `db/migrations/0013_availability_weeks.sql` (fase 1; `0012` es de INC-05)

Solo crea tablas; no altera las de `0011` ni datos existentes. Down manual en comentario (patrón de `0011`).

- `availability_weeks`: `professional_id uuid references app_users(id) on delete cascade`, `week_start date check (extract(isodow from week_start) = 1)`, `intervals jsonb not null` (arreglo), `status text check (status in ('draft','submitted'))`, `revision integer not null check (revision > 0)`, `submitted_at timestamptz`, `submitted_by text`, `updated_at timestamptz not null default now()`; clave primaria `(professional_id, week_start)`; `submitted_at` y `submitted_by` presentes si y solo si está enviada; índice `(week_start)`.
- `availability_week_changes`: `id bigint identity`, `professional_id uuid not null` (sin FK), `week_start date not null`, `action text check (action in ('draft','submit'))`, `actor_id text not null check (btrim(actor_id) <> '')`, `changed_at timestamptz not null default now()`, `before jsonb` (null si no había registro), `after jsonb not null`; índice `(professional_id, week_start, changed_at desc)`.

La escritura de todas las semanas y su historial es una sola sentencia que aborta entera si alguna semana no cumple la revisión, también ante guardados simultáneos. Ni esta spec ni su aprobación autorizan aplicar la migración en una base real o compartida: requiere orden expresa. La UAT la necesita aplicada en la base de pruebas.

### Impacto sobre INC-04B

La agenda deberá ofrecer solo semanas confirmadas (RN-21): `availability_weeks` en `submitted` con una fila de `availability_week_confirmations` de la misma revisión; nunca `availability_schedules`, que es la plantilla. Queda para INC-04B decidir qué pasa con citas ya reservadas cuando una semana cambia y deja de estar confirmada. El historial en pantalla de la spec anterior deberá incluir `availability_week_changes` y las ratificaciones.

## No funcionales

- Privacidad: la lista y el selector muestran solo nombre (o correo si no hay nombre).
- Zona horaria: el plazo y «la semana en curso» se calculan en America/Lima con la hora del servidor; el navegador no decide.
- Accesibilidad: semanas, días y botones tienen nombre accesible con su fecha; el estado se expresa con texto, no solo color.

## Fallos, seguridad y recuperación

| Fallo o amenaza | Detección | Respuesta | Recuperación |
|---|---|---|---|
| Id ajeno en la acción o en la URL (IDOR) | Registro propio en servidor | Rechazo genérico o se ignora el parámetro | No requiere |
| Envío fuera de plazo manipulando la llamada o con la pantalla abierta | Plazo calculado en el servidor | Rechazo con mensaje, sin escribir | Administración lo carga |
| Recepción llama a la acción para escribir (desde fase 4) | Permiso en servidor | Rechazo genérico | No requiere |
| Ratificar por otro, o una revisión que cambió | Registro propio, revisión y constraint | Rechazo, sin escribir | Recargar y repetir |
| Ratificación repetida (doble clic) | Clave primaria | Un solo evento | No requiere |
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

### Fase 3: pantalla en 2 o 3 pasos y turnos

- [ ] AC-82 (RN-26) Dada una semana abierta editable, los tres casos de la tabla de pasos se completan en 2, 2 y 3 pasos, sin desplazarse.
- [ ] AC-83 (RN-07, RN-26) Dada una semana editable, cuando pulsa «Enviar horario», entonces no se escribe nada hasta elegir: el diálogo ofrece el botón «Solo esta semana» y, si hay 2 o más editables consecutivas desde la mostrada, «<n> semanas» (máximo 4), cada uno con sus fechas y sus reemplazos, más el aviso de semana vacía; el elegido envía exactamente esas semanas una sola vez; «Cancelar» o `Escape` no envía. No existe «Aplicar a».
- [ ] AC-90 (RN-26) Dada una semana editable, arriba se ven la semana como selector con el estado de cada opción, el `Badge` de estado, una sola línea de plazo, «Enviar horario» como único botón con relleno principal y, si no está enviada, «Guardar borrador» discreto a su lado; al cambiar el contenido de una semana con borrador o enviada el `Badge` dice «Cambios sin enviar», y al deshacer vuelve al estado anterior. No existe el menú «⋯».
- [ ] AC-91 (RN-26, negativo) Dada una semana enviada no hay «Guardar borrador»; en una de solo lectura no hay «Enviar horario», «Guardar borrador», «Partir de», «Agregar», «Copiar a…» ni ayuda, y «Ver las 24 horas» funciona.
- [ ] AC-92 (RN-10, RN-26) Dada una semana editable, la barra del calendario ofrece «Mi horario habitual», «Semana anterior» y «Desde cero» como control segmentado (a 360 px «Habitual», «Anterior» y «Desde cero», con el nombre accesible completo), deshabilitadas las que no tienen origen; aplica con un clic, «Deshacer» aparece según AC-05 y el origen de lo sugerido se lee dentro del calendario.
- [ ] AC-93 (RN-26) Dada una semana editable, cada día tiene «Agregar» y «Copiar a…» (deshabilitado si está vacío); «Ver las 24 horas» y «Ayuda del calendario» están en la barra del calendario, la ayuda abre un diálogo que se cierra con `Escape` y devuelve el foco; bajo la grilla no hay controles ni textos visibles salvo el editor del bloque seleccionado.
- [ ] AC-94 (RN-26) Dada la vista propia con la semana siguiente sin enviar y otra semana en pantalla, se ve «Falta enviar…» con el texto según el plazo y «Ver semana» la abre (pidiendo confirmación si hay cambios sin guardar); no se ve si está enviada, si es la mostrada o en la vista de otro profesional.
- [ ] AC-86 (RN-26) Dado un viewport de 1366x650, como psicólogo y como recepción o admin con profesional elegido, se ven sin desplazar la acción principal, «Partir de», la cabecera de días y la grilla de 07:00 a 13:00.
- [ ] AC-87 Dado solo el teclado y 360 px, puede elegir semana, reutilizar, copiar un día, abrir la ayuda, guardar borrador y enviar sin desplazamiento horizontal ni perder el foco; cada estado se lee como texto.
- [ ] AC-80 (RN-25) Dado un día vacío, un clic a las 15:10 crea 15:00 a 15:40 y «Agregar» crea 10:00 a 10:40; con un turno que termina a las 13:00, «Agregar» crea 15:00 a 15:40; el arrastre y las flechas mueven de a 20 minutos; el editor acepta 09:50; un bloque guardado 09:10 no cambia si no se toca.
- [ ] AC-81 (RN-25) Dado un sábado, admite lo mismo que los demás días y «Lunes a sábado» lo incluye al copiar.
- [ ] AC-88 (negativo) Dado el diff de la fase, no modifica `lib/`, `db/`, `app/` ni las acciones, servicios, schemas o tipos de `modules/availability/`.

### Fase 4: recepción solo consulta y ratificación

- [ ] AC-55 (RN-18, negativo) Dada recepción, cuando abre un profesional ajeno, entonces no ve «Partir de», publicar, borrador, editor ni ratificación, y una llamada directa a la acción con cualquier `intent` y cualquier semana se rechaza sin escribir.
- [ ] AC-56 (RN-18, negativo) Dada recepción consultando una semana en borrador o sin registro, entonces no recibe del servidor sus intervalos ni sugerencias; una publicada o confirmada se ve, con «No reservable» si no está confirmada.
- [ ] AC-57 (RN-18) Dados admin o superadmin, editan y publican por cualquiera, también fuera de plazo; el psicólogo y la recepción marcada editan solo lo propio en semanas abiertas; un id ajeno o un `user` se rechaza.
- [ ] AC-58 (RN-18) Dada recepción, ve «Disponibilidad» en el menú y puede abrirla; `user` y quien no tiene sesión no.
- [ ] AC-59 (RN-20) Dado un psicólogo con la semana siguiente publicada, cuando pulsa «Se mantiene» (un clic), entonces queda «Confirmada», existe un evento con quién, cuándo, semana, revisión e intervalos, y el contenido y su fecha de publicación no cambian.
- [ ] AC-60 (RN-22) Dada la semana siguiente sin publicar con un horario sugerido o en borrador, cuando pulsa «Se mantiene», entonces queda publicada y confirmada en la misma operación, con su historial.
- [ ] AC-61 (RN-22) Dada esa semana, cuando pulsa «Hacer cambios», edita y pulsa «Confirmar con cambios», entonces quedan confirmados los intervalos nuevos; «Cancelar» restaura lo anterior sin escribir.
- [ ] AC-62 (RN-20, RN-21, negativo) Dado un horario publicado a una o varias semanas, guardado como borrador o solo sugerido, entonces ninguna figura «Confirmada» ni hay eventos de ratificación.
- [ ] AC-63 (RN-20, negativo) Dado lo cargado por administración, queda «Publicada»; admin o superadmin no tienen «Se mantiene» sobre otro, y la llamada directa o una inserción con `confirmed_by` distinto del profesional se rechaza.
- [ ] AC-64 (RN-21) Dada una semana confirmada, cuando su contenido cambia (por el profesional o por administración), entonces vuelve a «Publicada» y el evento anterior se conserva; publicar lo mismo la deja confirmada.
- [ ] AC-65 (RN-22) Dado el viernes previo a las 18:00:00 de Lima ya alcanzado, el profesional puede «Se mantiene» sobre lo publicado, pero no cambiarlo ni confirmar una semana sin publicar; a las 17:59:59 puede ambas cosas.
- [ ] AC-66 (RN-08, negativo) Dada una revisión que cambió desde que se cargó la pantalla, ratificar se rechaza con «El horario cambió mientras tanto. Recarga la página.» sin escribir; dos ratificaciones de la misma revisión dejan un solo evento.
- [ ] AC-67 (RN-22, negativo) Dada una semana pasada o posterior a la siguiente, no se ofrece ratificar y la acción lo rechaza.
- [ ] AC-68 Dada una base desechable con `0013`, cuando se aplica `0015`, entonces crea la tabla sin modificar datos, las semanas enviadas quedan sin ratificación y el down la revierte.
- [ ] AC-89 (RN-22, RN-26) Dada una semana propia por confirmar, la única acción con relleno principal es «Se mantiene», «Confirmar con cambios» o «Confirmar semana» según el caso, y los dos casos de la tabla de pasos de la fase se completan en 1 y 3 pasos.

### Fase 5: plantilla y publicar varias semanas

- [ ] AC-69 (RN-23) Dado un psicólogo, cuando pulsa «Guardar como plantilla», entonces «Mi plantilla» carga esos intervalos en cualquier semana y hay un registro con quién, cuándo, anterior y nuevo; guardar lo mismo no registra nada; publicar semanas no cambia la plantilla.
- [ ] AC-70 (RN-23) Dado un profesional sin plantilla guardada, «Mi plantilla» está deshabilitada aunque tenga semanas publicadas; una semana sin registro abre vacía.
- [ ] AC-71 (RN-18, RN-23, negativo) Dado un id ajeno o recepción, guardar la plantilla se rechaza sin escribir; si la plantilla cambió desde que se cargó, se rechaza con el mensaje de recarga.
- [ ] AC-72 (RN-24) Dada una semana abierta, «Solo esta semana», «4», «12» y «24 semanas» publican exactamente esa cantidad de semanas consecutivas desde la mostrada; ninguna queda confirmada por publicarse.
- [ ] AC-73 (RN-24) Dado «Hasta una fecha», publica desde la semana mostrada hasta la que contiene la fecha; una fecha anterior o más allá del tope no se puede confirmar y la acción rechaza más de 26 semanas o una fuera del horizonte.
- [ ] AC-74 (RN-24, RN-21) Dadas semanas destino con otro horario, el diálogo dice cuántas se reemplazan y cuántas dejan de estar confirmadas; «Cancelar» o `Escape` no publica.
- [ ] AC-75 (RN-07, RN-08, negativo) Dado que una de las semanas destino cambió, no se escribe ninguna.

### Fase 6: aviso y quién falta

- [ ] AC-14 (RN-11) Dado un profesional sin la semana siguiente enviada y plazo abierto, cuando abre `/dashboard` o «Mi horario», entonces ve el aviso con el rango y la fecha límite; un borrador no lo quita.
- [ ] AC-15 (RN-02) Dado el plazo vencido sin envío, entonces el aviso cambia al texto de vencido.
- [ ] AC-16 (negativo) Dado que ya envió, o no es profesional, entonces no ve aviso.
- [ ] AC-17 (RN-11) Dada recepción o administración, cuando abre «Disponibilidad», entonces ve «Faltan n de m» para la semana siguiente y cada profesional con su estado, puede cambiar de semana y el enlace abre ese profesional y semana.
- [ ] AC-18 (negativo) Dado un psicólogo o un `user`, entonces no se consulta ni se muestra la lista.

### Fase 7: generar bloques

- [ ] AC-25 (RN-13) Dado 09:00 a 12:00, 50 minutos, lunes y miércoles, la vista previa muestra 09:00-09:50, 09:50-10:40 y 10:40-11:30, y al confirmar cada día los recibe sin guardar.
- [ ] AC-26 (RN-13, negativo) Dada una duración no positiva o mayor que el rango, rango invertido, superposición o más de 500 intervalos, no se agrega nada y se muestra el mensaje; sin días no se puede confirmar.

## Trazabilidad

| RN | Contrato o tabla | AC | Prueba |
|---|---|---|---|
| RN-01 | `scheduleSchema`, `saveWeeksSchema` | AC-01, AC-03 | schema, componente |
| RN-02 | `utils/weeks.ts` | AC-07, AC-15 | `utils/weeks.test.ts`, acción |
| RN-03 a RN-05 | ventana y `saveWeeksAction` | AC-02, AC-07, AC-08, AC-10 | `utils/weeks.test.ts`, acción |
| RN-06 | `status` | AC-06 | servicio, acción, componente |
| RN-07, RN-08 | escritura atómica, `revision` | AC-02, AC-09, AC-12, AC-83 | servicio, componente |
| RN-09 | `availability_week_changes` | AC-11 | servicio |
| RN-10 | `usual`, `previous` | AC-04, AC-05 | `utils/weeks.test.ts`, servicio, componente |
| RN-11 | `getSubmissionStatus` | AC-14 a AC-18 | servicio, componentes, páginas |
| RN-12 | `utils/calendar.ts` | AC-35 a AC-37 | `utils/calendar.test.ts`, componentes |
| RN-13 | `generateBlocks` | AC-25, AC-26 | `utils/generateBlocks.test.ts`, diálogo |
| RN-14 | `utils/calendar.ts` | AC-28 a AC-30 | `utils/calendar.test.ts`, `WeekCalendar.test.tsx` |
| RN-15 | `utils/calendar.ts`, `scheduleSchema` | AC-31, AC-33 | utils, componentes |
| RN-16 | `visibleRange` | AC-27, AC-39 | utils, componente |
| RN-17 | `AvailabilityView` | AC-38 | `AvailabilityView.test.tsx` |
| RN-18 | `lib/roles.ts`, `Access` | AC-55 a AC-58, AC-71 | roles, navegación, página, acción, servicio |
| RN-19 | `WeekState.confirmedAt` | AC-56, AC-59, AC-64 | servicio, componente |
| RN-20, RN-21 | `availability_week_confirmations` | AC-59, AC-62 a AC-64, AC-68 | servicio, acción, SQL desechable |
| RN-22 | `intent: "confirm"` | AC-60, AC-61, AC-65 a AC-67 | schema, acción, componente |
| RN-23 | `availability_schedules`, `availability_changes` | AC-69 a AC-71 | servicio, acción, componente |
| RN-24 | `saveWeeksSchema`, `SendDialog` | AC-72 a AC-75 | weeks, schema, diálogo |
| RN-25 | `utils/calendar.ts` | AC-80, AC-81 | calendar, grilla, copia |
| RN-26 | `SendDialog`, `WeekCalendar`, vista | AC-82, AC-83, AC-86, AC-87, AC-89 a AC-94 | componentes y UAT |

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
| AC-55 a AC-58 | `lib/roles.test.ts`, `lib/navigation.test.ts`, página, acción, servicio | matriz completa con y sin marca, cada `intent` por rol, borrador y sugerencias ausentes en `read`, menú |
| AC-59 a AC-67 | schema, servicio, acción, `components/AvailabilityView.test.tsx` | confirmar con y sin cambios, sin registro, borrador, por otro, 17:59:59 y 18:00:00, revisión vieja, repetido, semana fuera de rango, invalidación |
| AC-89 | `components/AvailabilityView.test.tsx`; pasos por UAT | acción principal por estado |
| AC-63, AC-68 | SQL en base desechable, con orden expresa | constraint, clave primaria, up y down |
| AC-69 a AC-71 | servicio, acción, componente | guardar, sin cambios, ajeno, desactualizada, sin plantilla |
| AC-72 a AC-75 | `utils/weeks.test.ts`, schema, `components/SendDialog.test.tsx`, vista | cada cantidad, fecha a mitad de semana, cambio de año, tope 26 y 27, conteo de reemplazos, cancelar |
| AC-82, AC-83 | `components/SendDialog.test.tsx`, `components/AvailabilityView.test.tsx` | una sola opción, 2, 3 y 4 semanas, semanas bloqueadas excluidas, reemplazos nombrados, semana vacía, cancelar y `Escape` sin llamada, una sola llamada, pulsaciones por caso |
| AC-90, AC-91, AC-92, AC-94 | `components/AvailabilityView.test.tsx` | cada estado del `Badge`, «Cambios sin enviar» y deshacer, cada texto de plazo, único botón principal, borrador oculto en enviada, solo lectura, segmentado con nombres accesibles y deshabilitados, aviso con plazo abierto y vencido, ausente en los tres casos negativos |
| AC-91, AC-93 | `components/WeekCalendar.test.tsx` | «Agregar» y «Copiar a…» por día, deshabilitado vacío, barra, ayuda en diálogo y foco, origen, nada bajo la grilla, solo lectura |
| AC-80, AC-81 | `utils/calendar.test.ts`, `components/WeekCalendar.test.tsx`, `components/CopyDialog.test.tsx` | pasos de 20, mínimo 20, 40 por defecto, 10:00, fin a las 12:40 y 13:00, algo desde las 15:00, día lleno, 09:10 intacto, sábado |
| AC-82, AC-86, AC-87 | UAT manual (jsdom no calcula diseño) | 1366x650, conteo de pasos, 360 px, teléfono real |
| AC-88 | revisión del diff | archivos tocados |

Las pruebas con `getDb` mockeado no ejecutan SQL: la atomicidad de AC-09, los constraints y la migración se comprueban en una base local o desechable con orden expresa; si no, se informan como NO EJECUTADO.

## Matriz de pruebas

| Cambio | Unit | Integración | E2E / manual | Seguridad | Migración / rollback |
|---|---|---|---|---|---|
| Permisos por registro y plazo | Acción y páginas | Sesión por rol en UAT | Acceso por perfil | IDOR, escalada, cuenta revocada, envío fuera de plazo | No |
| Esquema de base de datos | Schema y servicio | SQL en base desechable | Envío múltiple | No aplica | Up y down solo en base local o desechable |
| Pantalla semanal, calendario, aviso y bloques | Utils y componentes | No | UAT por fase | Sin permisos nuevos | No |

La UAT aceptada de la fase 1 anterior queda como registro; sus casos de editor, guardado y acceso se rehacen sobre el flujo semanal. La fase 2 cambia el editor, así que la UAT de la fase 2 repite sobre el calendario los casos de AC-01 a AC-07, AC-10, AC-12 y AC-13. AC-09 y AC-11 siguen pendientes y se prueban sobre la nueva pantalla. La fase 3 adapta las pruebas existentes a los controles nuevos sin debilitar sus comprobaciones; su UAT repite AC-02, AC-05, AC-06, AC-12 y AC-13 adaptados, con psicólogo y con recepción o administración. La UAT de la fase 4 usa un usuario de recepción, uno de psicólogo y uno de administración, y repite AC-07, AC-08 y AC-10 con la matriz nueva; requiere `0015` en la base de pruebas. La de la fase 5 repite AC-02 y AC-05 con horizonte y plantilla.

## Reutilización

- `lib/roles.ts` (`can`; solo cambia la matriz, fase 4), y, sin modificarlos, `lib/auth.ts` (`getActor`, `requirePermission`) y `lib/db.ts` (`getDb`).
- `saveWeeks` (se extiende con `confirm`, sin otra vía de escritura), `availability_schedules` y `availability_changes` para la plantilla, con el patrón de `saveSchedule` que existió en la fase 1 anterior; `Dialog` instalado.
- `scheduleSchema`, `listProfessionals`, `getProfessional`, `getSchedule`, la condición `IS_PROFESSIONAL`, `AvailabilityError` y el patrón de sentencia única con historial de `availability.service.ts`.
- Editor de intervalos y selector de profesional de `AvailabilityView.tsx`.
- `Intl.DateTimeFormat` con America/Lima, como en `CatalogHistorySheet.tsx`; sin librería de fechas.

## Archivos sensibles

La fase 3 (actual) no tiene archivos sensibles ni cambios de gobierno. La fase 4 tocará la migración `0015`, `lib/roles.ts` y su prueba: se listarán aquí, uno por línea, cuando pase a ser la fase actual, para que aprobar la fase 3 no los habilite. Las fases 5 a 7 no tocan rutas sensibles.

## Plan de tareas

Rutas sin prefijo: `modules/availability/`. Cada fase se entrega y aprueba por separado.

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
Pantalla en 2 o 3 pasos y turnos de 40 minutos (10 archivos)

- [ ] T38 — Turnos de 40 y pasos de 20 · archivos: `utils/calendar.ts`, `utils/calendar.test.ts` · depende de: — · secuencial (base)
- [ ] T39 — Barra del calendario (24 horas, ayuda, origen), cabecera de día compacta, líneas de 20 y copia «Lunes a sábado» · archivos: `components/WeekCalendar.tsx`, `components/WeekCalendar.test.tsx`, `components/CopyDialog.tsx`, `components/CopyDialog.test.tsx` · depende de: T38 · paralelo (con T41)
- [ ] T41 — Diálogo de envío con confirmación · archivos: `components/SendDialog.tsx`, `components/SendDialog.test.tsx` · depende de: — · paralelo (con T39)
- [ ] T42 — Cabecera, estado, plazo, aviso, «Partir de» segmentado y retiro de «Aplicar a» (aquí se verifica el build completo) · archivos: `components/AvailabilityView.tsx`, `components/AvailabilityView.test.tsx` · depende de: T39, T41 · secuencial

### Fase 4
Recepción solo consulta y ratificación (16 archivos)

- [ ] T24 — Permisos y menú · archivos: `lib/roles.ts`, `lib/roles.test.ts`, `lib/navigation.ts`, `lib/navigation.test.ts` · depende de: — · secuencial (base)
- [ ] T25 — Migración de ratificaciones · archivos: `db/migrations/0015_availability_confirmations.sql` · depende de: — · paralelo (con T26)
- [ ] T26 — Schema, tipos, lectura por acceso y ratificación atómica · archivos: `schemas/availability.schema.ts`, `schemas/availability.schema.test.ts`, `types/availability.types.ts`, `services/availability.service.ts`, `services/availability.service.test.ts` · depende de: T24 · paralelo (con T25)
- [ ] T27 — Acción: acceso por registro y `confirm` · archivos: `actions/availability.actions.ts`, `actions/availability.actions.test.ts` · depende de: T24, T26 · secuencial
- [ ] T28 — Ruta y vista: solo lectura de recepción, estados y «Se mantiene» / «Hacer cambios» · archivos: `app/dashboard/availability/page.tsx`, `app/dashboard/availability/page.test.tsx`, `components/AvailabilityView.tsx`, `components/AvailabilityView.test.tsx` · depende de: T25, T27 · secuencial

### Fase 5
Plantilla y publicar varias semanas (13 archivos)

- [ ] T29 — Horizonte, semanas destino, schema y retiro del habitual deducido · archivos: `utils/weeks.ts`, `utils/weeks.test.ts`, `schemas/availability.schema.ts`, `schemas/availability.schema.test.ts` · depende de: — · secuencial (base)
- [ ] T30 — Plantilla con historial · archivos: `services/availability.service.ts`, `services/availability.service.test.ts`, `types/availability.types.ts` · depende de: T29 · paralelo (con T32)
- [ ] T31 — Acción de plantilla y horizonte · archivos: `actions/availability.actions.ts`, `actions/availability.actions.test.ts` · depende de: T30 · paralelo (con T32)
- [ ] T32 — Diálogo de envío con horizonte · archivos: `components/SendDialog.tsx`, `components/SendDialog.test.tsx` · depende de: T29 · paralelo (con T30, T31)
- [ ] T33 — Integrar plantilla y publicación · archivos: `components/AvailabilityView.tsx`, `components/AvailabilityView.test.tsx` · depende de: T31, T32 · secuencial

### Fase 6
Aviso y quién falta (posterior; 15 archivos)

- [ ] T6 — Instalar `alert` · archivos: `components/ui/alert.tsx` · depende de: — · secuencial (base)
- [ ] T7 — Estado de envíos por semana · archivos: `services/availability.service.ts`, `services/availability.service.test.ts`, `server.ts` · depende de: — · paralelo (con T8, T9)
- [ ] T8 — Aviso · archivos: `components/ReminderBanner.tsx`, `components/ReminderBanner.test.tsx` · depende de: T6 · paralelo
- [ ] T9 — Lista de quién falta · archivos: `components/SubmissionStatusList.tsx`, `components/SubmissionStatusList.test.tsx` · depende de: — · paralelo
- [ ] T10 — Integrar en ambas rutas y revalidar `/dashboard` · archivos: `index.ts`, `app/dashboard/page.tsx`, `app/dashboard/page.test.tsx`, `app/dashboard/availability/page.tsx`, `app/dashboard/availability/page.test.tsx`, `actions/availability.actions.ts`, `actions/availability.actions.test.ts` · depende de: T7, T8, T9 · secuencial

### Fase 7
Generar bloques (posterior; 6 archivos)

- [ ] T11 — Lógica de bloques · archivos: `utils/generateBlocks.ts`, `utils/generateBlocks.test.ts` · depende de: — · secuencial (base)
- [ ] T14 — Diálogo de bloques · archivos: `components/GenerateBlocksDialog.tsx`, `components/GenerateBlocksDialog.test.tsx` · depende de: T11 · secuencial
- [ ] T15 — Integrar el generador · archivos: `components/AvailabilityView.tsx`, `components/AvailabilityView.test.tsx` · depende de: T14 · secuencial

## Preguntas abiertas

Las preguntas 1 a 16 quedaron resueltas con su valor propuesto al aprobarse e implementarse las fases 1 y 2, salvo lo que esta revisión sustituye; 17 y 18 se retiran. Si se aprueba la spec sin cambios, vale el valor propuesto.

19. (Fase 5) ¿Sirve un tope de 26 semanas (unos seis meses) para publicar? Propuesto: sí.
20. (Fase 4) Si vence el viernes 18:00 sin ratificar, ¿puede el psicólogo ratificar después sin cambios (también lo cargado por administración)? Propuesto: sí (RN-22); si no, esa semana nunca sería reservable.
21. (Fase 4) ¿«Publicar» solo la semana siguiente deja pendiente confirmarla? Propuesto: sí (RN-20); la acción principal de esa semana es confirmar.
22. (Fase 4) ¿Se ratifica solo la semana en curso y la siguiente, no más adelante? Propuesto: sí.
23. (Fase 3) ¿A qué hora termina la mañana y empieza la tarde? Propuesto (supuesto): 13:00 y 15:00 (RN-25).
24. (Fase 5) Al publicar varias semanas, ¿se reemplazan también las confirmadas, con aviso? Propuesto: sí. Alternativa: saltarlas.
25. (Fase 4) ¿Recepción no debe ver borradores? Propuesto: no los ve (RN-18).
26. (Fase 5) ¿Administración puede editar la plantilla de un psicólogo? Propuesto: sí; no habilita reserva.
27. (Fase 4) La recepción marcada como psicólogo pierde la carga propia fuera de plazo. Propuesto: correcto.
28. (Fase 3) Sin «Aplicar a» ya no se pueden elegir semanas salteadas: solo la mostrada o las consecutivas desde ella. ¿Sirve? Propuesto: sí; una semana distinta se envía aparte.
29. (Fase 3) «Calendario sin desplazar» en 1366x768: a 48 px por hora, 07:00 a 21:00 no entra. ¿Basta con ver la mañana (07:00 a 13:00) sin desplazar? Propuesto: sí. Alternativa: comprimir la hora hasta que entre todo, con turnos de 40 minutos muy chicos para arrastrar.
30. (Fase 3) En el aviso de la semana siguiente con plazo vencido, ¿sirve «Falta enviar tu horario del <rango>. El plazo venció. Pide a recepción que lo cargue.»? Propuesto: sí.

## Definition of Done

AC de la fase con evidencia en el veredicto del reviewer; lo no ejecutado de la matriz figura como NO EJECUTADO con su motivo.
