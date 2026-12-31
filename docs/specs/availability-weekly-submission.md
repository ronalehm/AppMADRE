# Envío semanal de disponibilidad (INC-04A)

- Módulo: availability
- Estado: aprobado
- ID: SPEC-availability-weekly-submission
- Riesgo: medio en las fases 3, 3B, 3E, 3F y 3G (pantalla y reglas de edición; la 3B suma la lectura en servidor de semanas anteriores y de la fecha de envío; sin permisos ni esquema); alto en las citas en solo lectura y la 3C (datos de pacientes y permiso para verlos) y en la fase 4 (quién puede ver y editar, qué horario es reservable y una migración)
- Ruta: SDD-ADVANCED (disparadores: autorización y permisos; reglas de negocio; esquema de base de datos y migración `0015`)
- Fase actual: 3G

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
| RN-06, AC-01, AC-06: «Enviada» como último estado | 4 | «Enviada» (falta confirmar) o «Confirmada» (RN-19); el botón sigue siendo «Enviar horario» |
| RN-10, AC-04, AC-05: habitual deducido de las últimas semanas | 5 | Plantilla guardada (RN-23) |
| RN-03, AC-02: 4 semanas abiertas y hasta 4 por envío | 5 | Horizonte de 26 semanas (RN-24) |
| AC-43 (pendiente) | 3 a 5 | Se comprueba sobre los controles vigentes en cada fase |

AC-09, AC-11, AC-13, AC-27 y AC-41 a AC-43 siguen sin marcar. Quedan retirados y ningún número se reutiliza: AC-19 a AC-24 (retirados antes); AC-44 a AC-54 con T21 a T23, AC-76 a AC-79 con T34 a T37, AC-84 y AC-85 con T40 (el menú «⋯»), AC-14 a AC-16 con T6 y T8 (aviso de la fase 6, sustituido por RN-42), y T51 y T52 («Mi día» sin citas) (borradores anteriores, nunca aprobados ni implementados).

### Sustituciones de la fase 3B (UAT del PR #22 y pedidos posteriores)

Observaciones textuales: «debe tener el boton de Editar semana, como se que se guardo el cambio y como se que estoy editando y aun no aparece para la recepcionista?»; «no hay modal de confirmación y modal de edición y de los cambios en la agenda. los modales son importantes»; «no entiendo bien qué es Habitual, anterior y desde cero y sale con botones grandes... quiere un psicólogo en esta ventana como si fuera un calendario de Google programar por cada semana o replicar para 4 semanas, puede editar después una fecha... los demás botones son configuraciones y selecciones, no son parte de la experiencia directa del usuario para su camino feliz»; «puedo navegar en las semanas siguientes o las anteriores» y «sí, ver las semanas anteriores solo en lectura». Después, el dueño del producto validó el diseño de las dos pantallas del psicólogo («Mi horario» y «Mi día») para usarse en el celular; escritorio es la adaptación. 360x800 es la referencia principal.

Las reglas, AC y casillas de la fase 3 no se editan. Desde la fase 3B, donde difieran vale la columna derecha.

| Fases 1 a 3 | Vale desde la 3B |
|---|---|
| RN-06, AC-01, AC-90: una semana enviada abre editable con «Enviar horario» | Abre en solo lectura con «Editar semana»; al editar, «Enviar cambios» y «Cancelar» (RN-27, RN-28) |
| RN-26, AC-92: «Partir de» segmentado en la barra del calendario, de un clic | Opciones del menú «⋯» con otros nombres, y una línea dice con qué se cargó la semana (RN-34) |
| RN-26, AC-90: «No hay menú de acciones»; «Guardar borrador» visible junto a «Enviar horario» | Menú «⋯» con «Guardar borrador», «Ver las 24 horas» y «Ayuda» (RN-34) |
| AC-91, AC-93: «Ver 24 h» y «Ayuda del calendario» en la barra del calendario | En el menú «⋯»; la barra del calendario desaparece (RN-34) |
| AC-05: «Deshacer» tras elegir un punto de partida solo si había ediciones o contenido propio | «Deshacer» siempre que la opción del menú cambió lo que está en pantalla (RN-34) |
| RN-26, AC-90: la semana es un `Select` | Flechas «‹» y «›»; la fecha abre la lista, que incluye semanas anteriores (RN-35, RN-36) |
| RN-03, RN-04: se muestran desde la semana en curso | Además, 8 semanas anteriores en solo lectura (RN-36) |
| AC-92, AC-93 (semana editable) | En una semana enviada, las opciones de carga, «Agregar», «Copiar a…» y «Ayuda» aparecen solo editando (RN-27) |
| AC-33, AC-93 y fase 2: editor como panel no modal al pie, que aplica al escribir | Tocar un turno abre un diálogo con «Aplicar» y «Cancelar» (RN-30) |
| Fase 2 «Táctil y lápiz», AC-42: el turno creado queda seleccionado y, con uno seleccionado, tocar en vacío solo lo deselecciona | Tocar en vacío siempre crea, sin seleccionar ni abrir nada; un turno queda seleccionado al cerrar su editor (RN-30) |
| Fase 2: 48 px por hora en todo tamaño | 72 px por debajo de 1024 px; 48 px desde ahí (RN-40) |
| RN-26, AC-83, fase 3 `SendDialog`: el alcance se elige en el diálogo, y elegir envía y cierra | El alcance se elige en la pantalla principal (RN-33); el diálogo solo valida con «Confirmar» o «Cancelar» y muestra resultado o error (RN-31; AC-108, AC-109) |
| RN-26: la acción principal está arriba | Por debajo de 640 px está abajo, con el alcance (RN-33) |
| AC-82 y tabla de pasos de la fase 3 | Tabla de pasos de la 3B (AC-110) |
| AC-86: «Partir de» visible a 1366x650 | Acción principal, alcance, cabecera de días y grilla de 07:00 a 13:00 |
| AC-38: ediciones seguidas del editor se deshacen juntas | Cada «Aplicar» es un solo cambio que se deshace |
| AC-41, AC-87 (360 px) | Se comprueban además a 360x800 sobre los controles de la 3B |

La fase 4 debe conciliar «Se mantiene», «Hacer cambios» y «Partir de» con «Editar semana», el menú «⋯», la barra inferior y el «Confirmar» del diálogo de envío (que envía, no ratifica) antes de aprobarse.

### Sustituciones de las fases 3C a 3F

Pedidos textuales: «sí» (a: aviso al salir, salto a una fecha específica y consulta de hasta un año atrás en solo lectura); «son 2 pantallas, como dije: Inicio, que le llamaremos 'Mi día', y la pantalla de 'Mi Horario'»; «desde Mi día puede hacer seguimiento a las citas programadas y a su horario disponible de forma rápida, que le permita accionar rápidamente». Decisión posterior del usuario: «Mi día» no sale sin citas.

| Hasta la 3B | Desde | Vale |
|---|---|---|
| RN-36, AC-112, AC-113: 8 semanas anteriores | 3E | 52 semanas anteriores, en solo lectura (RN-37) |
| RN-35, AC-111: la lista muestra todas las semanas | 3E | La lista muestra las 8 anteriores, la en curso y las futuras (más la que está en pantalla); se agrega «Ir a la fecha» (RN-37) |
| Psicólogo: «Inicio» (sin contenido para él) y «Mi horario» | 3C | «Mi día» (`/dashboard`) y «Mi horario» (sin cambios de ruta ni título) (RN-38) |
| `dashboard` AC-22 para `psychologist` (sin acceso) | 3C | El psicólogo ve «Mi día». `user` no cambia |

### Sustituciones de la fase 3G (estado visible por semana)

Pedido: el psicólogo, en el celular, se pierde porque el estado de cada semana es una etiqueta gris pequeña y las demás semanas están escondidas en un desplegable; lo enviado y lo pendiente tiene que ser muy visual. Borrador validado por el usuario: «sí, me sirve, arma la spec».

Las reglas, AC y casillas de las fases anteriores no se editan. Desde la fase 3G, donde difieran vale la columna derecha.

| Fases 1 a 3B | Vale desde la 3G |
|---|---|
| RN-35, AC-111: la fecha abre una lista (`Select`) con las semanas | Tira de fichas de semana, siempre a la vista, entre «‹» y «›» (RN-44) |
| RN-26, AC-90, RN-36: `Badge` de estado y «Plazo vencido» | Estado con ícono y palabra en cada ficha (RN-45) y franja de estado (RN-46) |
| Línea de plazo; líneas «Enviada el…» (RN-27), «Semana pasada. Solo lectura.» y «No hay horario registrado para esta semana.» (RN-34, RN-36) | Sus textos pasan a la franja (RN-46). La línea de origen queda solo para semanas no enviadas y no pasadas |
| AC-94: aviso «Falta enviar…» aparte, con «Ver semana» | Segunda fila de la misma franja (RN-46), con las mismas condiciones y textos |
| Turnos iguales en cualquier estado | Sólidos con ✓ si están enviados; borde punteado si no (RN-47) |
| «⋯» en la fila de la navegación de semana (fase 3B) | Fuera de la fila de la tira, junto al título (mismas opciones, RN-34) |
| RN-37, AC-118 (fase 3E, sin implementar): «la lista» muestra 8 anteriores más la que está en pantalla | La tira muestra esas mismas semanas; «‹» llega hasta 52 |

### Ajuste de la 3G: celular como app

El reviewer bloqueó la 3G porque a 360px la tira con flechas no deja ver dos fichas completas (AC-145). Decisión del usuario, textual: «si hay una forma intuitiva si, ademas en celular debe ocupar todo el espacio sin scroll es como una app de android». El ajuste se hace sobre el código ya escrito (T63 y T64). Donde difiera, vale la columna derecha; todo lo de la derecha que dice «celular» es por debajo de 640 px.

| Hasta ahora | Vale |
|---|---|
| RN-35, RN-44, AC-111, AC-137: «‹» y «›» en todo tamaño | En celular no hay flechas: se cambia de semana tocando una ficha o deslizando la pantalla (RN-50). Desde 640 px siguen las flechas (RN-48) |
| Fase 3B y 3G: no se cambia de semana deslizando | En celular, deslizar de lado sobre la franja o el calendario cambia a la semana anterior o siguiente (RN-50) |
| Fase 2, «Grilla»: la altura desplaza la página, sin contenedor con desplazamiento propio | En celular la página no se desplaza y el calendario se desplaza por dentro (RN-49). Desde 640 px no cambia |
| RN-30: deslizar fuera de un turno seleccionado desplaza la página | En celular desplaza el calendario por dentro |
| RN-33, fase 3B: barra al pie que suma el relleno del panel (`sticky`, de borde a borde) | En celular, al pie de la pantalla de alto fijo (RN-49); mismos controles |

Decisión posterior del usuario, textual, que reemplaza «deslizar solo desplaza la tira» (pregunta 65): «con el celular se puede deslizar de pantalla de izquierda a derecha y viceversay debe poder hacerse, mejorar esta parte en el mobile». La agrega T65 (RN-50).

## Alcance y reglas

- Incluye en el ajuste de la 3G, además: en celular, deslizar de lado sobre la franja y el calendario cambia de semana, con respuesta visual durante el gesto (RN-50).
- Incluye en la fase 3G: tira de semanas, estado con ícono y palabra, franja de estado unificada, marca visual de turnos enviados o sin enviar, y la actualización de `docs/roadmap-psicologo.md`.
- Incluye en el ajuste de la 3G: tira sin flechas en celular, «Mi horario» en celular a alto completo sin desplazar la página, orden de foco de «⋯» y «Profesional», y en el roadmap las excepciones de la regla de 10 minutos y el estado de la UAT de la 3B.
- No incluye el ajuste: cambiar `app/`, `components/` o `app/globals.css`; cambiar la semana con el desplazamiento de la tira; deslizar para cambiar de semana desde 640 px o con ratón; mostrar la semana vecina junto a la actual mientras se arrastra (carrusel); cambiar de día deslizando; desplazar solo el calendario a la hora del primer turno; la pantalla de alto fijo desde 640 px (también un teléfono apaisado de 640 px o más); cambiar el orden de foco de la barra de acciones al pie, que viene de la 3B.
- No incluye la fase 3G: cambios en reglas de negocio, datos, permisos, acciones, servicios, schemas, tipos, `lib/`, `db/`, `app/`, `components/`, `package.json` ni `app/globals.css`; punto en el menú (3F); «Mi día», citas, «Ir a la fecha» y aviso al salir (3E); más de 8 semanas anteriores; vista mensual; contadores o resumen de pendientes; marcar turno por turno qué cambió; componentes o dependencias nuevas.
- Incluye en la fase 3B: camino feliz (abrir, ajustar, elegir alcance, «Enviar horario», confirmar), menú «⋯», línea de origen, flechas y lista de semanas, barra inferior en móvil, 8 semanas anteriores en solo lectura, lectura y edición de una semana enviada con su fecha de envío, turnos creados con un toque, hora más alta en móvil, guía en la semana vacía, editor de turno en diálogo, y resumen, confirmación y error en el diálogo de envío.
- Fase de citas en solo lectura, previa a la 3C (solo alcance, no aprobable): las citas propias del psicólogo dentro del calendario de «Mi horario».
- Incluye en la fase 3C: «Mi día», pantalla del psicólogo en `/dashboard` con la franja de envío, sus citas de hoy y de la semana y «Editar horario»; y «Volver a Mi día» tras enviar.
- Incluye en la fase 3D: que tocar un día en «Mi día» abra ese día en «Mi horario» y, en una semana enviada y editable, el modo edición.
- Incluye en la fase 3E: aviso al salir con cambios sin enviar o sin guardar; «Ir a la fecha» y consulta de hasta un año atrás en solo lectura.
- Incluye en la fase 3F: el punto «Falta enviar» junto a «Mi horario» en el menú.
- No incluyen las fases 3C a 3F: marcar asistencia, etiqueta «Cambió», campana ni correo; diagnóstico, motivo de consulta o cobros en ninguna pantalla del psicólogo; mover, cancelar o buscar citas; cambios en el Inicio de recepción, admin o superadmin (tengan o no la marca de psicólogo); editar o enviar el horario desde «Mi día»; escribir en semanas anteriores; más de 52 semanas anteriores; vista mensual; dependencias nuevas; interceptar el botón «Atrás» del navegador.
- No incluye la fase 3B: permisos, ratificación, citas, cambios en `lib/`, `db/`, `app/`, `components/`, acciones o schemas; escribir en semanas anteriores (nadie, tampoco admin); más semanas futuras que las actuales; más de 8 semanas anteriores; vista mensual o selector de fecha libre; cambiar de semana deslizando; ocultar borradores a recepción (llega en la fase 4); confirmar en diálogo «Guardar borrador»; guardado automático; seleccionar con toque prolongado; interceptar el botón «Atrás» del navegador; dependencias o componentes nuevos de shadcn.
- Incluye: programación por semana calendario (lunes a domingo); borrador y envío; plazo del viernes 18:00 (America/Lima); trazabilidad; vista de calendario semanal (fases 1 y 2); pantalla en 2 o 3 pasos y turnos de 40 minutos, con hasta las 4 semanas actuales (fase 3); recepción solo consulta y ratificación semanal por el psicólogo (fase 4); plantilla habitual guardada y envío de hasta 26 semanas (fase 5).
- Fases posteriores, fuera de esta entrega: seguimiento de recepción y correo del viernes (fase 6); generar bloques (fase 7, candidata a retirarse); solicitudes; asistencia.
- Cambio de fases (decisión del usuario: «sí, adelantá la pantalla a la fase 3»): la pantalla pasa a la fase 3, permisos y ratificación a la 4, y plantilla y horizonte a la 5; aviso (6) y generar bloques (7) no cambian. La fase 3 no depende de la ratificación, la plantilla guardada ni el horizonte de 26 semanas: usa el habitual deducido de RN-10.
- No incluye de la vista de calendario: vista mensual o por fechas sueltas, arrastrar bloques entre semanas, selección múltiple, copiar arrastrando con teclas modificadoras, desplazamiento automático al arrastrar hasta el borde de la pantalla, cambiar de día deslizando, zoom, rango de horas configurable o guardado por usuario, bloques que cruzan la medianoche, y cambios en esquema, servidor, permisos o historial (el modelo sigue siendo intervalos por día).
- No incluye la fase 3: cambios en permisos, `lib/roles.ts`, `lib/navigation.ts`, acciones, servicios, schemas, tipos, contratos con el servidor, esquema ni migraciones; estados nuevos, ratificación, plantilla guardada ni más de 4 semanas por envío.
- No incluye: correo, SMS, push ni ningún aviso fuera de la app; tareas programadas; citas, reservas, agenda, libre/ocupado o cronograma (INC-04B; saldrán de `package_sessions` de patients-history), salvo la fase de citas en solo lectura; «No puedo atender»; servicios por psicólogo; disponibilidad libre; DEC-32; historial en pantalla; feriados o excepciones por fecha como entidad propia; guardado automático; varias plantillas por profesional; copiar entre profesionales; exportar; cambios en admisión, `modules/patients`, `modules/users` o `AppSidebar` (salvo la fase 3F); dependencias nuevas. `lib/roles.ts` solo cambia lo que indica la fase 4 (y, si hace falta, el requisito de citas); `lib/navigation.ts`, lo que indican las fases 3C y 4.
- Reglas futuras que se dejan asentadas y no se implementan aquí: un paciente por psicólogo y horario, salvo sesión grupal, de pareja o familia; las citas son fijas. Reservar solo será posible sobre semanas confirmadas (RN-21), regla que choca con DEC-26 y está por resolver (pregunta 45).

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
- RN-18 (fase 4): `availability:read-any` (recepción, admin, superadmin) solo permite consultar. `availability:submit-any` queda en admin y superadmin: editan, envían y cargan fuera de plazo por cualquiera. `availability:submit-own` no cambia. Quien solo consulta recibe del servidor lo enviado o confirmado: nada de borradores ni sugerencias. Recepción marcada como psicólogo edita lo propio como cualquier psicólogo (semanas abiertas) y consulta lo ajeno.
- RN-19 (fase 4): estados de una semana: «Sin horario» (sin registro), «Borrador», «Enviada» (falta confirmar) y «Confirmada». «Confirmada» significa que existe una ratificación del contenido vigente (misma revisión).
- RN-20 (fase 4): enviar y ratificar son actos distintos. Ratificar es un evento propio, solo del propio profesional (nadie ratifica por otro, tampoco admin o superadmin), con quién, cuándo, semana, revisión e intervalos. Se registra aunque no cambie nada. Enviar nunca ratifica. Repetir la ratificación de la misma revisión no agrega eventos. La aplicación no actualiza ni borra ratificaciones.
- RN-21 (fase 4): solo una semana confirmada es reservable. La plantilla, lo sugerido, un borrador y lo enviado o cargado por administración sin ratificar no habilitan reserva. Si el contenido cambia después de ratificar, la semana vuelve a «Enviada»; enviar lo mismo la deja confirmada. Esta entrega no crea reservas: la regla queda como contrato para INC-04B y se muestra en el estado. Su alcance está por confirmar (pregunta 45).
- RN-22 (fase 4): se ratifican la semana en curso y la siguiente. La siguiente debe ratificarse antes del viernes 18:00. Mientras el plazo está abierto el profesional puede «Se mantiene» (ratifica lo mostrado; si no estaba enviado, envía y ratifica a la vez) o «Hacer cambios» (edita y confirma). Vencido el plazo solo puede ratificar sin cambios lo ya enviado, por él o por administración; queda con su fecha y hora, de la que se deduce que fue fuera de plazo.
- RN-23 (fase 5): la plantilla habitual es un horario de lunes a domingo, uno por profesional, que se guarda de forma explícita; no se deduce. Se reutiliza `availability_schedules` y cada cambio queda en `availability_changes` (quién, cuándo, anterior y nuevo). La editan el propio profesional y `submit-any`. Usarla solo rellena la pantalla. Guardarla no envía ni ratifica nada.
- RN-24 (fase 5): se envía a «Solo esta semana», 4, 12 o 24 semanas consecutivas desde la que está en pantalla, o hasta una fecha (incluye la semana de esa fecha). Tope: 26 semanas desde la primera abierta. Solo entran semanas que el actor puede escribir; la operación es atómica (RN-07, RN-08).
- RN-25 (fase 3): turnos de 40 minutos. El clic en la grilla crea 40; el arrastre y las flechas ajustan a pasos de 20 minutos, con mínimo de 20; el editor sigue aceptando minutos exactos. «Agregar» crea 40 minutos: en un día vacío, 10:00-10:40; si no, desde el fin más tardío; si así terminaría después de las 13:00 y no hay nada desde las 15:00, crea 15:00-15:40 (ver pregunta 23). El sábado es un día como los demás.
- RN-26 (fase 3): hay una sola acción destacada, arriba, con «Guardar borrador» discreto y visible al lado. Reutilizar («Partir de») está visible, es de un clic y va en la barra del calendario. Copiar queda en cada día; «Ver las 24 horas» y la ayuda, en la barra del calendario. No hay menú de acciones. Enviar siempre pide confirmación en un diálogo, donde se elige el alcance. Ningún estado se expresa solo con color.

Reglas de la fase 3B:

- RN-27: una semana «Enviada» abre en solo lectura y muestra «Enviada el <día> de <mes> a las <HH:mm>.» (America/Lima, 24 horas, del `submitted_at` del servidor). Si el actor puede escribirla, ofrece «Editar semana». Si está bloqueada, solo muestra la fecha. Las semanas «Sin enviar» y «Borrador» siguen abriendo editables.
- RN-28: mientras se edita una semana enviada, la barra de acción persistente dice que se sigue viendo lo enviado (con el texto propio o el de otro profesional), con el alcance, «Enviar cambios» (principal) y «Cancelar». Editar no escribe nada hasta enviar. «Cancelar» restaura lo enviado y vuelve a solo lectura; si hay cambios, antes pide confirmación.
- RN-29 (fase 3E): con cambios sin enviar o sin guardar (lo que está en pantalla difiere de lo cargado al abrir la semana), se avisa antes de recargar o cerrar la pestaña, seguir un enlace de la app, cambiar de profesional o cambiar de semana. Sin cambios no se avisa.
- RN-30: tocar (o hacer clic) en un espacio vacío solo crea el turno de 40 minutos, sin abrir ni seleccionar nada; toques sucesivos en vacío crean turnos sucesivos, también si había un turno seleccionado, que deja de estarlo. Cada creación se puede deshacer (RN-17). Tocar un turno abre su editor en un diálogo (hoja inferior por debajo de 640 px). Nada cambia hasta «Aplicar»; «Cancelar», `Escape` o cerrar descartan lo escrito. «Aplicar» cambia solo la pantalla: no envía ni guarda. En táctil, un turno queda seleccionado al cerrar su editor y solo entonces se arrastra. Arrastrar es un atajo: todo se puede hacer con toques.
- RN-31: el diálogo de envío solo valida: no tiene opciones que elegir. Muestra las semanas que se van a enviar, los reemplazos y el aviso de semana vacía. Si la semana en pantalla nunca se envió, muestra su resumen de lunes a domingo, con «Sin horario» en los días vacíos y sin hablar de cambios. Si ya se envió, muestra solo los cambios por día frente a lo enviado: «Agregado», «Quitado» o «Modificado». «Modificado» es un intervalo quitado y uno agregado del mismo día que se solapan en el tiempo (se emparejan una sola vez, por hora de inicio); los demás cuentan como quitado o agregado. Solo ofrece «Confirmar» y «Cancelar». Tras enviar, el mismo diálogo confirma «Recepción ya ve este horario». Si falla, incluida la falta de conexión, muestra el error, conserva lo armado y permite reintentar ahí mismo. No hay guardado automático: si el teléfono cierra la página, solo queda el borrador guardado.
- RN-32: reenviar el mismo contenido conserva la fecha de envío y no crea historial (RN-09).
- RN-33: el alcance del envío se elige en la pantalla principal, con un control compacto junto a la acción de envío: «Solo esta semana» (preseleccionado) o «Repetir <n> semanas» (normalmente «Repetir 4 semanas»): la mostrada y las siguientes editables consecutivas, hasta 4 en total. Sin 2 o más editables consecutivas no hay control y se envía solo la mostrada. Vuelve a «Solo esta semana» al cambiar de semana o de profesional y al cerrar el resultado de un envío, no antes; cancelar el diálogo, también tras un error, lo conserva. Elegirlo no escribe nada, no cuenta como cambio sin enviar y no afecta a «Guardar borrador». Por debajo de 640 px el alcance y la acción principal van en una barra fija al pie, que no tapa el calendario; desde 640 px van en la cabecera (al editar una enviada, en la barra al pie).
- RN-34: el menú «⋯» (nombre accesible «Más opciones») reúne lo que no es el camino feliz: «Usar mi horario habitual» (para otro profesional, «Usar el horario habitual»), «Copiar la semana anterior», «Vaciar la semana», «Guardar borrador» (solo en semana no enviada), «Ver las 24 horas» (marcable) y «Ayuda». Las opciones sin origen quedan deshabilitadas; en solo lectura el menú ofrece solo «Ver las 24 horas». Las tres primeras reemplazan lo que está en pantalla sin guardar (RN-10) y, si algo cambió, ofrecen «Deshacer» a la vista. Una sola línea, fuera del menú, dice con qué se cargó la semana: «Cargada con tu horario habitual (semana del <rango>).», «Cargada con tu horario habitual registrado.», «Copiada de la semana del <rango>.», «Cargada con tu borrador.» o «La semana empieza vacía.» (para otro profesional, sin «tu»). En una enviada la línea es «Enviada el…» (RN-27) y en una anterior, «Semana pasada. Solo lectura.».
- RN-35: se cambia de semana con «‹» y «›» («Ver la semana anterior» y «Ver la semana siguiente»), deshabilitadas en los extremos; tocar la fecha abre la lista con todas las semanas mostradas y su estado. Con cambios sin guardar se pide la confirmación actual.
- RN-36: se muestran además las 8 semanas anteriores a la semana en curso, para los mismos actores que hoy ven ese horario (psicólogo lo propio; recepción y administración como hoy), sin permisos nuevos. Son de solo lectura para todos, admin incluido; la acción de guardar ya las rechaza y no cambia. Muestran lo guardado, con «Enviada» o «Borrador»; sin registro, «Sin registro» y «No hay horario registrado para esta semana.», sin sugerencias (ni habitual ni horario de `0011`). La semana en curso no cambia: la edita quien hoy puede.
- RN-40: por debajo de 1024 px una hora mide 72 px y un turno de 40 minutos, 48 px; desde 1024 px una hora mide 48 px. La hora que corresponde a un toque o arrastre es la misma que se ve en ambos tamaños.
- RN-41: una semana editable sin registro y sin turnos en pantalla muestra la guía «Toca un espacio para agregar tu primer turno» o, con ratón o teclado, «Haz clic en un espacio o pulsa «Agregar» para agregar tu primer turno» (para otro profesional, «el primer turno»). Desaparece con el primer turno.

Reglas de las fases 3C a 3F:

- RN-37 (fase 3E): se consultan las 52 semanas anteriores a la semana en curso, en solo lectura, con las reglas y actores de RN-36. «Ir a la fecha» (selector de fecha nativo) abre la semana que contiene la fecha, entre el lunes de 52 semanas atrás y el domingo de la última semana mostrada; fuera de ese rango no cambia nada. Cambiar así de semana se comporta como RN-35 (misma confirmación y mismo reinicio del alcance). Las flechas recorren las mismas semanas.
- RN-38 (fase 3C): para quien tiene `availability:submit-own` y no `agenda:read-all` (rol `psychologist`), `/dashboard` es «Mi día», de solo lectura y con sus citas como prioridad: solo las suyas, filtradas en el servidor. De cada cita muestra hora, paciente, servicio y «Sesión 5 de 8» o «Primera sesión»; nunca diagnóstico, motivo de consulta, notas ni cobros, que tampoco salen del servidor. No se publica sin citas. El menú muestra «Mi día» y «Mi horario». Recepción, admin y superadmin no cambian.
- RN-42 (fase 3C): la franja de envío es la única alerta de «Mi día». Se refiere a la semana siguiente, se calcula al cargar con la hora del servidor en America/Lima, no es modal y no se puede descartar. No aparece de lunes a jueves ni si esa semana está enviada o cargada. Desde el viernes 00:00 invita a enviar; desde las 12:00 indica cuántas horas quedan; desde las 18:00 dice que el plazo venció y a quién pedir la carga. Su enlace abre la semana en «Mi horario» y no envía nada.
- RN-43 (fase 3F): en los mismos momentos en que correspondería la franja (viernes a domingo, semana siguiente sin enviar), el menú del psicólogo muestra junto a «Mi horario» un punto con el texto «Falta enviar».
- RN-39 (fase 3D): el enlace de «Mi día» lleva también el día y, si la semana está enviada y el actor puede escribirla, pide el modo edición: `?week=<lunes>&day=<1..7>&edit=1`. El servidor sigue decidiendo quién escribe; `day` inválido y `edit` sobre una semana no enviada o bloqueada se ignoran.

Reglas de la fase 3G:

- RN-44: las semanas mostradas (8 anteriores, la en curso y las siguientes de RN-03) se ven como una tira horizontal de fichas en orden cronológico, entre «‹» y «›» (RN-35). Cada ficha muestra el rango («5 al 11 ene») y su estado; la de la semana en curso dice además «Esta semana». La semana elegida se distingue con borde y subrayado, no solo color, y queda a la vista al abrir y al cambiar de semana. La tira se desplaza por sí sola; la página no. Elegir una ficha se comporta como elegir en la lista actual (misma confirmación por cambios sin guardar).
- RN-45: el estado de una ficha sale de lo guardado, en este orden:

  | Condición | Palabra | Ícono | Token del ícono |
  |---|---|---|---|
  | Enviada (pasada o no) | «Enviada» | ✓ (`Check`) | `success` |
  | Anterior con borrador | «Borrador» | lápiz (`PencilLine`) | `muted-foreground` |
  | Anterior sin registro | «Sin registro» | raya (`Minus`) | `muted-foreground` |
  | No pasada, no enviada, plazo vencido | «Plazo vencido» | alerta (`CircleAlert`) | `destructive` |
  | Plazo abierto, con borrador, o la primera semana abierta | «Falta enviar» | ● (`Circle` relleno) | `warning` |
  | Plazo abierto, sin registro, posterior a la primera abierta | «Sin armar» | ○ (`Circle`) | `muted-foreground` |

  Los cambios en pantalla sin enviar no cambian la ficha.
- RN-46: bajo la tira hay una sola franja de estado de la semana en pantalla, con ícono, texto y fondo según la tabla de la fase 3G. Reemplaza la etiqueta, «Plazo vencido», la línea de plazo, la línea «Enviada el…», las de semana pasada y el aviso de la semana siguiente. Ese aviso (AC-94) es una segunda fila de la franja, con «Ver semana». El texto va siempre en `text-foreground`; el color lo llevan el fondo y el ícono.
- RN-47: un turno se ve sólido y con ✓ cuando lo que está en pantalla está enviado (semana enviada y sin cambios). En cualquier otro caso se ve con borde punteado y sin ✓. El lector de pantalla oye «Enviado» o «Sin enviar» en cada turno.

Reglas del ajuste de la 3G:

- RN-48: en celular la tira no tiene flechas y ocupa todo el ancho. Muestra la ficha elegida y la siguiente completas, y asoma al menos 16 px de la anterior y de la que sigue, cuando existen: ese borde cortado es la pista de que hay más y de que se desliza. En la última semana se ven completas la anterior y la elegida. Deslizar la tira solo la desplaza, con ajuste por ficha; la semana cambia únicamente al tocar (o activar) una ficha. Desde 640 px la tira queda como en RN-44, con «‹» y «›» y la elegida centrada.
- RN-49: en celular «Mi horario» (y «Disponibilidad») ocupa exactamente el alto visible bajo la barra superior del panel, y la página no se desplaza. De arriba abajo: título con «⋯» (y «Profesional»), tira, franja, línea de origen y mensajes, calendario y barra de acciones pegada al pie. El calendario toma el alto restante y es lo único que se desplaza en vertical, con su selector de día fijo arriba; llegar a un extremo no desplaza ni recarga la página. El calendario no baja de 200 px: si no cabe todo (pantalla muy baja o varias filas a la vez), se desplaza el bloque de la pantalla por dentro, nunca la página, y la barra de acciones sigue al pie. No hay desplazamiento horizontal.
- RN-50: en celular (menos de 640 px), deslizar de lado con el dedo o lápiz sobre la franja, la línea de origen y mensajes o el calendario cambia de semana: hacia la izquierda, la siguiente; hacia la derecha, la anterior. La semana en pantalla acompaña al dedo, el hueco que deja nombra la semana de destino y la tira sigue a la elegida. Vale igual que tocar su ficha: con cambios sin guardar pide la misma confirmación. En la primera y la última semana hay resistencia y un aviso, sin cambio. No cambia de semana: un gesto sobre la tira, la cabecera, la barra de acciones o un turno seleccionado; uno que empieza a menos de 24 px de un borde lateral de la pantalla (gesto «atrás» de Android); uno más vertical que horizontal; uno con dos dedos; ni mientras se guarda o envía, o con un diálogo o menú abierto. Un deslizamiento, complete o no el cambio, nunca crea, abre, mueve ni quita un turno. Con movimiento reducido (del sistema o de las preferencias de la app) nada se desplaza ni se anima: solo se muestra el nombre del destino y la semana cambia al soltar. Las fichas siguen siendo la alternativa sin gesto.

## Actores y matriz de acceso

«Marcado» es recepción, admin o superadmin con la marca de psicólogo.

Matriz vigente desde la fase 4. Hasta entonces rige la implementada: el psicólogo edita lo propio en semanas abiertas, y recepción, admin y superadmin editan y cargan fuera de plazo por cualquiera (RN-05).

| Actor | Ver | Editar y enviar propio | Editar ajeno | Cambiar fuera de plazo | Ratificar | Seguimiento (fase 6) |
|---|---|---|---|---|---|---|
| Psicólogo | Lo propio | Sí, semanas abiertas | No | No | Lo propio (RN-22) | No |
| Recepción | Cualquiera, solo enviado o confirmado | Solo si está marcada, semanas abiertas | No | No | Solo lo propio si está marcada | Sí |
| Admin, superadmin | Cualquiera | Solo si está marcado | Sí | Sí | Solo lo propio si está marcado | Sí |
| `user`, sin sesión o cuenta no activa | No | No | No | No | No | No |

Permisos: se agrega `availability:read-any` y `availability:submit-any` se restringe a admin y superadmin. Sesión, permiso, registro propio, ventana de semanas y plazo se comprueban en el servidor en cada llamada.

## Diseño y dependencias

Modo Operate: sistema visual existente (tokens de `app/globals.css`), textos en español, usable con teclado y a 360 px.

Excepción registrada: `docs/handoff/05_Modulos_pantallas_y_diseno.md` fija Desktop First, pero las pantallas del psicólogo son mobile first por decisión del usuario; escritorio es la adaptación. El resto de la aplicación no cambia.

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

Referencia visual: el prototipo de `docs/handoff/front/` (`LEEME.md` y la interfaz de `horario.patch`). El parche no se aplica; si difiere de esta sección, vale esta sección. Esa carpeta no está en git: es una referencia local.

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

### Fase 3B: camino feliz, ver, editar y confirmar (mobile first)

Se diseña a 360x800 y se amplía a escritorio con CSS. Botones de al menos 44 px; sin desplazamiento horizontal.

**Camino feliz:** la semana abre ya cargada (RN-10) → ajustar en el calendario → «Solo esta semana» (preseleccionado) o «Repetir 4 semanas» → «Enviar horario» → «Confirmar». No hay que elegir de dónde partir.

**Pantalla a 360x800**, de arriba abajo:

1. Título y, para quien administra, «Profesional».
2. «‹», fecha de la semana (`Select`, abre la lista), «›» y «⋯».
3. `Badge` de estado y línea de plazo (en una anterior no hay plazo).
4. Una línea de origen (RN-34).
5. Aviso de la semana siguiente (fase 3, sin cambios de texto) y mensajes de resultado.
6. Calendario: selector de día y columna del día (sin barra de controles). El selector, de lunes a domingo, y debajo una sola fila con la fecha, «Agregar» y «Copiar a…» quedan fijos arriba al desplazar, dentro de la cabecera fija que ya tiene la grilla.
7. Barra de acción fija al pie (`sticky bottom-0`, dentro del flujo, de modo que al final del desplazamiento nada queda debajo): alcance (RN-33) y, debajo, «Deshacer» (solo cuando aplica) y «Enviar horario» en el ancho restante. Así «Deshacer» está a la vista tras cada toque, sin volver arriba.

La barra y las hojas inferiores suman `env(safe-area-inset-bottom)` a su relleno. Ese valor puede ser 0 mientras el proyecto no declare `viewport-fit=cover` en `app/layout.tsx`, que esta fase no toca: se comprueba en un teléfono real (AC-129) y, si algo queda tapado, se vuelve a esta spec.

Desde 640 px el alcance, «Deshacer» y «Enviar horario» van en la cabecera, junto a «⋯». La semana que abre no cambia: nunca una anterior, salvo que la URL la pida.

**Menú «⋯»** (`DropdownMenu`, instalado; RN-34). La ayuda abre el mismo diálogo de gestos, cuyo texto se actualiza al editor en diálogo. `WeekCalendar` deja de tener barra propia: recibe `fullDay` y ya no recibe `actions`.

**Altura de la hora** (RN-40). Una variable CSS en la raíz del calendario (72 px; 48 px con `lg:`) de la que salen, con `calc()`, la altura de la columna, los bloques, las líneas y las etiquetas. `useBlockDrag` no usa una constante: convierte con la columna medida, `from + (clientY - top) * (to - from) / height`, y calcula los umbrales en píxeles del puntero. Nada decide el tamaño por JavaScript.

**Toques** (RN-30):

| Gesto táctil o de lápiz | Resultado |
|---|---|
| Toque en vacío | Crea el turno y quita la selección si la había. No abre el editor |
| Toque en un turno | Abre su editor. Al cerrarlo, el turno queda seleccionado, con sus tiradores |
| Arrastrar el turno seleccionado o un tirador | Lo mueve o cambia su duración; al soltar no se abre el editor |
| Deslizar en cualquier otro lugar | Desplaza la página |

- El área de 44 px de un tirador invade el espacio vecino. Un toque sin arrastre se resuelve por lo que se ve bajo el dedo y no por el tirador: fuera del recuadro del turno seleccionado crea un turno o abre el vecino.
- Con el dedo, un movimiento menor de 10 px sigue siendo un toque (con ratón, 4 px). La grilla usa `touch-action: manipulation`, para que dos toques seguidos no hagan zoom; el turno seleccionado conserva `none`.
- Con ratón no cambia crear, mover ni redimensionar arrastrando; un clic en un turno abre el editor. «Agregar» crea sin abrirlo.

**Semana vacía** (RN-41). La guía va en la cabecera fija de la grilla, a la vista sin desplazar. El texto táctil se elige con `pointer-coarse:`; solo uno de los dos existe para el lector de pantalla.

**Semana anterior (RN-36).** `Badge` «Enviada», «Borrador» o «Sin registro»; línea «Semana pasada. Solo lectura.»; sin acción principal, alcance, «Plazo vencido» ni texto de recepción. El aviso de la semana siguiente se calcula desde la semana en curso, no desde la primera de la lista.

**Semana enviada, solo lectura.** «Enviada el 2 de enero a las 16:05.». «Editar semana» es la única acción con relleno principal y ocupa el lugar de «Enviar horario» (barra al pie o cabecera). El calendario usa su solo lectura actual (`readOnly`): sin «Agregar», «Copiar a…» ni gestos.

**Editando una semana enviada.** Barra fija al pie, en todo tamaño:

- Propio: «Estás editando. Recepción sigue viendo lo que enviaste hasta que pulses «Enviar cambios».»
- De otro profesional: «Estás editando. Se sigue viendo lo enviado hasta que pulses «Enviar cambios».»
- «Deshacer» (cuando aplica) junto a ese texto; debajo, alcance (RN-33), «Cancelar» y «Enviar cambios». No hay «Guardar borrador». El `Badge` dice «Enviada» o «Cambios sin enviar».

Al entrar, el foco va al texto de la barra; al cancelar, a «Editar semana». «Cancelar» con cambios abre `AlertDialog` «¿Descartar los cambios?» («Seguir editando» y «Descartar»). La barra no tapa el bloque enfocado.

**Semana sin enviar o borrador:** editable como en la fase 3, con la barra o cabecera de envío. Estos textos no dicen nada sobre lo que ve recepción (hoy ve los borradores hasta la fase 4).

**Alcance del envío** (RN-33). `ToggleGroup` de selección única, compacto, con nombre accesible «Enviar a» y dos opciones: «Solo esta semana» y «Repetir <n> semanas» (nombre accesible con el rango: «Repetir 4 semanas, del <inicio> al <fin>»). No se puede dejar sin selección y no usa el relleno principal. No aparece en solo lectura.

| Caso (desde la 3B) | Paso 1 | Paso 2 | Paso 3 | Paso 4 |
|---|---|---|---|---|
| Enviar esta semana con lo ya cargado (habitual) | «Enviar horario» | «Confirmar» | no hay | no hay |
| Enviar lo ya cargado a 4 semanas | «Repetir 4 semanas» | «Enviar horario» | «Confirmar» | no hay |
| Copiar la semana anterior y enviar esta semana | «⋯» | «Copiar la semana anterior» | «Enviar horario» | «Confirmar» |

Ajustar bloques o cambiar de semana suma pasos. En una semana ya enviada se suma antes «Editar semana».

**Editor de bloque** (RN-30). `BlockEditor` pasa a `Dialog`, título «Editar horario», hoja inferior bajo 640 px (solo clases) con `max-h-[90dvh]`: se desplaza el contenido y los botones quedan siempre visibles al pie. Lo mismo vale para `SendDialog`. Campos «Día», «Inicio», «Fin»; las horas son `Input type="time"` nativos con texto de 16 px en todo ancho (`md:text-base`, porque `Input` baja a 14 px desde 768 px), para que el teléfono no haga zoom al enfocarlos. Mismos mensajes de validación (`updateBlock`); «Aplicar» (principal, no aplica un valor inválido), «Cancelar», «Quitar» y «Copiar a…» (deshabilitado si hay campos sin aplicar; cierra el editor y abre `CopyDialog`).

- Abre al tocar o hacer clic en un turno y con `Enter` o espacio (foco en «Inicio»; con toque no se enfoca un campo, para no desplegar el selector de hora). No abre al crear ni al terminar un arrastre.
- Al cerrar, el foco vuelve al turno; tocarlo otra vez reabre el diálogo.

**Envío** (RN-31). `SendDialog`, título «Enviar horario» o «Enviar cambios», en un solo diálogo con estos estados:

| Estado | Contenido |
|---|---|
| Validar | «Se enviará: <rangos>.»; «Se reemplazará el horario de: <rangos>.» si corresponde; con la semana vacía, «Enviarás la semana sin horarios.». **Nunca enviada:** «Tu semana del <rango>» (para otro profesional, «Semana del <rango>») y una línea por día, de lunes a domingo: «Lun 11 ene: 09:00 a 09:40, 10:00 a 10:40» o «Mar 12 ene: Sin horario». **Ya enviada:** «Cambios del <rango>», solo los días que cambian: «Agregado: 15:00 a 15:40», «Quitado: 09:00 a 10:00», «Modificado: 09:00 a 10:00 pasa a 09:00 a 11:00»; sin diferencias, «Sin cambios en el horario de esta semana.». «Confirmar» (principal) y «Cancelar» |
| Enviando | Botones deshabilitados, «Enviando…»; no se cierra |
| Enviado | «Recepción ya ve este horario», «Horario enviado para <rangos>.» y «Cerrar» |
| Error | El mensaje de la acción como alerta (sin conexión, «No se pudo completar la acción. Inténtalo de nuevo.»), con «Confirmar» para reintentar y «Cancelar», que vuelve al calendario con lo armado. Si la revisión cambió, o el servidor ya había guardado el envío, el mensaje pide recargar |

El diálogo no tiene controles de alcance ni otra opción que elegir. El envío ocurre solo con «Confirmar», a las semanas elegidas en la pantalla (RN-33). La fecha «Enviada el…» viene siempre del servidor; el navegador no la calcula. Tras enviar, la semana queda en solo lectura y, como `saveWeeksAction` solo devuelve `ok`, la línea «Enviada el…» no se muestra hasta recibir la lectura nueva del servidor: tras un reenvío nunca se ve la fecha anterior.

**Contratos.** Solo cambia la lectura: `getPlanningWeeks` devuelve además las semanas anteriores y selecciona `submitted_at`. `getShownWeeks` y `getWritableWeeks` no cambian, así que la acción sigue rechazando una semana anterior. `page.tsx` no cambia. Sin migración ni cambios de acción, schema o escritura.

```ts
type WeekState = /* fase 1 */ & {
  submittedAt: string | null; // ISO instant from the server, only when "submitted"; the view clears it after sending until the new reading
  past: boolean; // before the current week: always locked, usual and previous null
};
getPastWeeks(now: Date): string[]; // the 8 Mondays before the current week, oldest first

type DayChange = {
  weekday: number;
  added: Interval[];
  removed: Interval[];
  modified: { from: Interval; to: Interval }[];
};
diffSchedule(before: Schedule, after: Schedule): DayChange[]; // only days that differ, by weekday

type SendDialogProps = {
  title: string;
  // Exactly the weeks to send, chosen on the main screen (RN-33). The view keeps the confirmed ones until the dialog
  // closes, even if a new server reading arrives meanwhile; the scope resets when the result is closed.
  weeks: WeekState[];
  schedule: Schedule;
  sent: Schedule | null; // stored intervals of the week on screen; null when it was never submitted (summary, no diff)
  isOwn: boolean;
  onConfirm: () => Promise<ActionResult>;
  onClose: () => void;
};

// BlockEditor: onChange fires once, on «Aplicar». Gains `focusStart?: boolean` (true when opened with the keyboard:
// focus «Inicio»; otherwise focus the dialog, not a field) and loses `startRef`. The other props stay.
// WeekCalendar loses `actions`, `origin` and its bar; gains `fullDay: boolean`,
// `emptyHint?: { touch: string; pointer: string }` (RN-41) and
// onOpen(block, options?: { focusEditor: boolean }): open the editor, apart from onSelect.
// Creating calls onChange only, plus onSelect(null) when a block was selected.
// useBlockDrag takes `from` and `to` (minutes shown) and drops HOUR_HEIGHT.
// The help dialog moves to AvailabilityView with the menu.
```

**Archivos** (`modules/availability/`, todos existentes): `types/`, `services/`, `utils/weeks.ts`, `utils/calendar.ts`, `components/BlockEditor.tsx`, `WeekCalendar.tsx`, `SendDialog.tsx`, `AvailabilityView.tsx`, `hooks/useBlockDrag.ts`. UI: `DropdownMenu`, `Dialog`, `AlertDialog`, `Button`, `Input`, `Label`, `Select`, `ToggleGroup`: shadcn (instalado).

### Fase 3G: estado visible por semana (mobile first)

Solo cambia la pantalla «Mi horario» (y la misma vista para quien administra), con los datos que ya se cargan.

**Pantalla a 360x800**, de arriba abajo:

1. Título, «⋯» y, para quien administra, «Profesional».
2. Tira de semanas (desde 640 px, entre «‹» y «›»).
3. Franja de estado.
4. Línea de origen (RN-34), solo en semana no enviada y no pasada, y el mensaje de «Guardar borrador».
5. Calendario, que ocupa el alto restante y se desplaza por dentro (RN-49).
6. Barra de acciones, como en la 3B, pegada al pie.

Desde 640 px la acción principal sigue en la cabecera (RN-33).

**Tira** (`WeekStrip`). `ToggleGroup` de selección única con nombre accesible «Semana», con `overflow-x-auto`, `min-w-0` y ajuste por ficha (`snap-x`). Fichas de al menos 112 px de ancho y 64 px de alto; flechas de 44 px (desde 640 px; en celular, ver «Ajuste de la 3G» más abajo). Un tabulador entra a la tira, las flechas del teclado mueven el foco (la ficha enfocada queda a la vista, con anillo) y `Enter` o espacio eligen. Pulsar la elegida no la deselecciona. La tira centra la elegida cambiando su `scrollLeft`, sin desplazar la página. Nombre accesible de cada ficha: «Semana del <rango>, <estado>», con «, esta semana» en la en curso. Las fichas anteriores van en `muted-foreground` sobre `muted`, con su ícono y palabra. Mientras se guarda, la tira y las flechas quedan deshabilitadas.

**Franja** (`WeekStatusBanner`), región `aria-live="polite"`. «<plazo>» es «Envía antes del viernes <día> de <mes> a las 18:00.»; «<enviada>» es «Enviada el <día> de <mes> a las <HH:mm>.» (hora de Lima).

| Caso | Fondo | Texto |
|---|---|---|
| Ficha «Falta enviar», plazo abierto, sin borrador | `warning-soft` | «Falta enviar. <plazo>» |
| Igual, con borrador | `warning-soft` | «Falta enviar. Tienes un borrador guardado. <plazo>» |
| Ficha «Sin armar» | `muted` | «Sin armar. <plazo>» |
| Cambios en pantalla sin enviar (con registro) | `warning-soft` | «Cambios sin enviar.» y luego <enviada> si ya se envió; después «Puedes actualizarlo hasta el viernes <día> de <mes> a las 18:00.», <plazo> o «El plazo de esta semana venció.», según corresponda |
| Enviada, plazo abierto | `success-soft` | «<enviada> Puedes actualizarlo hasta el viernes <día> de <mes> a las 18:00.» |
| Enviada, plazo vencido, editable | `success-soft` | «<enviada> El plazo de esta semana venció.» |
| Enviada y bloqueada | `success-soft` | «<enviada>» |
| No enviada, vencida, editable | `warning-soft` | «Falta enviar. El plazo de esta semana venció.» |
| No enviada, vencida y bloqueada | `destructive-soft` | «No enviada. El plazo de la semana del <rango> venció. Pide a recepción que lo cargue.» |
| Anterior enviada | `muted` | «Semana pasada. Solo lectura. <enviada>» |
| Anterior con borrador | `muted` | «Semana pasada. Solo lectura. Quedó en borrador, sin enviar.» |
| Anterior sin registro | `muted` | «Semana pasada. Solo lectura. No hay horario registrado para esta semana.» |

Recién enviada y sin la lectura nueva del servidor, <enviada> se reemplaza por «Enviada.», sin fecha (AC-102). La franja no repite el texto de la barra «Estás editando…» (RN-28), que se conserva. Segunda fila (aviso de la semana siguiente): mismas condiciones y textos de la fase 3, con fondo `warning-soft`, ícono y «Ver semana» de 44 px.

**Turnos** (RN-47). `WeekCalendar` recibe `sent: boolean`. Enviado: el estilo sólido actual (`bg-primary`, `text-primary-foreground`) con `Check` de 12 px decorativo. Sin enviar: `border-2 border-dashed border-primary bg-primary-soft text-foreground`, con los tiradores en `bg-primary`. Selección, foco, vista previa de arrastre (incluida «Ocupado») y solo lectura no cambian de comportamiento. El nombre accesible del botón no cambia; «Enviado» o «Sin enviar» va como descripción (`aria-describedby`) y, en solo lectura, dentro del texto para lector de pantalla.

**Contraste.** `success` sobre `success-soft` no llega a 4.5:1 en tema claro: por eso el texto va en `text-foreground` y el ícono (3:1) lleva el color. Se comprueba en tema claro y oscuro.

**Componentes y archivos** (`modules/availability/`):

| Archivo | Origen |
|---|---|
| `utils/weekStatus.ts` | nuevo: reglas puras de RN-45 y textos de RN-46; recibe lo que hoy está en `AvailabilityView` (`statusLabel`, `deadlineText`, `sentText`, `deadlineDay`) |
| `components/WeekStrip.tsx` | nuevo: no hay tira de semanas; absorbe `WeekArrow`. Sobre `ToggleGroup` y `Button` |
| `components/WeekStatusBanner.tsx` | nuevo: no hay franja de estado ni `Alert` instalado; `div` con tokens y `Button` |
| `components/WeekCalendar.tsx` | existente; prop `sent` |
| `components/AvailabilityView.tsx` | existente; deja de usar `Select` de semana y `Badge`, y compone los dos nuevos. Solo se extrae lo que la fase toca |

UI: `ToggleGroup`, `Button`: shadcn (instalado). Íconos: `lucide-react` (instalado). Sin instalar `carousel` (agrega dependencia) ni `scroll-area`: basta el desplazamiento nativo.

```ts
// utils/weekStatus.ts
type WeekMark = "submitted" | "draft" | "unrecorded" | "expired" | "pending" | "empty";
// firstOpen: the week has the next deadline. expired: !past and its deadline passed.
getWeekMark(week: WeekState, flags: { expired: boolean; firstOpen: boolean }): WeekMark;
type BannerTone = "success" | "warning" | "destructive" | "neutral";
getWeekBanner(week: WeekState, flags: { expired: boolean; firstOpen: boolean; dirty: boolean }): { tone: BannerTone; text: string };
getReminderText(week: WeekState, expired: boolean): string; // AC-94 texts, unchanged

type WeekStripProps = {
  items: { weekStart: string; mark: WeekMark; current: boolean }[];
  value: string;
  disabled: boolean;
  onChange: (weekStart: string) => void;
};
type WeekStatusBannerProps = {
  tone: BannerTone;
  text: string;
  reminder?: { text: string; onView: () => void };
  disabled: boolean;
};
// WeekCalendarProps gains `sent: boolean`.
```

**Ajuste de la 3G: tira en celular** (RN-48). Las flechas se ocultan solo con clases (`max-sm:hidden`), así que salen también del árbol de accesibilidad. No hace falta un sustituto: con teclado se usan las flechas del teclado dentro de la tira y `Enter` o espacio, y el lector de pantalla recorre todas las fichas, con su nombre accesible, y las activa. Cada ficha mide algo menos de la mitad del ancho (unos 130 px a 360 px), alineada al inicio con un margen (`scroll-padding`) que deja asomar la anterior; al abrir y al cambiar de semana la elegida queda ahí. La alineación sale del CSS, sin `matchMedia`, y sigue usando `scrollLeft`.

Deslizar la tira solo la desplaza, no cambia la semana: permite mirar los estados de varias semanas sin salir de la que se edita, y es el desplazamiento nativo. Para cambiar de semana con un gesto se desliza la franja o el calendario (RN-50, abajo).

**Ajuste de la 3G: pantalla completa en celular** (RN-49). No se toca `app/dashboard/layout.tsx` ni `components/`: la raíz de `AvailabilityView` pasa en celular a `fixed inset-x-0 top-12 bottom-0`, columna con `overflow-y-auto`, `overscroll-contain` y su propio relleno horizontal. `top-12` es la barra superior del panel (`h-12`), la única medida compartida con el layout; el relleno del layout y la densidad «compacta» dejan de influir. Al fijar arriba y abajo se sigue el alto visible con o sin las barras del navegador, sin calcular `dvh`. El calendario va en un contenedor `flex-1 min-h-50 overflow-y-auto overscroll-contain`; su cabecera `sticky` queda fija dentro de él y el arrastre ya mide contra la columna. La barra de acciones conserva `env(safe-area-inset-bottom)` y pierde el margen negativo inferior. En celular se compactan separaciones y título (`text-title`), sin cambiar textos. Los márgenes de desplazamiento de un turno enfocado se ajustan para que quede a la vista dentro del calendario, bajo su cabecera. Desde 640 px no cambia nada.

**Ajuste de la 3G: deslizar para cambiar de semana** (RN-50, T65). Hook nuevo `hooks/useWeekSwipe.ts` sobre Pointer Events; no hay uno en el proyecto y no se agregan dependencias (un carrusel exigiría montar tres calendarios y chocaría con el arrastre).

```ts
type SwipeDirection = "previous" | "next";
function useWeekSwipe(options: {
  disabled: boolean; // saving or sending
  canPrevious: boolean;
  canNext: boolean;
  onSwipe: (direction: SwipeDirection) => void;
}): {
  offset: number; // px the content follows the finger; 0 at rest
  target: SwipeDirection | null; // side being revealed
  handlers: Pick<React.DOMAttributes<HTMLElement>,
    "onPointerDown" | "onPointerMove" | "onPointerUp" | "onPointerCancel" | "onClickCapture">;
};
```

- **Zona.** Un contenedor que envuelve franja, línea de origen, mensajes y calendario; la tira, la cabecera y la barra de acciones quedan fuera. Los manejadores ignoran lo que no está dentro de él en el DOM (`currentTarget.contains(target)`): los diálogos van en portales, pero sus eventos suben igual por React.
- **Cuándo empieza.** Solo `touch` o `pen`, con `window.innerWidth < 640`, a 24 px o más de cada borde lateral, sin `disabled` y fuera de `[data-swipe="off"]`, que `WeekCalendar` pone en el turno seleccionado (cubre el cuerpo y sus tiradores). Un segundo puntero lo cancela.
- **Dirección.** A los 10 px de movimiento se decide una sola vez: horizontal si |dx| > 1,5 |dy|; si no, se abandona y sigue el desplazamiento vertical. `pointercancel` devuelve todo a su sitio.
- **Soltar.** Cambia si |dx| llega al 25 % del ancho de la zona, o si es un gesto rápido (48 px o más a 0,5 px/ms o más), en el sentido del destino. Si no, o si el dedo volvió, regresa sin cambiar.
- **`touch-action`.** `pan-y pinch-zoom` en la zona y también en el contenedor desplazable del calendario de RN-49: el valor de un ancestro por encima de un contenedor con desplazamiento no alcanza a lo de dentro. Sin esto el navegador cancela el puntero.
- **Convivencia con `useBlockDrag`.** El hook no llama a `setPointerCapture`: desviaría el `pointerup` de la grilla y dejaría su gesto abierto; basta la captura implícita del toque. La grilla ya descarta como toque todo movimiento de 10 px o más. Tras un gesto horizontal se anula en captura el clic que pudiera seguir.
- **Respuesta visual.** El contenido se traslada con una variable CSS (`--swipe-x`), anulada con `motion-reduce:` y `in-data-[reduce-motion=true]:`. En el hueco, `aria-hidden`, se lee «Semana del <rango>» o, en un extremo, «No hay semanas anteriores» o «No hay más semanas»; en el extremo se sigue un tercio del dedo, hasta 48 px. Al cambiar, la semana nueva entra desde el lado contrario (`animate-in` y `slide-in-from-*`, ya instalados), sin volver a montar el calendario, que conserva su desplazamiento. Con movimiento reducido el nombre del destino se muestra sobre el contenido quieto.
- **Cambio.** `onSwipe` llama al `choose` actual: con cambios sin guardar el contenido vuelve a su sitio y se abre «¿Cambiar de semana?»; «Cancelar» deja la semana y los cambios, y confirmar la abre. La tira se alinea sola al cambiar `value`.

**Ajuste de la 3G: orden de foco.** «⋯» va antes que «Profesional» también en el DOM, como se ve. «Profesional» no se vuelve a montar al elegir otro (conserva el foco): por ejemplo, `AvailabilityView` deja un hueco antes del selector y `WeekPlanner` pone ahí el menú con `createPortal`.

**Relación con la 3F y orden.** La 3G pasa delante de la 3E y la 3F. La 3G resuelve el estado dentro de «Mi horario», cualquier día y sin consultas nuevas. La 3F sigue igual: un punto en el menú, de viernes a domingo, para ver desde otras páginas que falta enviar. Comparten el texto «Falta enviar»; no comparten archivos salvo que la 3F extienda `utils/weeks.ts`.

### Orden de las fases

«Mi día» espera a las citas, que no existen en esta rama. Lo que no depende de ellas va en fases propias para no quedar bloqueado. 3C y 3D conservan su nombre, ya usado para «Mi día», aunque vayan al final. La 3B está implementada (commit `3982c65`).

| Orden | Entrega | Depende de | ¿Se puede aprobar? |
|---|---|---|---|
| 1 | 3B: «Mi horario» | Fase 3 | Implementada |
| 2 | 3G: estado visible por semana | 3B | Sí; es la actual |
| 3 | 3E: ir a una fecha y aviso al salir | 3B y 3G | Tras la 3G |
| 4 | 3F: punto «Falta enviar» en el menú | 3B | Tras la 3G |
| 5 | Citas en solo lectura, en «Mi horario» (requisito de la 3C) | 3B, `package_sessions` integrada en esta rama y preguntas 49 a 56 | No: falta detallarla |
| 6 | 3C: «Mi día» | 3B, 3F y las citas | No: depende de contratos que no existen |
| 7 | 3D: abrir el día en edición | 3C | No, hasta implementar la 3C |

### Fase previa a la 3C: citas en solo lectura (solo alcance)

Sin AC, tareas ni contratos aprobables: se detalla en otra revisión, cuando `package_sessions` (spec `patients-history`, migración `0014`) esté integrada y se respondan las preguntas 49 a 56. No se propone esquema aquí. El contrato de conexión son RN-12, RN-13 y RN-17 de `patients-history`.

- **Dónde se ven:** primero en «Mi horario», dentro del calendario, en solo lectura y con el nombre del paciente. Después, «Mi día» (3C) usa la misma lectura.
- **Qué citas:** las dos pantallas leen `package_sessions` con el mismo filtro, aplicado en el servidor en cada consulta: solo las propias (`professional_id` = su cuenta). No se crea otra tabla de citas.
- **Espacio con paciente** (decisión del usuario, INC-04A-ADJ-01): queda bloqueado y lo libre se sigue editando. Se verifica también en el servidor al guardar y al enviar. Por detallar: cómo se aplica al usar el habitual, copiar, vaciar, enviar a varias semanas o cuando administración edita el horario de otro.
- **Cita importada fuera del horario enviado:** se muestra igual y se distingue, no solo por color.
- **Qué nunca se envía al psicólogo:** `notes`, diagnóstico, motivo de consulta, cobros ni `patient_changes` (que guarda copia de las notas). No salen del servidor.
- **Estado importado:** es lo que decía el Excel; no equivale a asistencia confirmada ni cuenta para el pago al psicólogo.
- **No incluye:** crear, mover, cancelar o corregir citas, ni marcar asistencia.

| Riesgo o vacío | Consecuencia | Pregunta |
|---|---|---|
| Ninguna lectura permite hoy al psicólogo ver sesiones; `agenda:read-own` existe en `lib/roles.ts`, pero ninguna ruta lo aplica | Hay que fijar el permiso | 49 |
| No hay duración | No se sabe cuánto espacio bloquea una cita, cuál está en curso ni qué huecos quedan libres | 50 |
| No hay participantes | Una sesión grupal, de pareja o de familia aparece como varias citas a la misma hora | 51 |
| `position` es el orden en la hoja, `total_sessions` puede ser nulo, y recuperaciones y reprogramaciones son filas aparte | «Sesión 5 de 8» no sale de `position`: la numeración la define esta spec | 52 |
| `professional_id`, `session_date` o `start_time` pueden ser nulos | La cita no tiene psicólogo o lugar en el calendario; no debe perderse en silencio | 53 |
| La carga es una foto del Excel y reimportar no actualiza lo cargado | Las citas quedan desactualizadas mientras el Excel siga en uso | 54 |
| Puede haber cruces importados (mismo psicólogo, fecha y hora) | Una restricción de superposición en la base fallaría al crearse | 55 |
| Hay seis estados (`pending`, `attended`, `missed`, `rescheduled`, `made_up`, `advanced`) | Mostrar una reprogramada como vigente bloquearía un espacio libre | 56 |
| `therapy` es texto del Excel | Falta definir su relación con el servicio del catálogo | Al detallar |

Si la fase necesita migración, no usa `0015` (pregunta 59).

### Fase 3C: «Mi día» (no aprobable todavía)

Bloqueada por la fase anterior, cuya lectura de citas reutiliza: el diseño está validado, pero el contrato no existe. Sin tareas hasta entonces.

Mobile first (360x800), de arriba abajo:

1. Título «Mi día» y la fecha de hoy (America/Lima). Debajo, la franja de envío, solo cuando corresponde.
2. **Cita actual o próxima**, destacada: hora, paciente, servicio y «Sesión 5 de 8» o «Primera sesión». Sin más citas hoy, lo dice.
3. **Resto de hoy:** las demás citas por hora, con los huecos libres intercalados («Libre de 12:00 a 15:00»). Supuesto: un hueco es un tramo del horario enviado de hoy sin cita.
4. **Esta semana:** una fila por día con cantidad de citas y rango («Mar 12 ene · 4 citas · 09:00 a 16:00»). Cada fila, de al menos 44 px, abre «Mi horario» en su semana (`?week=<lunes>`) y, desde la 3D, en ese día.
5. **«Editar horario»**, enlace a `/dashboard/availability`.

**Franja de envío** (RN-42). Enlace a `/dashboard/availability?week=<lunes siguiente>`:

| Momento (America/Lima) | Texto | Acción |
|---|---|---|
| Lunes a jueves, o semana enviada o cargada | No aparece | |
| Viernes, 00:00 a 11:59 | «Envía tu horario · vence hoy 18:00» y el rango | «Revisar y enviar»; con borrador, «Continuar y enviar» |
| Viernes, 12:00 a 17:59 | Lo mismo y «Quedan <n> horas» (horas completas; «Queda 1 hora» y, en la última, «Queda menos de 1 hora») | La misma |
| Desde el viernes 18:00 | «El plazo para enviar tu horario del <rango> venció. Pide a recepción que lo cargue.» (tras la fase 4, «a administración») | Ninguna |

Camino del viernes: «Revisar y enviar», «Enviar horario» y «Confirmar» (3 toques). Tras enviar, el diálogo ofrece al psicólogo «Volver a Mi día» además de «Cerrar».

Archivos previstos: `components/MyDayView.tsx` (nuevo: no hay pantalla equivalente; usa `Card`, `Badge` y `buttonVariants`, instalados), `app/dashboard/page.tsx`, `lib/navigation.ts` («Inicio» pasa a «Mi día» solo para `psychologist`; `user` sigue viendo «Inicio»), `components/SendDialog.tsx` y `components/AvailabilityView.tsx`, con sus pruebas: 10. Si no es profesional, muestra el mismo texto que «Mi horario» sin profesional.

### Fase 3D: abrir el día en modo edición desde «Mi día»

Separada de la 3C por tamaño. Agrega RN-39: `page.tsx` lee `day` y `edit`, `AvailabilityView` entra en edición y `WeekCalendar` abre en ese día (por debajo de 1024 px). Hasta entonces una semana enviada pide además «Editar semana».

### Fase 3E: ir a una fecha y aviso al salir

**Aviso al salir** (RN-29). Recargar o cerrar usa el aviso del navegador (`beforeunload`). Enlaces internos y «Profesional» abren `AlertDialog` «¿Salir sin enviar?» con «Seguir editando» y «Salir»; en una semana no enviada dice «¿Salir sin guardar?». Cambiar de semana conserva su diálogo. El botón «Atrás» del navegador queda fuera. Hook nuevo `hooks/useLeaveGuard.ts` (no hay aviso de salida en el proyecto):

```ts
useLeaveGuard(dirty: boolean): {
  request: (leave: () => void) => void; // for «Profesional»
  asking: boolean;
  confirm: () => void;
  cancel: () => void;
};
```

**Ir a la fecha** (RN-37). `Input type="date"` (instalado) con rótulo visible «Ir a la fecha», junto a la navegación de semana, con `min` y `max` del rango; a 360 px puede ocupar su propia fila. Solo una fecha completa dentro del rango cambia de semana; el campo muestra el lunes de la semana en pantalla al cambiar por otra vía o al quedarse tras la confirmación. `getPastWeeks` devuelve 52 lunes; las semanas siguen llegando en una sola carga, sin consultas nuevas ni cambio de contrato.

### Fase 3F: punto «Falta enviar» en el menú

No cabe como retoque mínimo de otra fase. Hoy `AppSidebar` recibe solo `role` y filtra una lista fija, así que el punto necesita:

- una consulta nueva en `app/dashboard/layout.tsx`, que se ejecuta en cada carga de cualquier página del panel. Se limita al rol `psychologist` y a viernes, sábado y domingo;
- que `saveWeeksAction` revalide el layout (`revalidatePath("/dashboard", "layout")`), para que el punto desaparezca al enviar;
- un dato nuevo hasta `AppSidebar` y su primera prueba.

Límites: el layout no se vuelve a calcular al navegar entre páginas, así que una pestaña abierta desde el jueves no muestra el punto hasta recargar. En el celular el menú está plegado y el punto se ve solo al abrirlo: es un apoyo, no reemplaza la franja. El personal marcado como psicólogo no ve «Mi horario» en el menú y tampoco el punto.

```ts
getReminderWeek(now: Date): string | null; // utils/weeks.ts: next Monday from Friday to Sunday in Lima, else null
isWeekSubmitted(professionalId: string, weekStart: string): Promise<boolean>; // service
type AppSidebarProps = { role: Role; pendingSchedule?: boolean };
```

La 3C reutiliza `getReminderWeek` para la franja. Con el menú contraído se ve solo el punto; el nombre accesible del enlace incluye «Falta enviar».

### Fase posterior: más sobre citas (solo alcance)

Se detalla en otra revisión; sin AC ni tareas.

- Un historial de las citas propias, con búsqueda.
- En «Mi día», cada cita programada ofrece «No puedo atender»: avisa a recepción, que coordina. El psicólogo no mueve ni cancela la cita.

### Fase posterior: asistencia (solo alcance)

- El psicólogo marca la asistencia de sus citas; recepción la confirma o la corrige. Solo lo confirmado cuenta para el pago al psicólogo.
- Cada marca, confirmación y corrección registra quién, cuándo, valor anterior y nuevo.
- Depende de las citas en solo lectura, de los estados de asistencia (pendiente #14) y de conciliar DEC-35 (sin pago no se registra «Asistió»).
- Antes de honorarios: `package_sessions.professional_id` referencia `app_users` con `on delete set null`, así que borrar la cuenta deja sus sesiones sin vínculo y sin a quién pagarlas (solo queda el texto `therapist`). Regla propuesta en la pregunta 57.

### Fase posterior: solicitudes (solo alcance)

Se detalla en otra revisión; sin AC ni tareas. Pedidos textuales: «si la recepcionista le pide modificar un horario o le pide la disponibilidad en una fecha que no lo tiene en horario, puede verlo ahí mismo»; «sí, al aceptar se agrega solo a su semana como disponible; desde ahí puede solicitar el cambio de horario de una cita, reprogramarla, agendar una nueva que no estaba en el plan; esto debe permitirse».

- Recepción pide al psicólogo disponibilidad en una fecha u hora que no tiene en su horario, o un cambio de horario.
- El psicólogo ve el pedido en «Mi día» y responde «Aceptar» o que no puede. Al aceptar, el bloque se agrega solo a su semana como disponible y confirmado por él.
- Desde ahí el psicólogo puede pedir cambiar el horario de una cita, reprogramarla o agendar una nueva fuera del plan. Supuesto a confirmar (pregunta 44): el psicólogo solicita y recepción lo ejecuta, tras coordinar con el paciente y verificar el pago cuando corresponda; el psicólogo no lo ejecuta.
- Trazabilidad: cada pedido, respuesta y ejecución registra quién, cuándo y qué cambió.
- Dependencias: tabla nueva y migración; citas (`package_sessions`, ver la fase de citas); DEC-32; la confirmación de semanas de la fase 4 (RN-20, RN-21).
- Bidireccional: recepción o el psicólogo inician la solicitud y la otra parte responde; ambos ven el estado pendiente, aceptada, rechazada o resuelta.
- Pedido textual: «el psicólogo debe hacer pocos toques o clics, solo aceptar o validar el cambio o sugerir otro horario o fecha». Desde la tarjeta: «Aceptar» (un toque), «Sugerir otro» (huecos propuestos, máximo 3 toques) y «No puedo» (discreto, motivo opcional).

### Fase 4: recepción solo consulta y ratificación semanal

Sobre la pantalla de la fase 3: la ratificación ocupa el lugar de la acción principal y «Enviar horario» (mismo nombre y diálogo) queda discreto al lado cuando no es la principal, igual que «Hacer cambios». Se conservan «Enviar», «Enviada» y «Confirmar»: nada pasa a llamarse «Publicar».

- **Permisos** (RN-18): en `lib/roles.ts` una entrada nueva (`availability:read-any`) y una línea cambiada (`availability:submit-any` pasa a `ADMINS`). En `lib/navigation.ts`, «Disponibilidad» pide `availability:read-any`. Otro trabajo en curso puede tocar `lib/roles.ts`: el diff se limita a esas líneas.
- **Acceso por registro:** la página y la acción calculan sobre el profesional elegido `any` (`submit-any`), `own` (`submit-own` y es el propio) o `read` (`read-any`). Con `read` todo es de solo lectura, sin «Partir de», envío, borrador ni texto de plazo.
- **Estados** (RN-19): `Badge` con texto «Sin horario», «Borrador», «Enviada» o «Confirmada». Con `read`, una semana no confirmada añade «No reservable»; un borrador se muestra como «Sin horario».
- **Ratificar** (RN-20, RN-22), solo en la semana en curso y la siguiente, propias y sin confirmar. La pantalla abre en la siguiente si falta confirmarla.
  - Con horario a la vista (enviado, borrador o sugerido) el calendario abre sin edición, con «Se mantiene» (principal) y «Hacer cambios».
  - «Hacer cambios» habilita el calendario y «Partir de»; los botones pasan a «Confirmar con cambios» y «Cancelar» (vuelve a lo anterior).
  - Sin nada que mostrar, abre editable con «Confirmar semana».
  - Vencido el plazo solo queda «Se mantiene», y únicamente si está enviada.
  - Mensajes: «Semana confirmada.»; en una confirmada, «Confirmada el <fecha> a las <hora>.». Editar una confirmada avisa «Al cambiarla tendrás que confirmarla otra vez.».

| Caso | Paso 1 | Paso 2 | Paso 3 |
|---|---|---|---|
| La semana siguiente se mantiene | «Se mantiene» | no hay | no hay |
| Confirmar con la semana anterior | «Hacer cambios» | «Semana anterior» | «Confirmar con cambios» |

### Fase 5: plantilla habitual y enviar varias semanas

- **Plantilla** (RN-23): «Guardar como plantilla», acción discreta en la barra del calendario, guarda lo que está en pantalla; «Mi plantilla» reemplaza a «Mi horario habitual» en «Partir de» y queda deshabilitada sin plantilla. Las filas existentes de `availability_schedules` ya valen como plantilla. Mensaje: «Plantilla guardada.».
- **Enviar** (RN-24): el control de alcance de la pantalla principal (RN-33) pasa a ofrecer «Solo esta semana», «4 semanas», «12 semanas», «24 semanas» y «Hasta una fecha» (`Input type="date"`). Cada opción dice el rango que cubre. El diálogo sigue solo validando. El control se define al detallar la fase.
- Antes de enviar, el diálogo dice cuántas semanas tienen otro horario y cuántas de ellas están confirmadas: «Se reemplazarán 3 semanas; 1 dejará de estar confirmada.».
- La lista «Semana» llega hasta el horizonte de 26 semanas.

### Fase 6: seguimiento y recordatorios (posterior; se detalla antes de aprobarla)

El recordatorio al psicólogo dentro de la app es solo el viernes y llega antes, con «Mi día» (franja, RN-42) y el punto del menú (RN-43). Donde el texto de abajo, AC-17 y AC-18 dicen «enviado», debe leerse «confirmado».

- Correo del viernes a primera hora, solo a quien no envió: queda para después; falta el proveedor (pendiente #16).
- Lista (`SubmissionStatusList`) para `submit-any`, arriba de «Disponibilidad»: semana (por defecto la siguiente), «Faltan n de m», y cada profesional con «Falta», «Borrador», «Enviado» o «Enviado por recepción o administración». Cada fila enlaza a `?professional=<id>&week=<lunes>`.

### Fase 7: generar bloques (posterior)

Candidata a retirarse; no está decidido (pregunta 48).

- «Generar bloques»: `Dialog` con «Desde», «Hasta», «Duración (minutos)», días y vista previa. Mensajes: «La duración debe ser un número de minutos mayor que cero.», «La duración no entra en el rango.», «La hora de fin debe ser posterior a la de inicio.», «Hay horarios que se superponen.», «No se pueden superar 500 intervalos por semana.».

### Aprovechable de `docs/handoff/front/horario.patch` en fases posteriores

Se anota, no se detalla ni se aprueba aquí. `docs/handoff/front/` no está en git: es una referencia local que puede faltar en otra copia del repositorio.

- Fase 4: separar permisos de consulta total y de reserva (`availability:read-all`, `availability:book` en el parche; RN-18 usa hoy `availability:read-any`). El parche además quita a la recepción marcada la edición propia, lo que difiere de RN-18.
- Fase 6: lista de pendientes.
- INC-04B: restricción de exclusión en base de datos contra citas superpuestas, con excepción para sesión grupal, de pareja o familia (el parche no la contempla). Su migración usa el número `0014`, ya ocupado por patients-history (ver preguntas 55 y 59).

### Archivos

Rutas sin prefijo: `modules/availability/`.

| Archivo | Origen | Fase |
|---|---|---|
| `utils/weeks.ts` | nuevo en fase 1: lunes, plazo, ventana y sugerencias; no había utilidades de semana. En 3B y 3E, semanas anteriores; en 3F, semana por recordar | 1, 3B, 3E, 3F, 5 |
| `schemas/availability.schema.ts`, `types/availability.types.ts` | existentes, se extienden | 1, 4, 5 |
| `services/availability.service.ts`, `actions/availability.actions.ts` | existentes, se extienden | 1, 4, 5, 6 |
| `server.ts` | existente | 1, 6 |
| `components/AvailabilityView.tsx` | existente, semanal; compone el calendario | 1 a 5, 7 |
| `app/dashboard/availability/page.tsx` | existente; lee `?professional` y `?week` | 1, 4, 6 |
| `db/migrations/0015_availability_confirmations.sql` | nuevo: no hay dónde registrar la ratificación | 4 |
| `lib/roles.ts`, `lib/navigation.ts` | existentes, cambio mínimo (RN-18) | 4 |
| `components/SendDialog.tsx` | nuevo sobre `Dialog` y `Button`: no hay confirmación de envío con alcance | 3, 3B, 3C, 5 |
| `hooks/useLeaveGuard.ts` | nuevo: no hay aviso de salida en el proyecto | 3E |
| `app/dashboard/layout.tsx`, `components/shared/AppSidebar.tsx` (desde la raíz) | existentes; punto «Falta enviar» | 3F |
| `components/WeekCalendar.tsx`, `components/CopyDialog.tsx`, `utils/calendar.ts` | existentes; turnos de 40 y paso de 20, barra con «Ver las 24 horas» y ayuda, origen, cabecera de día compacta, atajo «Lunes a sábado» | 3 |
| `utils/calendar.ts` | nuevo: lógica pura de RN-12 y RN-14 a RN-16 (minutos, ajuste, crear, mover, redimensionar, rango, copiar); valida superposiciones con `scheduleSchema` | 2 |
| `components/WeekCalendar.tsx`, `hooks/useBlockDrag.ts` | nuevos: no hay grilla horaria ni arrastre en el proyecto; `Calendar` de shadcn es un selector de fechas y agrega dependencia | 2 |
| `components/BlockEditor.tsx`, `components/CopyDialog.tsx` | nuevos sobre `Input`, `Label`, `Select`, `Button`, `Dialog` y `ToggleGroup` | 2 |
| `components/SubmissionStatusList.tsx` | nuevo: no hay lista equivalente | 6 |
| `components/MyDayView.tsx` | nuevo sobre `Card`, `Badge` y `buttonVariants`: no hay pantalla de inicio del psicólogo | 3C, 3D |
| `app/dashboard/page.tsx`, `lib/navigation.ts` | existentes; «Mi día» | 3C |
| `app/dashboard/availability/page.tsx`, `components/AvailabilityView.tsx`, `components/WeekCalendar.tsx` | existentes; `?day` y `?edit` | 3D |
| `utils/generateBlocks.ts`, `components/GenerateBlocksDialog.tsx` | nuevos: RN-13 | 7 |

UI: `Button`, `Input`, `Label`, `Select`, `Card`, `Badge`, `ToggleGroup`, `AlertDialog`, `Dialog`, `DropdownMenu`: shadcn (instalado). Sin dependencias nuevas.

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
// "confirm" submits the intervals if they differ from the stored ones and records the ratification.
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
// SendDialogProps.weeks: as in 3B, only the weeks chosen on the main screen (1 to 26).

// Fase 6
getSubmissionStatus(weekStart: string): Promise<
  { professionalId: string; name: string; status: "none" | "draft" | "submitted"; byStaff: boolean }[]
>;
```

`saveWeeksAction` revisa en este orden sesión y permiso, schema, registro propio, semanas permitidas (RN-03 a RN-05) y «enviada no vuelve a borrador» (RN-06, en la escritura), y revalida `/dashboard/availability` (desde la 3F, el layout de `/dashboard` y con él «Mi día»). Solo se registra en consola el código del error.

Desde la fase 4, «semanas permitidas» depende del acceso: `read` no escribe nada; `confirm` exige registro propio y `submit-own` (también para admin), semana en curso o siguiente y, sin `submit-any` y con el plazo vencido, una semana ya enviada con esos mismos intervalos. Ratificar y enviar van en la misma sentencia que su historial. En `availability_week_changes` el envío hecho al confirmar se registra como `submit`.

### Migración `db/migrations/0015_availability_confirmations.sql` (fase 4)

`0012` es de admisión, `0013` ya está aplicada en la base de pruebas y `0014` es de patients-history. Solo crea una tabla; no altera las anteriores ni datos. Down manual en comentario.

- `availability_week_confirmations`: `professional_id uuid not null` (sin FK: el registro sobrevive a la cuenta), `week_start date not null check (extract(isodow from week_start) = 1)`, `revision integer not null check (revision > 0)`, `intervals jsonb not null` (arreglo), `confirmed_by text not null check (confirmed_by = professional_id::text)`, `confirmed_at timestamptz not null default now()`; clave primaria `(professional_id, week_start, revision)`.

Las semanas ya enviadas siguen «Enviadas», sin ratificación; no hay relleno de datos. La migración debe aplicarse antes de desplegar el código. Las fases 3 y 5 no necesitan migración (RN-23).

### Migración `db/migrations/0013_availability_weeks.sql` (fase 1; `0012` es de INC-05)

Solo crea tablas; no altera las de `0011` ni datos existentes. Down manual en comentario (patrón de `0011`).

- `availability_weeks`: `professional_id uuid references app_users(id) on delete cascade`, `week_start date check (extract(isodow from week_start) = 1)`, `intervals jsonb not null` (arreglo), `status text check (status in ('draft','submitted'))`, `revision integer not null check (revision > 0)`, `submitted_at timestamptz`, `submitted_by text`, `updated_at timestamptz not null default now()`; clave primaria `(professional_id, week_start)`; `submitted_at` y `submitted_by` presentes si y solo si está enviada; índice `(week_start)`.
- `availability_week_changes`: `id bigint identity`, `professional_id uuid not null` (sin FK), `week_start date not null`, `action text check (action in ('draft','submit'))`, `actor_id text not null check (btrim(actor_id) <> '')`, `changed_at timestamptz not null default now()`, `before jsonb` (null si no había registro), `after jsonb not null`; índice `(professional_id, week_start, changed_at desc)`.

La escritura de todas las semanas y su historial es una sola sentencia que aborta entera si alguna semana no cumple la revisión, también ante guardados simultáneos. Ni esta spec ni su aprobación autorizan aplicar la migración en una base real o compartida: requiere orden expresa. La UAT la necesita aplicada en la base de pruebas.

### Impacto sobre INC-04B

Salvo lo que se decida en la pregunta 45, la agenda deberá ofrecer solo semanas confirmadas (RN-21): `availability_weeks` en `submitted` con una fila de `availability_week_confirmations` de la misma revisión; nunca `availability_schedules`, que es la plantilla. Queda para INC-04B decidir qué pasa con citas ya reservadas cuando una semana cambia y deja de estar confirmada. El historial en pantalla de la spec anterior deberá incluir `availability_week_changes` y las ratificaciones.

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
| Sin conexión al confirmar (desde la 3B) | La llamada falla en el navegador | Error en el diálogo; se conserva lo armado | Reintentar con «Confirmar» |
| La conexión se corta después de que el servidor guardó | El reintento llega con una revisión vieja (RN-08) | «El horario cambió mientras tanto. Recarga la página.»; no se duplica nada | Al recargar, la semana figura «Enviada» con lo armado |
| El teléfono cierra la página | No se detecta | No hay guardado automático | Queda solo el borrador guardado |
| Citas ajenas o datos clínicos en «Mi horario» (fase de citas) o «Mi día» (3C) | Filtro por profesional y campos elegidos en el servidor | No salen del servidor | No requiere |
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
- [x] AC-83 (RN-07, RN-26) Dada una semana editable, cuando pulsa «Enviar horario», entonces no se escribe nada hasta elegir: el diálogo ofrece el botón «Solo esta semana» y, si hay 2 o más editables consecutivas desde la mostrada, «<n> semanas» (máximo 4), cada uno con sus fechas y sus reemplazos, más el aviso de semana vacía; el elegido envía exactamente esas semanas una sola vez; «Cancelar» o `Escape` no envía. No existe «Aplicar a».
- [x] AC-90 (RN-26) Dada una semana editable, arriba se ven la semana como selector con el estado de cada opción, el `Badge` de estado, una sola línea de plazo, «Enviar horario» como único botón con relleno principal y, si no está enviada, «Guardar borrador» discreto a su lado; al cambiar el contenido de una semana con borrador o enviada el `Badge` dice «Cambios sin enviar», y al deshacer vuelve al estado anterior. No existe el menú «⋯».
- [x] AC-91 (RN-26, negativo) Dada una semana enviada no hay «Guardar borrador»; en una de solo lectura no hay «Enviar horario», «Guardar borrador», «Partir de», «Agregar», «Copiar a…» ni ayuda, y «Ver las 24 horas» funciona.
- [x] AC-92 (RN-10, RN-26) Dada una semana editable, la barra del calendario ofrece «Mi horario habitual», «Semana anterior» y «Desde cero» como control segmentado (a 360 px «Habitual», «Anterior» y «Desde cero», con el nombre accesible completo), deshabilitadas las que no tienen origen; aplica con un clic, «Deshacer» aparece según AC-05 y el origen de lo sugerido se lee dentro del calendario.
- [x] AC-93 (RN-26) Dada una semana editable, cada día tiene «Agregar» y «Copiar a…» (deshabilitado si está vacío); «Ver las 24 horas» y «Ayuda del calendario» están en la barra del calendario, la ayuda abre un diálogo que se cierra con `Escape` y devuelve el foco; bajo la grilla no hay controles ni textos visibles salvo el editor del bloque seleccionado.
- [x] AC-94 (RN-26) Dada la vista propia con la semana siguiente sin enviar y otra semana en pantalla, se ve «Falta enviar…» con el texto según el plazo y «Ver semana» la abre (pidiendo confirmación si hay cambios sin guardar); no se ve si está enviada, si es la mostrada o en la vista de otro profesional.
- [ ] AC-86 (RN-26) Dado un viewport de 1366x650, como psicólogo y como recepción o admin con profesional elegido, se ven sin desplazar la acción principal, «Partir de», la cabecera de días y la grilla de 07:00 a 13:00.
- [ ] AC-87 Dado solo el teclado y 360 px, puede elegir semana, reutilizar, copiar un día, abrir la ayuda, guardar borrador y enviar sin desplazamiento horizontal ni perder el foco; cada estado se lee como texto.
- [x] AC-80 (RN-25) Dado un día vacío, un clic a las 15:10 crea 15:00 a 15:40 y «Agregar» crea 10:00 a 10:40; con un turno que termina a las 13:00, «Agregar» crea 15:00 a 15:40; el arrastre y las flechas mueven de a 20 minutos; el editor acepta 09:50; un bloque guardado 09:10 no cambia si no se toca.
- [x] AC-81 (RN-25) Dado un sábado, admite lo mismo que los demás días y «Lunes a sábado» lo incluye al copiar.
- [x] AC-88 (negativo) Dado el diff de la fase, no modifica `lib/`, `db/`, `app/` ni las acciones, servicios, schemas o tipos de `modules/availability/`.

### Fase 3B: camino feliz, ver, editar y confirmar

- [ ] AC-110 (RN-33; sustituye AC-82) Dada una semana abierta editable a 360x800, los casos de la tabla de pasos de la 3B se completan en 2, 3 y 4 pasos; el camino habitual no exige abrir el menú ni elegir de dónde partir.
- [x] AC-115 (RN-34) Dada una semana editable, no hay control «Partir de», «Guardar borrador», «Ver las 24 horas» ni ayuda a la vista: «⋯» ofrece «Usar mi horario habitual», «Copiar la semana anterior», «Vaciar la semana», «Guardar borrador», «Ver las 24 horas» y «Ayuda», con las opciones sin origen deshabilitadas, y cada una hace lo que hacía su control anterior; tras cargar, copiar o vaciar con cambio en pantalla se ofrece «Deshacer».
- [x] AC-116 (RN-34, negativo) En una semana enviada en edición el menú no ofrece «Guardar borrador»; en solo lectura ofrece solo «Ver las 24 horas».
- [x] AC-117 (RN-34) Dada una semana sin registro con habitual, con habitual registrado, copiada, vaciada o con borrador, una sola línea dice con qué se cargó con su texto de RN-34 (sin «tu» para otro profesional).
- [x] AC-111 (RN-35) Dada una semana mostrada, «‹» y «›» abren la anterior y la siguiente, se deshabilitan en los extremos y tocar la fecha abre la lista con todas; con cambios sin guardar piden confirmación.
- [x] AC-112 (RN-36) Dado un psicólogo en lo propio, o recepción o admin con un profesional elegido, cuando navega a una de las 8 semanas anteriores, ve lo guardado con «Enviada» (y su fecha) o «Borrador» y «Semana pasada. Solo lectura.», sin acción principal, «Editar semana», alcance, «Agregar», «Copiar a…» ni gestos que cambien algo.
- [x] AC-113 (RN-36) Dada una semana anterior sin registro, se ve «Sin registro», «No hay horario registrado para esta semana.» y el calendario sin bloques, aunque exista habitual u horario de `0011`.
- [x] AC-114 (RN-36, negativo) Dada una semana anterior, una llamada directa a la acción (psicólogo o admin, borrador o envío) se rechaza sin escribir; un psicólogo no ve las de otro; la semana en curso se comporta como antes para cada actor y el aviso de la semana siguiente sigue refiriéndose a ella.
- [x] AC-95 (RN-27) Dada una semana enviada que puede escribir, cuando la abre, entonces ve «Enviada el <día> de <mes> a las <HH:mm>.» en hora de Lima, el horario en solo lectura y «Editar semana» como única acción principal. Bloqueada, ve la fecha y no ve «Editar semana».
- [x] AC-96 (RN-28) Dado que pulsa «Editar semana», entonces el calendario se edita, la barra persistente muestra el texto que corresponde (propio o de otro profesional) y ofrece «Cancelar» y «Enviar cambios», y no se ha escrito nada.
- [x] AC-97 (RN-28) Dado que edita, cuando pulsa «Cancelar» sin cambios, vuelve a solo lectura; con cambios se le pide confirmar: «Seguir editando» los conserva y «Descartar» restaura lo enviado, sin escribir.
- [ ] AC-99 (RN-30) Dado un bloque, cuando lo toca, hace clic o pulsa `Enter`, entonces se abre «Editar horario» (hoja inferior a 360x800); «Aplicar» cambia el bloque sin enviar ni guardar, un valor incompleto, invertido o superpuesto muestra su mensaje y no se aplica, y «Cancelar», `Escape` o cerrar lo dejan como estaba y devuelven el foco al bloque. «Quitar» lo elimina.
- [ ] AC-100 (RN-30) Dado un día editable, cuando toca tres espacios vacíos distintos, entonces quedan tres turnos de 40 minutos sin que se abra ningún diálogo, también si antes había un turno seleccionado; tras cada toque «Deshacer» está a la vista y quita solo el último turno creado.
- [ ] AC-127 (RN-30, negativo) Dada una pantalla táctil, un turno sin seleccionar no se arrastra y deslizar sobre él desplaza la página; tras abrir y cerrar su editor queda seleccionado y se mueve y redimensiona arrastrando, sin que el editor se abra al soltar; un toque en el área de un tirador fuera del recuadro del turno crea un turno o abre el vecino; en solo lectura nada de esto ocurre.
- [x] AC-101 (RN-31) Dada una semana nunca enviada (con o sin borrador), cuando abre el envío, entonces ve su resumen de lunes a domingo, con «Sin horario» en los días vacíos y sin «Agregado», «Quitado» ni «Modificado». Dada una semana ya enviada con un intervalo agregado, uno quitado y uno cambiado, ve solo esos cambios, cada uno bajo su día con su rótulo y horas; sin diferencias lee «Sin cambios en el horario de esta semana.». En ambos casos ve las semanas que se van a enviar y sus reemplazos.
- [x] AC-102 (RN-31) Dado el diálogo de envío, cuando pulsa «Confirmar», entonces se envía una sola vez, no se puede cerrar mientras envía y el mismo diálogo muestra «Recepción ya ve este horario» con las semanas; al cerrarlo la semana está en solo lectura y muestra su fecha de envío cuando llega la lectura nueva del servidor; mientras tanto no se ve ninguna fecha, tampoco la anterior.
- [x] AC-103 (RN-31, negativo) Dado un envío que falla (sin conexión, revisión cambiada, plazo vencido o error), entonces el mensaje aparece en el diálogo, no se muestra la confirmación, lo armado sigue en pantalla y editable, y se puede reintentar con «Confirmar» en el mismo diálogo o cancelar; recuperada la conexión, el reintento envía lo armado, salvo que la revisión haya cambiado, también porque el servidor ya había guardado ese envío: entonces no escribe nada y pide recargar la página.
- [ ] AC-104 (RN-32) Dada una semana enviada, cuando se reenvía con el mismo contenido, entonces «Enviada el…» conserva la fecha y hora; con contenido distinto muestra la nueva.
- [x] AC-105 (negativo) Dada una semana sin enviar o en borrador, ningún texto nuevo afirma que recepción no ve los borradores.
- [x] AC-108 (RN-33) Dada una semana sin enviar, en borrador o enviada en edición, con 2 o más editables consecutivas, entonces junto a la acción de envío se ven «Solo esta semana» (preseleccionado) y «Repetir <n> semanas» («Repetir 4 semanas» si hay 4); cambiar la opción no escribe ni marca cambios, y vuelve a «Solo esta semana» al cambiar de semana o de profesional y al cerrar el resultado del envío. Con una sola editable o en solo lectura no hay control.
- [x] AC-109 (RN-31, RN-33; sustituye AC-83) Dado un alcance elegido, cuando pulsa la acción de envío, entonces no se escribe nada y el diálogo muestra las semanas que se van a enviar, los reemplazos y el aviso de semana vacía si corresponden, y el resumen de la semana si nunca se envió, o solo los cambios por día si ya se envió (AC-101), con solo «Confirmar» y «Cancelar»; «Confirmar» envía exactamente esas semanas; «Cancelar» o `Escape` no envía y conserva el alcance.
- [ ] AC-106 (RN-33) Dado 360x800 o un teléfono, al abrir una semana editable se ven sin desplazar la navegación, «⋯», el alcance y la acción principal (estos dos abajo); en todo el desplazamiento la barra no deja ningún bloque ni botón de día inalcanzable, y no hay desplazamiento horizontal, también con diálogos y teclado en pantalla.
- [x] AC-107 (negativo) Dado el diff de la fase, no modifica `lib/`, `db/`, `app/`, `components/`, `package.json`, las acciones ni los schemas; del servicio solo cambia la lectura, y `getShownWeeks` y `getWritableWeeks` no cambian.
- [ ] AC-126 (RN-40) Dado un ancho menor de 1024 px, un turno de 40 minutos mide 48 px de alto; desde 1024 px una hora mide 48 px. En ambos, tocar o hacer clic a la altura de las 15:10 crea 15:00 a 15:40 y arrastrar deja el turno a la hora que se ve bajo el puntero, también con la página desplazada.
- [x] AC-128 (RN-41) Dada una semana editable sin registro ni horario habitual, se lee «Toca un espacio para agregar tu primer turno» en táctil, o la variante para ratón y teclado, y desaparece al crear el primero; no se ve en solo lectura ni en una semana con turnos.
- [ ] AC-129 (RN-30, RN-33) Dado un teléfono real, al desplazar el calendario el selector de lunes a domingo sigue arriba y las acciones abajo, sin quedar tapadas por el borde del teléfono; las horas del editor abren el selector nativo sin zoom; en el editor y en el envío los botones se ven sin desplazar, también con contenido largo.
- [ ] AC-130 (RN-31, RN-33) Dado un teléfono real sostenido con una mano y una semana abierta sin enviar con su horario habitual cargado, desde «Mi horario» la envía con 2 toques («Enviar horario» y «Confirmar»), sin zoom ni desplazamiento horizontal.

### Fase 3G: estado visible por semana

- [x] AC-136 (RN-44) Dada una vista con semanas cargadas, cuando se abre, entonces se ve una tira con todas en orden (las 8 anteriores incluidas), cada una con su rango, la en curso con «Esta semana», la elegida marcada con borde y subrayado y a la vista; no existe el desplegable «Semana».
- [x] AC-137 (RN-44, RN-48) Dada la tira, cuando toca una ficha o, desde 640 px, usa «‹» y «›», entonces cambia la semana y la ficha elegida queda a la vista sin desplazar la página; con cambios sin guardar pide la confirmación actual y al cancelar se conservan; las flechas se deshabilitan en los extremos.
- [x] AC-138 (RN-45) Dadas semanas enviada, con borrador, sin registro, vencida y anteriores, cuando se miran las fichas, entonces cada una muestra el ícono y la palabra de su fila en RN-45; tras enviar, la ficha pasa a «Enviada» sin recargar; editar sin enviar no la cambia.
- [x] AC-139 (RN-46) Dada cada fila de la tabla de la franja, cuando esa semana está en pantalla, entonces se lee su texto exacto con su fondo, en hora de Lima; no hay además `Badge`, línea de plazo ni línea «Enviada el…», y recién enviada no muestra fecha hasta la lectura nueva.
- [x] AC-140 (RN-46, AC-94) Dada la vista propia con la semana siguiente sin enviar y otra en pantalla, cuando se mira la franja, entonces tiene una segunda fila «Falta enviar tu horario del <rango>…» con «Ver semana», que la abre; no está si la siguiente está enviada o en pantalla, ni en la vista de otro profesional, y no hay ningún aviso fuera de la franja.
- [x] AC-141 (RN-47) Dada una semana enviada sin cambios, cuando se ve el calendario, entonces los turnos son sólidos con ✓; dada una no enviada, o una enviada con cambios en pantalla, tienen borde punteado y no llevan ✓; al enviar pasan a sólidos y al descartar vuelven a sólidos. Vale también en solo lectura.
- [x] AC-142 (RN-45 a RN-47) Dado un lector de pantalla, cuando recorre la tira, la franja y los turnos, entonces oye el rango y el estado de cada ficha, el texto de la franja al cambiar de semana y «Enviado» o «Sin enviar» en cada turno; los íconos son decorativos.
- [ ] AC-143 (RN-44) Dado solo el teclado, cuando entra a la tira, mueve el foco entre fichas, elige una y usa «Ver semana» y, desde 640 px, las flechas de semana, entonces lo completa sin perder el foco y con el foco siempre visible.
- [ ] AC-144 Dado 360x800, 768, 1024 y 1366x650, en tema claro y oscuro, cuando abre la semana, entonces no hay desplazamiento horizontal de la página, fichas, «Ver semana» y las flechas (desde 640 px) miden al menos 44 px, ningún texto se corta, el texto tiene contraste de 4.5:1 y los íconos y bordes de estado 3:1, y en un turno de 40 minutos se leen sus horas.
- [ ] AC-145 (RN-48, RN-49) Dado 360x640 y 360x800, cuando abre «Mi horario», entonces sin desplazar se ven dos fichas completas, la franja, el calendario, el alcance y la acción principal; a 1366x650 se mantiene AC-86 (acción, cabecera de días y grilla de 07:00 a 13:00).
- [x] AC-146 (negativo) Dado el diff de la fase, no modifica `lib/`, `db/`, `app/`, `components/`, `package.json`, ni las acciones, servicios, schemas o tipos de `modules/availability/`; enviar, guardar borrador, «Editar semana» y el menú «⋯» se comportan como antes.
- [x] AC-147 Dado `docs/roadmap-psicologo.md`, cuando se revisa, entonces figura la 3G delante de la 3E y la 3F con su relación con esta; la 3B como commiteada (`3982c65`) con UAT reportada 8/8 PASS y su registro pendiente; y la regla transversal de 10 minutos entre citas menciona sus excepciones (sesiones grupales con igual inicio y duración; citas importadas del Excel, que se cargan y quedan marcadas).
- [ ] AC-148 (RN-48) Dado 360 px, cuando abre o cambia de semana, entonces no hay «‹» ni «›», la elegida y la siguiente se ven completas y asoma al menos 16 px de cada vecina que exista (en la última semana, la anterior y la elegida completas). Deslizar la tira no cambia la semana ni pide confirmación; tocar una ficha sí. Desde 640 px están las flechas como antes.
- [ ] AC-149 (RN-49) Dado 360x640 y 360x800, en lo propio sin enviar, sin segunda fila en la franja, cuando abre la pantalla y desliza en cualquier parte, entonces la página no se desplaza ni en vertical ni en horizontal; título, tira, franja y barra de acciones quedan quietos y solo se desplaza el calendario, con al menos 200 px de alto y su selector de día arriba. Vale también con densidad compacta, con las barras del navegador visibles y en un teléfono real (nada queda bajo el borde inferior ni se recarga al llegar arriba del calendario).
- [ ] AC-150 (RN-49) Dado 360x640 y 360x800 con «Profesional», franja con segunda fila, semana enviada en edición o alto menor, entonces todo sigue siendo alcanzable: la página no se desplaza, el calendario conserva al menos 200 px, lo que no cabe se alcanza desplazando el bloque de la pantalla y la barra de acciones sigue al pie sin tapar un turno enfocado. A 768, 1024 y 1366x650 la pantalla se comporta como antes del ajuste.
- [x] AC-151 Dado el teclado, cuando quien administra recorre la cabecera, entonces el foco pasa por «⋯» antes que por «Profesional», como se ven, y al elegir otro profesional el foco queda en el selector.
- [x] AC-152 (RN-50) Dado menos de 640 px y una semana intermedia sin cambios, cuando desliza sobre la franja o el calendario (vacío o sobre un turno sin seleccionar) hacia la izquierda, entonces se abre la semana siguiente, y hacia la derecha, la anterior; la ficha elegida queda a la vista en la tira y la página no se desplaza. Vale también en semanas de solo lectura.
- [ ] AC-153 (RN-50) Dado el dedo arrastrando, entonces franja y calendario lo acompañan y se lee la semana de destino; si suelta antes del umbral o vuelve atrás, todo regresa y la semana no cambia; en la primera y la última hay resistencia y su aviso. Con movimiento reducido (sistema o preferencia de la app) nada se desplaza ni se anima, se lee el destino y el cambio ocurre al soltar.
- [x] AC-154 (RN-50, negativo) Ningún deslizamiento crea, abre, mueve ni quita un turno. Desde un turno seleccionado o sus tiradores se arrastra o redimensiona sin cambiar de semana; un gesto más vertical que horizontal desplaza las horas; con dos dedos no cambia. Tocar en vacío sigue creando un turno.
- [x] AC-155 (RN-50, negativo) No cambian de semana: un gesto sobre la tira, la cabecera o la barra de acciones; uno que empieza a menos de 24 px de un borde lateral; con un guardado o envío en curso; con un diálogo o menú abierto; con ratón; ni desde 640 px.
- [x] AC-156 (RN-50) Dados cambios sin guardar, cuando desliza, entonces el contenido vuelve a su sitio y se abre «¿Cambiar de semana?»; «Cancelar» conserva semana, cambios y ficha elegida; «Cambiar de semana» abre la de destino.
- [ ] AC-157 (RN-50) Dado un teléfono Android real con navegación por gestos, a una mano: cambia de semana en ambos sentidos sobre el calendario sin turnos accidentales, desplaza las horas sin cambiar de semana, el gesto «atrás» desde cada borde sigue siendo del sistema, arrastra y redimensiona un turno seleccionado, y puede cambiar de semana sin deslizar tocando las fichas.

### Fase 3C: «Mi día»

Orientativos: la fase no se puede aprobar hasta que exista el contrato de citas. Se revisan entonces.

- [ ] AC-120 (RN-38) Dado un psicólogo, el menú muestra «Mi día» y «Mi horario» y no «Inicio»; a 360x800, `/dashboard` se titula «Mi día», sin desplazamiento horizontal, en el orden del diseño, y «Editar horario» lleva a `/dashboard/availability`.
- [ ] AC-121 (RN-38, negativo) Recepción, admin y superadmin, con o sin marca de psicólogo, ven el mismo Inicio y menú que antes; `user` ve el mensaje sin acceso y no se consultan citas ni semanas; un psicólogo no recibe citas de otro, tampoco cambiando la URL.
- [ ] AC-122 (RN-38) Dado un psicólogo con citas, ve destacada la actual o la próxima con hora, paciente, servicio y número de sesión, luego el resto de hoy con los huecos libres, y una fila por día de la semana con cantidad y rango; sin citas, lo dice.
- [ ] AC-123 (RN-38, RN-42, negativo) «Mi día» no escribe nada y ni la pantalla ni la respuesta del servidor incluyen diagnóstico, motivo de consulta, notas o cobros.
- [ ] AC-131 (RN-42) Dada la semana siguiente sin enviar, la franja muestra el texto y la acción de la tabla el viernes a las 00:00, 11:59, 12:00, 17:59 y 18:00 de Lima, también con el reloj del teléfono en otra zona; con borrador dice «Continuar y enviar»; vencido el plazo no tiene acción.
- [ ] AC-132 (RN-42, negativo) De lunes a jueves, o con la semana siguiente enviada o cargada por otro, no hay franja; cuando la hay, es una sola, no se puede cerrar y su enlace no envía nada.
- [ ] AC-133 (RN-42) Dado un viernes con el plazo abierto, desde «Mi día» se envía la semana habitual en 3 toques y el diálogo ofrece «Volver a Mi día», donde la franja ya no aparece.

### Fase 3E: ir a una fecha y aviso al salir

- [ ] AC-98 (RN-29) Dados cambios sin enviar o sin guardar, cuando intenta recargar o cerrar la pestaña, sigue un enlace de la app, cambia de profesional o de semana, recibe un aviso y al quedarse conserva los cambios; sin cambios, o tras enviar, guardar o descartar, no hay aviso.
- [ ] AC-118 (RN-37) Dado un psicólogo en lo propio, o recepción o admin con un profesional elegido, cuando elige una fecha de hasta 52 semanas atrás en «Ir a la fecha», ve la semana que la contiene en solo lectura con lo guardado o «Sin registro»; «‹» llega hasta la misma semana más antigua y la lista sigue mostrando 8 anteriores más la que está en pantalla.
- [ ] AC-119 (RN-37, negativo) Dada una fecha incompleta o fuera del rango, no cambia la semana; con cambios sin guardar pide confirmación y al quedarse se conservan; una semana anterior no se puede escribir, tampoco llamando a la acción.

### Fase 3F: punto en el menú

- [ ] AC-134 (RN-43) Dado un psicólogo, de viernes a domingo (Lima) y con la semana siguiente sin registro o en borrador, al cargar cualquier página del panel el menú muestra «Falta enviar» con un punto junto a «Mi horario», y el nombre accesible del enlace lo incluye; al enviar desaparece sin recargar.
- [ ] AC-135 (RN-43, negativo) De lunes a jueves, con la semana enviada o cargada, o para cualquier otro rol, no hay punto; de lunes a jueves y para otros roles no se consulta la base de datos.

### Fase 3D: día y modo edición

No aprobable hasta implementar la 3C.

- [ ] AC-124 (RN-39) Dada una semana enviada editable, al tocar un día en «Mi día» se abre «Mi horario» en esa semana y ese día, ya en edición y sin haber escrito nada.
- [ ] AC-125 (RN-39, negativo) Con una semana bloqueada o anterior, `edit=1` la deja en solo lectura; un `day` inválido se ignora; una semana no enviada abre como siempre.

### Fase 4: recepción solo consulta y ratificación

- [ ] AC-55 (RN-18, negativo) Dada recepción, cuando abre un profesional ajeno, entonces no ve «Partir de», enviar, borrador, editor ni ratificación, y una llamada directa a la acción con cualquier `intent` y cualquier semana se rechaza sin escribir.
- [ ] AC-56 (RN-18, negativo) Dada recepción consultando una semana en borrador o sin registro, entonces no recibe del servidor sus intervalos ni sugerencias; una enviada o confirmada se ve, con «No reservable» si no está confirmada.
- [ ] AC-57 (RN-18) Dados admin o superadmin, editan y envían por cualquiera, también fuera de plazo; el psicólogo y la recepción marcada editan solo lo propio en semanas abiertas; un id ajeno o un `user` se rechaza.
- [ ] AC-58 (RN-18) Dada recepción, ve «Disponibilidad» en el menú y puede abrirla; `user` y quien no tiene sesión no.
- [ ] AC-59 (RN-20) Dado un psicólogo con la semana siguiente enviada, cuando pulsa «Se mantiene» (un clic), entonces queda «Confirmada», existe un evento con quién, cuándo, semana, revisión e intervalos, y el contenido y su fecha de envío no cambian.
- [ ] AC-60 (RN-22) Dada la semana siguiente sin enviar con un horario sugerido o en borrador, cuando pulsa «Se mantiene», entonces queda enviada y confirmada en la misma operación, con su historial.
- [ ] AC-61 (RN-22) Dada esa semana, cuando pulsa «Hacer cambios», edita y pulsa «Confirmar con cambios», entonces quedan confirmados los intervalos nuevos; «Cancelar» restaura lo anterior sin escribir.
- [ ] AC-62 (RN-20, RN-21, negativo) Dado un horario enviado a una o varias semanas, guardado como borrador o solo sugerido, entonces ninguna figura «Confirmada» ni hay eventos de ratificación.
- [ ] AC-63 (RN-20, negativo) Dado lo cargado por administración, queda «Enviada»; admin o superadmin no tienen «Se mantiene» sobre otro, y la llamada directa o una inserción con `confirmed_by` distinto del profesional se rechaza.
- [ ] AC-64 (RN-21) Dada una semana confirmada, cuando su contenido cambia (por el profesional o por administración), entonces vuelve a «Enviada» y el evento anterior se conserva; enviar lo mismo la deja confirmada.
- [ ] AC-65 (RN-22) Dado el viernes previo a las 18:00:00 de Lima ya alcanzado, el profesional puede «Se mantiene» sobre lo enviado, pero no cambiarlo ni confirmar una semana sin enviar; a las 17:59:59 puede ambas cosas.
- [ ] AC-66 (RN-08, negativo) Dada una revisión que cambió desde que se cargó la pantalla, ratificar se rechaza con «El horario cambió mientras tanto. Recarga la página.» sin escribir; dos ratificaciones de la misma revisión dejan un solo evento.
- [ ] AC-67 (RN-22, negativo) Dada una semana pasada o posterior a la siguiente, no se ofrece ratificar y la acción lo rechaza.
- [ ] AC-68 Dada una base desechable con `0013`, cuando se aplica `0015`, entonces crea la tabla sin modificar datos, las semanas enviadas quedan sin ratificación y el down la revierte.
- [ ] AC-89 (RN-22, RN-26) Dada una semana propia por confirmar, la única acción con relleno principal es «Se mantiene», «Confirmar con cambios» o «Confirmar semana» según el caso, y los dos casos de la tabla de pasos de la fase se completan en 1 y 3 pasos.

### Fase 5: plantilla y enviar varias semanas

- [ ] AC-69 (RN-23) Dado un psicólogo, cuando pulsa «Guardar como plantilla», entonces «Mi plantilla» carga esos intervalos en cualquier semana y hay un registro con quién, cuándo, anterior y nuevo; guardar lo mismo no registra nada; enviar semanas no cambia la plantilla.
- [ ] AC-70 (RN-23) Dado un profesional sin plantilla guardada, «Mi plantilla» está deshabilitada aunque tenga semanas enviadas; una semana sin registro abre vacía.
- [ ] AC-71 (RN-18, RN-23, negativo) Dado un id ajeno o recepción, guardar la plantilla se rechaza sin escribir; si la plantilla cambió desde que se cargó, se rechaza con el mensaje de recarga.
- [ ] AC-72 (RN-24) Dada una semana abierta, «Solo esta semana», «4», «12» y «24 semanas» envían exactamente esa cantidad de semanas consecutivas desde la mostrada; ninguna queda confirmada por enviarse.
- [ ] AC-73 (RN-24) Dado «Hasta una fecha», envía desde la semana mostrada hasta la que contiene la fecha; una fecha anterior o más allá del tope no se puede confirmar y la acción rechaza más de 26 semanas o una fuera del horizonte.
- [ ] AC-74 (RN-24, RN-21) Dadas semanas destino con otro horario, el diálogo dice cuántas se reemplazan y cuántas dejan de estar confirmadas; «Cancelar» o `Escape` no envía.
- [ ] AC-75 (RN-07, RN-08, negativo) Dado que una de las semanas destino cambió, no se escribe ninguna.

### Fase 6: quién falta

- [ ] AC-17 (RN-11) Dada recepción o administración, cuando abre «Disponibilidad», entonces ve «Faltan n de m» para la semana siguiente y cada profesional con su estado, puede cambiar de semana y el enlace abre ese profesional y semana.
- [ ] AC-18 (negativo) Dado un psicólogo o un `user`, entonces no se consulta ni se muestra la lista.

### Fase 7: generar bloques

- [ ] AC-25 (RN-13) Dado 09:00 a 12:00, 50 minutos, lunes y miércoles, la vista previa muestra 09:00-09:50, 09:50-10:40 y 10:40-11:30, y al confirmar cada día los recibe sin guardar.
- [ ] AC-26 (RN-13, negativo) Dada una duración no positiva o mayor que el rango, rango invertido, superposición o más de 500 intervalos, no se agrega nada y se muestra el mensaje; sin días no se puede confirmar.

## Trazabilidad

| RN | Contrato o tabla | AC | Prueba |
|---|---|---|---|
| RN-01 | `scheduleSchema`, `saveWeeksSchema` | AC-01, AC-03 | schema, componente |
| RN-02 | `utils/weeks.ts` | AC-07, AC-131 | `utils/weeks.test.ts`, acción |
| RN-03 a RN-05 | ventana y `saveWeeksAction` | AC-02, AC-07, AC-08, AC-10 | `utils/weeks.test.ts`, acción |
| RN-06 | `status` | AC-06 | servicio, acción, componente |
| RN-07, RN-08 | escritura atómica, `revision` | AC-02, AC-09, AC-12, AC-83 | servicio, componente |
| RN-09 | `availability_week_changes` | AC-11 | servicio |
| RN-10 | `usual`, `previous` | AC-04, AC-05 | `utils/weeks.test.ts`, servicio, componente |
| RN-11 | `getSubmissionStatus` | AC-17, AC-18 | servicio, componentes, páginas |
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
| RN-24 | `saveWeeksSchema`, `AvailabilityView`, `SendDialog` | AC-72 a AC-75 | weeks, schema, vista, diálogo |
| RN-25 | `utils/calendar.ts` | AC-80, AC-81 | calendar, grilla, copia |
| RN-26 | `SendDialog`, `WeekCalendar`, vista | AC-82, AC-83, AC-86, AC-87, AC-89 a AC-94 | componentes y UAT |
| RN-27, RN-28 | `WeekState.submittedAt`, vista | AC-95 a AC-97, AC-105 | servicio, vista |
| RN-29 | `useLeaveGuard` | AC-98 | hook, vista |
| RN-30 | `BlockEditor`, `onOpen`, `useBlockDrag` | AC-99, AC-100, AC-127, AC-129 | editor, grilla, vista, UAT |
| RN-31, RN-32 | `diffSchedule`, `SendDialog`, `submitted_at` | AC-101 a AC-104, AC-109, AC-130 | calendar, diálogo, vista, servicio, UAT |
| RN-33 | `AvailabilityView`, `ToggleGroup` | AC-106, AC-108 a AC-110, AC-129, AC-130 | vista, diálogo, UAT |
| RN-34 | `DropdownMenu`, `fullDay` | AC-115 a AC-117 | vista, grilla |
| RN-35 | `AvailabilityView` | AC-111 | vista |
| RN-36 | `getPastWeeks`, `WeekState.past` | AC-112 a AC-114 | weeks, servicio, vista, acción existente |
| RN-37 | `getPastWeeks`, `AvailabilityView` | AC-118, AC-119 | weeks, servicio, vista |
| RN-38 | `app/dashboard`, `MyDayView`, `NAV_ITEMS`; contrato de citas por definir | AC-120 a AC-123 | por definir con el contrato |
| RN-39 | `?day`, `?edit`, `AvailabilityView`, `WeekCalendar` | AC-124, AC-125 | página, vista, grilla |
| RN-40 | variable CSS de la hora, `useBlockDrag` | AC-126 | grilla, UAT |
| RN-41 | `emptyHint` | AC-128 | vista, grilla |
| RN-42 | `getReminderWeek`, `MyDayView`, `SendDialog` | AC-123, AC-131 a AC-133 | componente, página, UAT |
| RN-43 | `getReminderWeek`, `isWeekSubmitted`, `AppSidebar` | AC-134, AC-135 | weeks, servicio, menú, acción, UAT |
| RN-44 | `WeekStrip` | AC-136, AC-137, AC-143 a AC-145 | tira, vista, UAT |
| RN-45 | `getWeekMark` | AC-138, AC-142 | `utils/weekStatus.test.ts`, tira |
| RN-46 | `getWeekBanner`, `getReminderText`, `WeekStatusBanner` | AC-139, AC-140, AC-142 | weekStatus, franja, vista |
| RN-47 | `WeekCalendar.sent` | AC-141, AC-142 | grilla, vista |
| RN-48 | `WeekStrip` | AC-145, AC-148 | tira, verificación visual |
| RN-49 | `AvailabilityView`, `WeekCalendar` | AC-149, AC-150 | vista, verificación visual, UAT |
| RN-50 | `useWeekSwipe`, `AvailabilityView`, `WeekCalendar` | AC-152 a AC-157 | hook, vista, grilla, teléfono real |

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
| AC-95, AC-104 | `services/availability.service.test.ts` | `submittedAt` en ISO si está enviada, `null` en borrador y sin registro |
| AC-112 a AC-114 | `utils/weeks.test.ts`, `services/availability.service.test.ts`, `components/AvailabilityView.test.tsx` | 8 lunes anteriores, cambio de año, domingo y medianoche UTC en Lima; anteriores bloqueadas también para staff, sin `usual` ni `previous`, semana en curso igual que antes, ventana escribible sin anteriores (la acción ya prueba el rechazo fuera de ventana) |
| AC-101 | `utils/calendar.test.ts` | iguales, agregado, quitado, modificado por solape, contiguos no emparejados, dos contra uno, cambio de día, orden |
| AC-101 a AC-103 | `components/SendDialog.test.tsx` | nunca enviada (`sent` nulo): siete días en orden, «Sin horario», sin rótulos de cambio, también con borrador; ya enviada, incluida una enviada vacía: solo cambios, sin cambios; los cuatro estados, una sola llamada, sin cierre al enviar, reintento tras error y tras una excepción de red |
| AC-108, AC-109 | `components/AvailabilityView.test.tsx`, `components/SendDialog.test.tsx` | preselección, 2, 3 y 4 semanas, bloqueadas excluidas, sin control con una sola o en solo lectura, reinicio al cambiar de semana, de profesional y al cerrar el resultado, mismas semanas en el resultado aunque llegue la lectura nueva, sin marcar cambios, semanas y reemplazos nombrados, semana vacía, cancelar y `Escape` sin llamada; las pruebas de AC-83 se adaptan sin debilitarlas |
| AC-111, AC-115 a AC-117 | `components/AvailabilityView.test.tsx`, `components/WeekCalendar.test.tsx` | flechas y extremos, lista, confirmación; cada ítem del menú, deshabilitados, menú por estado, «Deshacer», cada texto de origen propio y ajeno, `fullDay` por prop; las pruebas de «Partir de», borrador, 24 h y ayuda se adaptan sin debilitarlas |
| AC-99, AC-100, AC-127 | `components/BlockEditor.test.tsx`, `components/WeekCalendar.test.tsx`, `components/AvailabilityView.test.tsx` | aplicar, cancelar, `Escape`, cada mensaje, quitar, copiar deshabilitado con campos sin aplicar, foco en «Inicio» con teclado y en ningún campo con toque; `onOpen` por toque, clic y teclado, y no al crear, tras arrastrar ni en solo lectura; toques sucesivos con y sin selección, deshacer el último; tirador fuera del recuadro sobre vacío y sobre el vecino; movimiento de 6 px con dedo y con ratón. Las pruebas que esperan que el toque seleccione o solo deseleccione se reemplazan |
| AC-126, AC-128 | `components/WeekCalendar.test.tsx`, `components/AvailabilityView.test.tsx` | la misma hora con la columna medida a 48 y a 72 px por hora, con 24 horas y con la columna desplazada, para crear, mover y redimensionar; guía por origen de la semana, propia y ajena, y al crear, quitar y en solo lectura |
| AC-95 a AC-97, AC-102, AC-103, AC-105 | `components/AvailabilityView.test.tsx` | enviada editable y bloqueada, fecha en hora de Lima con reloj del navegador en otra zona, entrar, cancelar, descartar, barra propia y ajena, vuelta a solo lectura, sin fecha tras enviar o reenviar hasta la lectura nueva, error sin perder cambios |
| AC-98 (3E) | `hooks/useLeaveGuard.test.ts`, `components/AvailabilityView.test.tsx` | `beforeunload` con y sin cambios, clic en enlace interno, externo o con modificador, confirmar, cancelar, limpieza al desmontar, cambio de profesional |
| AC-118, AC-119 | `utils/weeks.test.ts`, `services/availability.service.test.ts`, `components/AvailabilityView.test.tsx` | 52 lunes y cambio de año, límites de `min` y `max`, mitad de semana, fuera de rango, incompleta, confirmación al cambiar, lista acotada más la elegida; las pruebas de 8 semanas pasan a 52 |
| AC-120 a AC-123, AC-131 a AC-133 | Por definir al desbloquear la 3C | se detallan con el contrato de citas |
| AC-134, AC-135 | `utils/weeks.test.ts`, `services/availability.service.test.ts`, `components/shared/AppSidebar.test.tsx`, `actions/availability.actions.test.ts`; carga por rol y día por UAT | jueves 23:59:59, viernes 00:00, domingo 23:59:59 y lunes 00:00 de Lima, cambio de año; sin registro, borrador y enviada; menú con y sin punto y nombre accesible; revalidación del layout |
| AC-124, AC-125 | `components/MyDayView.test.tsx`, `app/dashboard/availability/page.test.tsx`, `components/AvailabilityView.test.tsx`, `components/WeekCalendar.test.tsx` | `href` con `day` y `edit`, parámetros inválidos, bloqueada, no enviada, día inicial |
| AC-99, AC-100, AC-104, AC-106, AC-107, AC-110, AC-126, AC-127, AC-129, AC-130 | UAT manual a 360x800 y en teléfono real; revisión del diff (AC-107) | psicólogo como caso principal, en el teléfono: envío en 2 toques con una mano, toques seguidos sin zoom y «Deshacer», editor con «Aplicar», «Cancelar» y «Quitar», arrastre tras cerrar el editor, reenvío igual (misma fecha) y distinto (fecha nueva), borde inferior, selector de hora, envío en modo avión y reintento; recepción o administración una vez, en escritorio |

Fase 3G, con TDD (la prueba de cada AC se escribe y falla antes del código):

| AC | Prueba | Casos |
|---|---|---|
| AC-138, AC-139 | `utils/weekStatus.test.ts` | cada fila de RN-45 y de la tabla de la franja; borrador y sin registro; primera abierta y posteriores; 17:59 y 18:00 vía banderas; `submittedAt` nulo; hora de Lima; cambios sin enviar sobre borrador y enviada |
| AC-136, AC-137, AC-142, AC-143 | `components/WeekStrip.test.tsx` | orden, rango, palabra, «Esta semana», nombres accesibles, `aria-pressed`, pulsar la elegida no la quita, teclado, deshabilitada, `scrollLeft` al cambiar |
| AC-139, AC-140, AC-142 | `components/WeekStatusBanner.test.tsx` | cada tono, ícono decorativo, `aria-live`, con y sin segunda fila, «Ver semana», deshabilitado |
| AC-141, AC-142 | `components/WeekCalendar.test.tsx` | `sent` verdadero y falso, ✓, clase punteada, descripción accesible, solo lectura |
| AC-137 a AC-141, AC-146 | `components/AvailabilityView.test.tsx` | cambiar por ficha y flecha con confirmación, envío que actualiza ficha, franja y turnos, cambios y descarte, aviso en la franja en los casos de AC-94, sin `Badge` ni desplegable; las pruebas que usan el `Select` «Semana» o los `Badge` se adaptan sin debilitarlas |
| AC-143 a AC-145 | Verificación visual a 360x800 y 1366x650 (además 768 y 1024), claro y oscuro (jsdom no calcula diseño) | los cinco estados de ficha, semana anterior, vencida, teclado; capturas como evidencia. Lo no ejecutado se informa como NO EJECUTADO |
| AC-147 | revisión del diff | roadmap |
| AC-148 | `components/WeekStrip.test.tsx` | flechas con `max-sm:hidden`; `scrollLeft` alineado al inicio con el margen de `scroll-padding` y centrado sin él, al abrir y al cambiar; desplazar la tira no llama a `onChange`; se eligen fichas con teclado. Los casos actuales de flechas se conservan |
| AC-149, AC-150 | `components/AvailabilityView.test.tsx`, `components/WeekCalendar.test.tsx` (solo lo que jsdom comprueba: clases y estructura) | raíz a pantalla completa en celular, calendario en su propio contenedor con `overscroll-contain` y alto mínimo, barra de acciones fuera de él y sin margen inferior negativo, márgenes de desplazamiento del turno |
| AC-151 | `components/AvailabilityView.test.tsx` | orden en el DOM de «⋯» y «Profesional»; el selector es el mismo nodo tras cambiar de profesional |
| AC-145, AC-148 a AC-150 | Verificación visual a 360x640, 360x800 y escritorio (1366x650), además 768 y 1024, claro y oscuro | dos fichas y bordes asomando; página sin desplazamiento; calendario interno; franja con segunda fila; semana enviada en edición; «Profesional»; densidad compacta; teléfono real. Capturas como evidencia; lo no ejecutado, NO EJECUTADO |
| AC-152 a AC-155 | `hooks/useWeekSwipe.test.ts` (pointer events simulados, `innerWidth` y ancho de la zona sustituidos, tiempo controlado) | ambos sentidos; 24 % y 25 % del ancho; gesto rápido y lento; vuelta atrás; dirección en el límite 1,5; vertical; 23 y 24 px de cada borde; 639 y 640 px; `mouse`, `touch`, `pen`; segundo puntero; `pointercancel`; `disabled`; `data-swipe="off"`; evento desde un portal; extremos; clic anulado solo tras un gesto horizontal; no captura el puntero |
| AC-152 a AC-156 | `components/AvailabilityView.test.tsx`, `components/WeekCalendar.test.tsx` | cambio y ficha elegida; zona sin tira ni barra; confirmar y cancelar con cambios; envío en curso; texto de destino y de extremo; clases de movimiento reducido y `touch-action`; `data-swipe="off"` solo en el seleccionado; deslizar en vacío y sobre un turno no llama a `onChange` ni `onOpen`, y el siguiente toque sigue creando |
| AC-153, AC-157 | Teléfono Android real (jsdom no comprueba `touch-action`, desplazamiento ni gestos del sistema) | casos de AC-157; movimiento normal y reducido; con y sin barras del navegador. Lo no ejecutado, NO EJECUTADO |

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

La fase 3G (actual) no tiene archivos sensibles ni cambios de gobierno, como tampoco los tuvieron la 3 y la 3B ni los tendrán la 3E y la 3F (`lib/navigation.ts` y `app/dashboard/layout.tsx` no son rutas sensibles). Las citas en solo lectura pueden tocar `lib/roles.ts` o `db/` (con otro número que `0015`): se define al detallarlas. La fase 4 tocará la migración `0015`, `lib/roles.ts` y su prueba: se listarán aquí, uno por línea, cuando pase a ser la fase actual, para que aprobar la fase 3 no los habilite. Las fases 5 a 7 no tocan rutas sensibles.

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

- [x] T38 — Turnos de 40 y pasos de 20 · archivos: `utils/calendar.ts`, `utils/calendar.test.ts` · depende de: — · secuencial (base)
- [x] T39 — Barra del calendario (24 horas, ayuda, origen), cabecera de día compacta, líneas de 20 y copia «Lunes a sábado» · archivos: `components/WeekCalendar.tsx`, `components/WeekCalendar.test.tsx`, `components/CopyDialog.tsx`, `components/CopyDialog.test.tsx` · depende de: T38 · paralelo (con T41)
- [x] T41 — Diálogo de envío con confirmación · archivos: `components/SendDialog.tsx`, `components/SendDialog.test.tsx` · depende de: — · paralelo (con T39)
- [x] T42 — Cabecera, estado, plazo, aviso, «Partir de» segmentado y retiro de «Aplicar a» (aquí se verifica el build completo) · archivos: `components/AvailabilityView.tsx`, `components/AvailabilityView.test.tsx` · depende de: T39, T41 · secuencial

### Fase 3B
Camino feliz, ver, editar y confirmar (16 archivos)

- [x] T43 — Lectura: fecha de envío y semanas anteriores · archivos: `types/availability.types.ts`, `services/availability.service.ts`, `services/availability.service.test.ts`, `utils/weeks.ts`, `utils/weeks.test.ts` · depende de: — · paralelo (con T44, T48)
- [x] T48 — `diffSchedule` · archivos: `utils/calendar.ts`, `utils/calendar.test.ts` · depende de: — · paralelo (con T43, T44)
- [x] T44 — Calendario: toques, hora de 72 px en móvil con conversión medida, selector de día fijo, guía de semana vacía y sin barra (`fullDay` por prop); editor de turno en diálogo · archivos: `components/BlockEditor.tsx`, `components/BlockEditor.test.tsx`, `components/WeekCalendar.tsx`, `components/WeekCalendar.test.tsx`, `hooks/useBlockDrag.ts` · depende de: — · paralelo (con T43, T48)
- [x] T45 — Diálogo de envío solo de validación (resumen de la semana o cambios, «Confirmar», resultado, error y reintento) · archivos: `components/SendDialog.tsx`, `components/SendDialog.test.tsx` · depende de: T43, T48 · paralelo (con T44)
- [x] T47 — Vista: flechas y lista, menú «⋯» y ayuda, línea de origen, barra inferior con alcance y «Deshacer», semanas anteriores, lectura y edición de la enviada (aquí se verifica el build completo) · archivos: `components/AvailabilityView.tsx`, `components/AvailabilityView.test.tsx` · depende de: T43, T44, T45 · secuencial

### Fase 3G
Estado visible por semana (13 archivos; `docs/` va desde la raíz)

- [x] T58 — Estados, textos de ficha y de franja · archivos: `utils/weekStatus.ts`, `utils/weekStatus.test.ts` · depende de: — · secuencial (base)
- [x] T59 — Tira y franja · archivos: `components/WeekStrip.tsx`, `components/WeekStrip.test.tsx`, `components/WeekStatusBanner.tsx`, `components/WeekStatusBanner.test.tsx` · depende de: T58 · paralelo (con T60, T62)
- [x] T60 — Turnos sólidos o punteados · archivos: `components/WeekCalendar.tsx`, `components/WeekCalendar.test.tsx` · depende de: — · paralelo (con T58, T59, T62)
- [x] T61 — Componer en la vista y retirar el desplegable, las etiquetas y las líneas sueltas · archivos: `components/AvailabilityView.tsx`, `components/AvailabilityView.test.tsx` · depende de: T58, T59, T60 · secuencial
- [x] T62 — Roadmap: 3G delante de 3E y 3F, y estado de la 3B · archivos: `docs/roadmap-psicologo.md` · depende de: — · paralelo (con T58 a T61)

Ajuste de la 3G, sobre el código de T58 a T61 (mismos archivos; con TDD). La fase suma 8 tareas: la sesión de ajuste ejecuta solo T63, T64 y T65.

- [x] T63 — Tira sin flechas en celular, con dos fichas completas y las vecinas asomando (AC-148) · archivos: `components/WeekStrip.tsx`, `components/WeekStrip.test.tsx` · depende de: T59 · paralelo (con T64)
- [x] T64 — Pantalla completa en celular, orden de foco de «⋯» y «Profesional», y roadmap (AC-145, AC-147, AC-149 a AC-151); verificación visual a 360x640, 360x800 y escritorio, con T63 ya integrada · archivos: `components/AvailabilityView.tsx`, `components/AvailabilityView.test.tsx`, `components/WeekCalendar.tsx`, `components/WeekCalendar.test.tsx`, `docs/roadmap-psicologo.md` (desde la raíz) · depende de: T60, T61, T62 · paralelo (con T63)
- [x] T65 — Deslizar para cambiar de semana en celular (RN-50, AC-152 a AC-157), con TDD y verificación en un teléfono real; repite AC-42, AC-127 y AC-149 · archivos: `hooks/useWeekSwipe.ts`, `hooks/useWeekSwipe.test.ts`, `components/AvailabilityView.tsx`, `components/AvailabilityView.test.tsx`, `components/WeekCalendar.tsx`, `components/WeekCalendar.test.tsx` · depende de: T63, T64 · secuencial

### Fase 3E
Ir a una fecha y aviso al salir (7 archivos)

- [ ] T46 — Aviso al salir · archivos: `hooks/useLeaveGuard.ts`, `hooks/useLeaveGuard.test.ts` · depende de: fase 3B · paralelo (con T49)
- [ ] T49 — Un año de semanas anteriores · archivos: `utils/weeks.ts`, `utils/weeks.test.ts`, `services/availability.service.test.ts` · depende de: fase 3B · paralelo (con T46)
- [ ] T50 — Vista: «Ir a la fecha», lista acotada y aviso al salir · archivos: `components/AvailabilityView.tsx`, `components/AvailabilityView.test.tsx` · depende de: T46, T49 · secuencial

### Fase 3F
Punto «Falta enviar» en el menú (10 archivos; `app/` y `components/shared/` van desde la raíz)

- [ ] T55 — Punto en el menú · archivos: `components/shared/AppSidebar.tsx`, `components/shared/AppSidebar.test.tsx` · depende de: fase 3B · secuencial (base)
- [ ] T56 — Semana por recordar y consulta de envío · archivos: `utils/weeks.ts`, `utils/weeks.test.ts`, `services/availability.service.ts`, `services/availability.service.test.ts`, `server.ts` · depende de: T55 · secuencial
- [ ] T57 — Layout y revalidación (aquí se verifica el build completo) · archivos: `app/dashboard/layout.tsx`, `actions/availability.actions.ts`, `actions/availability.actions.test.ts` · depende de: T55, T56 · secuencial

### Fase 3C
«Mi día». NO APROBABLE: sin tareas hasta que las citas en solo lectura estén detalladas e integradas. Previsión: 10 archivos (ver el diseño).

### Fase 3D
Abrir el día en modo edición (8 archivos). NO APROBABLE hasta implementar la 3C; tareas orientativas.

- [ ] T53 — `?day` y `?edit` hasta la vista y la grilla · archivos: `app/dashboard/availability/page.tsx`, `app/dashboard/availability/page.test.tsx`, `components/AvailabilityView.tsx`, `components/AvailabilityView.test.tsx`, `components/WeekCalendar.tsx`, `components/WeekCalendar.test.tsx` (`app/` va desde la raíz) · depende de: fase 3C · secuencial
- [ ] T54 — Enlaces de «Mi día» con día y edición · archivos: `components/MyDayView.tsx`, `components/MyDayView.test.tsx` · depende de: fase 3C · paralelo (con T53)

### Fase 4
Recepción solo consulta y ratificación (16 archivos)

- [ ] T24 — Permisos y menú · archivos: `lib/roles.ts`, `lib/roles.test.ts`, `lib/navigation.ts`, `lib/navigation.test.ts` · depende de: — · secuencial (base)
- [ ] T25 — Migración de ratificaciones · archivos: `db/migrations/0015_availability_confirmations.sql` · depende de: — · paralelo (con T26)
- [ ] T26 — Schema, tipos, lectura por acceso y ratificación atómica · archivos: `schemas/availability.schema.ts`, `schemas/availability.schema.test.ts`, `types/availability.types.ts`, `services/availability.service.ts`, `services/availability.service.test.ts` · depende de: T24 · paralelo (con T25)
- [ ] T27 — Acción: acceso por registro y `confirm` · archivos: `actions/availability.actions.ts`, `actions/availability.actions.test.ts` · depende de: T24, T26 · secuencial
- [ ] T28 — Ruta y vista: solo lectura de recepción, estados y «Se mantiene» / «Hacer cambios» · archivos: `app/dashboard/availability/page.tsx`, `app/dashboard/availability/page.test.tsx`, `components/AvailabilityView.tsx`, `components/AvailabilityView.test.tsx` · depende de: T25, T27 · secuencial

### Fase 5
Plantilla y enviar varias semanas (13 archivos)

- [ ] T29 — Horizonte, semanas destino, schema y retiro del habitual deducido · archivos: `utils/weeks.ts`, `utils/weeks.test.ts`, `schemas/availability.schema.ts`, `schemas/availability.schema.test.ts` · depende de: — · secuencial (base)
- [ ] T30 — Plantilla con historial · archivos: `services/availability.service.ts`, `services/availability.service.test.ts`, `types/availability.types.ts` · depende de: T29 · paralelo (con T32)
- [ ] T31 — Acción de plantilla y horizonte · archivos: `actions/availability.actions.ts`, `actions/availability.actions.test.ts` · depende de: T30 · paralelo (con T32)
- [ ] T32 — Diálogo de envío: valida solo las semanas elegidas (hasta 26) y cuenta reemplazos y confirmadas · archivos: `components/SendDialog.tsx`, `components/SendDialog.test.tsx` · depende de: T29 · paralelo (con T30, T31)
- [ ] T33 — Integrar plantilla y control de alcance con horizonte · archivos: `components/AvailabilityView.tsx`, `components/AvailabilityView.test.tsx` · depende de: T31, T32 · secuencial

### Fase 6
Quién falta (posterior; 8 archivos)

- [ ] T7 — Estado de envíos por semana · archivos: `services/availability.service.ts`, `services/availability.service.test.ts`, `server.ts` · depende de: — · paralelo (con T9)
- [ ] T9 — Lista de quién falta · archivos: `components/SubmissionStatusList.tsx`, `components/SubmissionStatusList.test.tsx` · depende de: — · paralelo (con T7)
- [ ] T10 — Integrar en «Disponibilidad» · archivos: `index.ts`, `app/dashboard/availability/page.tsx`, `app/dashboard/availability/page.test.tsx` · depende de: T7, T9 · secuencial

### Fase 7
Generar bloques (posterior; 6 archivos; candidata a retirarse, sin decidir)

- [ ] T11 — Lógica de bloques · archivos: `utils/generateBlocks.ts`, `utils/generateBlocks.test.ts` · depende de: — · secuencial (base)
- [ ] T14 — Diálogo de bloques · archivos: `components/GenerateBlocksDialog.tsx`, `components/GenerateBlocksDialog.test.tsx` · depende de: T11 · secuencial
- [ ] T15 — Integrar el generador · archivos: `components/AvailabilityView.tsx`, `components/AvailabilityView.test.tsx` · depende de: T14 · secuencial

## Preguntas abiertas

Las preguntas 1 a 16 quedaron resueltas con su valor propuesto al aprobarse e implementarse las fases 1 y 2, salvo lo que esta revisión sustituye; 17, 18 y 37 están retiradas y sus números no se reutilizan. Resueltas por el usuario al validar el diseño: 35 («Repetir <n> semanas»), 38 (8 semanas anteriores) y 42 («Mi día» no sale sin citas). Ninguna pregunta de otras fases bloquea la 3B, tampoco las de citas (49 a 59). Si se aprueba la spec sin cambios, vale el valor propuesto en las preguntas de la fase aprobada; aprobar la 3B no decide las demás.

19. (Fase 5) ¿Sirve un tope de 26 semanas (unos seis meses) para enviar? Propuesto: sí.
20. (Fase 4) Si vence el viernes 18:00 sin ratificar, ¿puede el psicólogo ratificar después sin cambios (también lo cargado por administración)? Propuesto: sí (RN-22); si no, esa semana nunca sería reservable.
21. (Fase 4) ¿«Enviar» la semana siguiente deja pendiente confirmarla? Propuesto: sí (RN-20); la acción principal de esa semana es confirmar.
22. (Fase 4) ¿Se ratifica solo la semana en curso y la siguiente, no más adelante? Propuesto: sí.
23. (Fase 3) ¿A qué hora termina la mañana y empieza la tarde? Propuesto (supuesto): 13:00 y 15:00 (RN-25).
24. (Fase 5) Al enviar varias semanas, ¿se reemplazan también las confirmadas, con aviso? Propuesto: sí. Alternativa: saltarlas.
25. (Fase 4) ¿Recepción no debe ver borradores? Propuesto: no los ve (RN-18).
26. (Fase 5) ¿Administración puede editar la plantilla de un psicólogo? Propuesto: sí; no habilita reserva.
27. (Fase 4) La recepción marcada como psicólogo pierde la carga propia fuera de plazo. Propuesto: correcto.
28. (Fase 3) Sin «Aplicar a» ya no se pueden elegir semanas salteadas: solo la mostrada o las consecutivas desde ella. ¿Sirve? Propuesto: sí; una semana distinta se envía aparte.
29. (Fase 3) «Calendario sin desplazar» en 1366x768: a 48 px por hora, 07:00 a 21:00 no entra. ¿Basta con ver la mañana (07:00 a 13:00) sin desplazar? Propuesto: sí. Alternativa: comprimir la hora hasta que entre todo, con turnos de 40 minutos muy chicos para arrastrar.
30. (Fase 3) En el aviso de la semana siguiente con plazo vencido, ¿sirve «Falta enviar tu horario del <rango>. El plazo venció. Pide a recepción que lo cargue.»? Propuesto: sí.

31. (Fase 3B) ¿«Cancelar» con cambios pide confirmación antes de descartar? Propuesto: sí (RN-28).
32. (Fase 3B) El editor pasa de aplicar al escribir a «Aplicar» y «Cancelar». ¿Sirve? Propuesto: sí (RN-30).
33. (Fase 3E) El botón «Atrás» del navegador no muestra el aviso de cambios sin enviar. ¿Se acepta? Propuesto: sí.
34. (Fase 3B) ¿El modo solo lectura con «Editar semana» aplica solo a las semanas enviadas y no a los borradores? Propuesto: sí (RN-27).
36. (Fase 3B) Copiar la semana anterior pasa a 4 pasos porque está en el menú. ¿Se acepta? Propuesto: sí.
39. (Fase 3B) En una semana anterior sin registro, ¿sirve «Sin registro» y «No hay horario registrado para esta semana.», sin mostrar el habitual? Propuesto: sí (RN-36).
40. (Fase 3E) El aviso al salir queda fuera de la 3B por tamaño; hasta la 3E solo cambiar de semana avisa, como hoy. ¿Se acepta? Propuesto: sí.
41. (Fase 3E) ¿La lista de semanas sigue mostrando solo 8 anteriores y lo más antiguo se alcanza con «Ir a la fecha» o «‹»? Propuesto: sí (RN-37).
43. (Fase 3D) ¿Sirve que la 3C abra solo la semana y que día y modo edición directos lleguen en la 3D? Propuesto: sí, por tamaño.
44. (Fase de solicitudes) ¿El psicólogo solo solicita cambiar, reprogramar o agendar una cita y recepción lo ejecuta, tras coordinar con el paciente y verificar el pago cuando corresponda? Propuesto (supuesto): sí. Alternativa: el psicólogo lo ejecuta directamente.
45. (Fase 4; **bloquea su aprobación**, sin decidir) RN-21 y RN-22 solo permiten reservar en semanas confirmadas, que son la actual y la siguiente, pero DEC-26 confirma todas las sesiones del paquete al contratar. ¿Sobre qué se reserva? Propuesta por confirmar: sobre lo enviado por el propio psicólogo, y que la confirmación semanal detecte los cambios que afecten citas.
46. (Fase 3C) El aviso de la semana siguiente dentro de «Mi horario» (fase 3, AC-94) aparece cualquier día al mirar otra semana, mientras que el recordatorio acordado es solo el viernes. ¿Se limita también a los días de la franja? Propuesto: sí, en la 3C; la 3B lo conserva como está.
47. (Fase 3C) Si el plazo venció y nadie cargó la semana, el lunes esa semana ya es la actual. «Hasta que se cargue» pide seguir avisando; «de lunes a jueves no aparece», no. ¿Cuál vale? Propuesto: la franja termina el domingo (RN-42), y el punto del menú (3F), igual.
48. (Fase 7) ¿Se retira «Generar bloques»? Sin decidir.

De las citas en solo lectura. Las 49 a 56 se responden antes de detallar la fase; lo marcado como propuesto no está decidido.

49. (Citas) ¿Con qué permiso lee el psicólogo sus citas? Propuesto: reutilizar `agenda:read-own`, que ya tienen el psicólogo y el personal marcado como psicólogo.
50. (Citas) ¿Cuánto dura una cita, si `package_sessions` no lo dice? Sin decidir; define qué espacio se bloquea.
51. (Citas) ¿Cómo se registran los participantes de una sesión grupal, de pareja o de familia? Sin decidir.
52. (Citas) ¿Cómo se numera «Sesión 5 de 8»: qué estados cuentan, y qué se muestra en recuperaciones, reprogramaciones y paquetes sin total? Sin decidir.
53. (Citas) ¿Qué pasa con las citas sin psicólogo, fecha u hora? Propuesto: no se muestran al psicólogo; recepción y administración las ven en una lista por corregir. Falta decidir en qué fase va esa lista; cada corrección debe registrar quién, cuándo, valor anterior y nuevo.
54. (Citas) ¿Cuál es la fecha de corte del Excel? Debe fijarse antes de publicar esta entrega, porque reimportar no actualiza lo ya cargado. Sin decidir.
55. (Citas) ¿Qué se hace con los cruces importados, que harían fallar una restricción de superposición? Propuesto: revisarlos y corregirlos antes de crearla, con excepción para sesión grupal, de pareja y familia.
56. (Citas) ¿Qué estados se muestran y cuáles bloquean el espacio? Sin decidir.
57. (Antes de honorarios) ¿Cómo se evita que borrar una cuenta deje sesiones sin psicólogo? Propuesto: revocar la cuenta en vez de borrarla, o conservar un vínculo estable.
58. (Citas; decisión del usuario pendiente) El personal que además es psicólogo tiene `patients:manage` y vería las notas de las sesiones en Pacientes, aunque «Mi horario» y «Mi día» no las envíen. ¿Se acepta? Sin decidir.
59. (Citas) ¿Qué número lleva su migración, si la necesita? `0015` está reservada para la fase 4. Propuesto: el siguiente libre al implementarla, hoy `0016`, comprobándolo en todas las ramas en curso.

De la fase 3G. Si se aprueba sin cambios, vale lo propuesto.

60. (3G) ¿Cuándo dice «Falta enviar» y cuándo «Sin armar»? Propuesto: «Falta enviar» si tiene borrador o es la semana del próximo plazo; «Sin armar» (franja gris) para las posteriores sin registro, aunque se vea el horario habitual precargado (RN-45).
61. (3G) Además de «Enviada», «Falta enviar» y «Sin armar», las fichas usan «Plazo vencido», «Borrador» (solo anteriores) y «Sin registro». La vencida y bloqueada usa franja roja, no ámbar. ¿Sirve? Propuesto: sí.
62. (3G) La ficha puede quedar fuera de la vista: ¿se conserva el aviso de la semana siguiente con «Ver semana» como segunda fila de la franja? Propuesto: sí (RN-46).
63. (3G) En una enviada con cambios sin enviar, ¿todos los turnos pasan a punteados? Propuesto: sí; no se marca cuál cambió (el detalle ya está en el diálogo de envío).

Del ajuste de la 3G (interpretaciones a confirmar; si se aprueba sin cambios, vale lo propuesto).

64. (3G) «Sin scroll, como una app de Android» se interpreta así: la página no se desplaza, pero el calendario sí se desplaza por dentro, porque las horas del día no caben a la vez; y en pantallas muy bajas o con varias filas a la vez, el bloque de la pantalla se desplaza por dentro para que el calendario no baje de 200 px. ¿Sirve? Propuesto: sí (RN-49).
65. (3G) Resuelta por el usuario: en celular se desliza la pantalla para cambiar de semana (RN-50). La tira sigue desplazándose sin cambiar la semana (RN-48).
66. (3G) La pantalla completa y el deslizamiento son solo por debajo de 640 px de ancho; un teléfono apaisado más ancho se comporta como escritorio. ¿Sirve? Propuesto: sí.
67. (3G) Mientras se arrastra, se mueve la semana actual y el hueco solo nombra la de destino; su calendario entra al soltar. ¿Basta? Propuesto: sí. Alternativa: ver las dos semanas a la vez, como un carrusel, con bastante más trabajo y riesgo para el arrastre de turnos.

Notas de vigencia (no cambian el alcance; donde difieran de las preguntas 50, 51, 54 y 59 o del texto de la fase de citas, valen estas, según `docs/roadmap-psicologo.md`, decisiones del 2026-12-30):

- Fecha de corte (pregunta 54): el Excel se copia una sola vez y ese día es el corte; desde entonces todo se hace en la app. Falta fijar el día.
- Duración y participantes (preguntas 50 y 51): los define y construye `patients-history`, no horarios; si necesita migración usa `0017`. Las `0015` y `0016` son de horarios.

## Definition of Done

AC de la fase con evidencia en el veredicto del reviewer; lo no ejecutado de la matriz figura como NO EJECUTADO con su motivo.
