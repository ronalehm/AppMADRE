# Pacientes activos: paquete y cronograma

- Módulo: patients
- Estado: aprobado
- ID: SPEC-patients-history
- Riesgo: alto (datos personales y de salud de menores, esquema y migración, escritura en la base real)
- Ruta: SDD-ADVANCED (disparadores: datos personales y de salud, esquema y migración)
- Fase actual: Fase 2B
- Depende de: `docs/specs/patients-identification.md` (INC-02, integrado en `main`)

## Objetivo

Registrar en la base de datos los pacientes activos de la matriz de Excel (27, ya cargados) y que recepción vea, por cada uno, el servicio contratado, la cantidad de sesiones y su cronograma con el detalle; y que desde ahí cree y edite paquetes y citas, sin volver al Excel.

**Estado al 31/12/2026:** la Fase 2 está entregada e integrada en `main` (`9c5e70a`, PR #23) y la carga única del Excel ya se hizo en producción, antes de las Fases 2B a 2D: 27 pacientes, 56 paquetes y 957 sesiones (`docs/evidence/environment.md`, «Carga única del Excel en producción»; no verificado en la base por un agente).

Decisiones del usuario sobre lo que cambia con la carga:

- "La carga ya se hizo, antes de la 2B-2D. Son 27: quien no tiene información, o es errónea, se considera inactivo y no se carga."
- "Hasta la 2C los cambios se anotan en el Excel y se pasan a mano."
- "Mínimo 10 minutos entre citas del mismo profesional, sin sumarlos a duration_minutes. Excepción: misma sesión grupal (is_group, igual inicio y duración). Las del Excel que no cumplan se marcan, no se bloquean." (RN-44; Fases 2C y 2D)
- "Con attended o missed, Pacientes no cambia la cita sin anular antes la confirmación. Excepción aceptada por horarios: completar datos vacíos en citas importadas." (RN-38; Fase 2C)
- "Citas cargadas con nombre del psicólogo y professional_id vacío; 236 sin psicólogo. Falta vincularlas a cuentas reales, con historial." (RN-45; Fase 2C y pregunta 22)
- "3 sugerencias técnicas pospuestas: ver patients-history-uat.md." (Fase 2B, T27)

Pedido del usuario: "por cada paciente se ve el servicio contratado, la cantidad de sesiones y si tiene cronograma y este cronograma se puede hacer clic y ver en detalle".

Decisiones del usuario (2026-12-30): primera entrega = los 28 activos completos; la fecha de nacimiento queda opcional en los importados; un paciente puede llevar paquetes en paralelo (dos terapias) y se muestran todos los que están en curso, cada uno con sus sesiones usadas / total. (El 28 lo sustituye la carga de 27, ver arriba.)

La Fase 1 se aprobó con datos inventados. El análisis del Excel real mostró que sus reglas no alcanzan, y la Fase 1B las ajusta antes de cargar nada. Sustituye "el vigente es el último" de la versión aprobada (RN-06, RN-09, AC-09).

Pedido del usuario (2026-12-30): "preparar la Fase 2 de patients-history: ver, crear y editar paquetes y citas en la app. El Excel se copia una sola vez y después todo se hace en la app." Se entrega en cuatro fases: 2 (ver, entregada), 2B (paquetes, la actual), 2C (citas y duración) y 2D (participantes, sesión grupal e importador).

### Reparto con horarios (decisión del usuario, 2026-12-30)

| | Pacientes (esta spec) | Horarios |
|---|---|---|
| Alcance | Ver, crear y editar paquetes y citas desde recepción; duración y participantes de la cita | Citas en «Mi horario» y «Mi día», solicitudes de cambio, marcar y confirmar asistencia |
| Migraciones | `0017` | `0015` y `0016` |

Todo cambio de esquema sobre `package_sessions` se avisa a la otra sesión antes de escribirlo. El orden previsto (construir ambas partes y después copiar el Excel) quedó sustituido: la carga se hizo primero, por orden del usuario (RN-28). Las solicitudes de cambio siguen para después (`docs/roadmap-psicologo.md`, rama de horarios).

### Reglas sustituidas por el pedido del 2026-12-30

| Antes | Ahora |
|---|---|
| "No incluye: marcar asistencia o editar sesiones" | Las citas se crean y editan en la Fase 2C (RN-33); la asistencia se marca y confirma en la app, pero la construye horarios (RN-38) |
| RN-13 y AC-10: sesiones de solo lectura, asistencia en el Excel | Solo lectura hasta la Fase 2C; hasta entonces los cambios se anotan en el Excel y se pasan a mano (RN-28). Se mantiene que el `status` importado no equivale a asistencia confirmada |
| Preguntas 2 y 5: asistencia en el Excel y fecha de corte sin decidir | La carga única ya se hizo (RN-28); no hay reimportación. El paso de lo anotado después está en las preguntas 24 y 25 |
| RN-05: un paquete nuevo del Excel se agrega a un paciente ya cargado | No se vuelve a ejecutar `--apply`; desde la Fase 2D el importador además omite entero a un paciente ya cargado (RN-29) |
| RN-06: definición de "en curso" | Sigue igual para lo importado; RN-37 la completa para los paquetes creados en la app |
| RN-17: la app no escribe en `package_sessions` | Esta spec crea y edita filas; sigue sin haber tabla de citas paralela |
| RN-17: duración y participantes los diseña horarios | Los define esta spec, en la 0017 (RN-41 a RN-43); horarios los lee |

Los AC de las Fases 1 y 1B no cambian: describen lo entregado entonces.

Esta spec sustituye, solo para los pacientes importados, dos puntos de SPEC-patients: "no incluye importar la matriz histórica" y la obligatoriedad de la fecha de nacimiento (RN-05). La spec anterior no se edita.

## Alcance y reglas

- Incluye:
  - Fase 1: tablas de paquete, sesiones y cambios; fecha de nacimiento opcional; terapeuta vinculado a su cuenta y hora normalizada; importador con simulación y advertencias.
  - Fase 1B: ajuste del importador al Excel real (RN-18 a RN-27), sin cambios de esquema ni de pantalla.
  - Fase 2 (ver): columnas Paquete, Sesiones y Cronograma en "Pacientes"; diálogo de cronograma en solo lectura; completar la fecha de nacimiento desde la ficha.
  - Fase 2B (paquetes, la actual): crear y editar paquetes en la app, y las 3 sugerencias técnicas pospuestas de la Fase 2. No crea ni edita citas: las reglas de 10 minutos (RN-44), asistencia confirmada (RN-38) y vínculo del psicólogo (RN-45) no se implementan aquí.
  - Fase 2C (citas): migración 0017; crear y editar citas con su duración; cruces por solape, margen de 10 minutos y marca de las importadas que no lo cumplen; protección de las citas con asistencia confirmada; vincular el psicólogo cita por cita.
  - Fase 2D (participantes): citas de pareja o familia con varios pacientes y sesión grupal, con su excepción al margen; el importador deja de tocar pacientes ya cargados.
- No incluye: marcar, confirmar o corregir asistencia y solicitudes de cambio (horarios); módulo de pagos, precios, importes, medios ni cuotas (las columnas I en adelante de cada cronograma se excluyen a propósito, RN-20; la app solo guarda la confirmación de RN-31); apoderado, celular o correo (INC-07); borrar o anular paquetes o citas (pregunta 14); series de citas (pregunta 19); duración por servicio (#7); pantalla para consultar el historial; contraste con el horario del psicólogo (pregunta 20); importar pacientes inactivos; corregir el Excel desde el importador; pantalla de agenda.

Reglas:

- RN-01: se importan solo las filas `ACTIVO` de la hoja `BASE`; el cronograma de cada una es la hoja a la que apunta su enlace. Regla del usuario aplicada en la carga: quien no tiene información, o la tiene errónea, se considera inactivo y no se carga (por eso son 27 y no 28).
- RN-02: el alta desde la aplicación sigue exigiendo fecha de nacimiento. Solo un paciente importado puede no tenerla; se muestra "Por completar" y no se calcula edad ni clasificación.
- RN-03: nombres, apellidos, documento, terapeuta (`professional_id`) y horas dudosas salen de un archivo de revisión que el usuario confirma antes de cargar. Nada se adivina en la carga.
- RN-04: si el documento ya existe, se reutiliza la persona sin modificar sus datos.
- RN-05: repetir la importación no duplica. Todo cambio sobre datos ya cargados queda en `patient_changes` con quién, cuándo, antes y después.
- RN-06: cada bloque de una hoja es un paquete; lo abre un título ("PAQUETE DE N SESIONES", "POR SESIÓN", RN-19) o un encabezado con numeración reiniciada (RN-18). **En curso** = paquete con al menos una sesión `pending`. Si ningún paquete del paciente la tiene, cuenta como en curso solo el último (el de más abajo en la hoja, que se carga después: orden por `created_at`). Puede haber varios en curso a la vez. Límites:
  - Una fila numerada sin fecha cuenta como pendiente: un paquete terminado con filas sobrantes sin llenar sigue en curso hasta corregir el Excel. La simulación cuenta las pendientes sin fecha por paquete (RN-24). Medido hoy: 26 filas sin fecha, hora ni estado en 2 paquetes, ambos el último de su hoja; un solo activo queda con 2 paquetes en curso.
  - Un paquete con sesiones contratadas que aún no tienen fila en la hoja no figura en curso si ninguna de sus filas está pendiente, salvo que sea el último.
- RN-07: estado de sesión, comparado sin distinguir mayúsculas, tildes ni espacios sobrantes: ASISTIO, ASITIO = asistió; INASISTENCIA, FALTO (también FALTÓ) = faltó; REPROGRAMADO = reprogramada; RECUPERO = recuperación; ADELANTO = adelanto; vacío = pendiente. Cualquier otro valor bloquea la carga hasta corregirlo.
- RN-08: el tipo de terapia se guarda como texto normalizado, sin vincularlo al catálogo.
- RN-09: "Sesiones" muestra usadas / total de cada paquete en curso, por separado y sin sumarlos. Usadas = asistió + faltó, porque el flujo B08 dice que "No asistió" consume la sesión (`docs/handoff/02_Flujos_detallados.md`: `C -->|No asistió| F[Consumir sesión administrativamente]` y fila `No asistió / aviso tardío | 1 sesión administrativa`). Reprogramada y pendiente no cuentan; recuperación y adelanto, según la propuesta de las preguntas 1 y 3. Es una cuenta administrativa del paquete: que una sesión se consuma no implica que se pague al psicólogo.
- RN-10: el importador simula por defecto; escribe solo con `--apply`. La salida en consola no incluye nombres, documentos ni el código de la columna A de `BASE`, que contiene el documento. El importador no usa ese código ni lo copia a `review.json` o `report.json`.
- RN-11: no se versionan `/docs/matriz.xlsx` (ni su temporal `/docs/~$matriz.xlsx`) ni la carpeta `/scripts/patients-import/data/`, donde viven `extracted.json` y `review.json`. Las reglas de `.gitignore` entran antes de crear el extractor (T1).
- RN-12: en la pantalla de Pacientes, ver el paquete y el cronograma, completar la fecha y crear o editar paquetes y citas exige `patients:manage`, verificado en el servidor en cada llamada. Que el psicólogo lea sus propias citas (`professional_id` = su cuenta) lo define la spec de horarios (`availability-weekly-submission`), incluido qué permiso se usa, verificado en el servidor; esta spec no lo implementa ni lo prohíbe.
- RN-13: en la Fase 2 las sesiones son de solo lectura. **Sustituida (pedido del 2026-12-30)** desde la Fase 2C por RN-33; la asistencia la registra horarios (RN-38); mientras no exista en la app se sigue anotando en el Excel (RN-28, pregunta 25). Sigue vigente: el `status` importado es lo que decía el Excel: no equivale a una asistencia confirmada por recepción, por sí solo no cuenta para el pago al psicólogo y no indica si la cuota estaba pagada.
- RN-14: cada sesión guarda el terapeuta como texto (`therapist`) y `professional_id`, nulo permitido. El vínculo texto → cuenta sale solo del archivo de revisión; la primera corrida lista los textos distintos y las cuentas profesionales disponibles (misma condición que disponibilidad: no revocada, `psychologist`, o `is_psychologist` con rol `reception`, `admin` o `superadmin`). Un id que no cumpla bloquea `--apply`; sin vínculo se carga nulo y se cuenta en el reporte (esas sesiones no podrán bloquear agenda). En la carga real no se vinculó ninguna cuenta: toda cita quedó con `professional_id` nulo, con el nombre del psicólogo en `therapist`, y 236 sin psicólogo (RN-45).
- RN-15: se conserva `time_text` tal cual y se guarda `start_time` (hora de inicio, hora de Lima). Si el texto no permite saber la hora sin adivinar (por ejemplo, sin indicar mañana o tarde), la primera corrida la propone en el archivo de revisión y el usuario la confirma. Texto ilegible o sin confirmar: `start_time` nulo y se lista, sin bloquear.
- RN-16: la simulación lista, sin bloquear: (a) paquetes con total cuyas sesiones no reprogramadas superan ese total; (b) sesiones no reprogramadas de dos o más pacientes distintos con el mismo terapeuta (`professional_id`, o el texto normalizado si no hay vínculo), fecha y `start_time`. Las sesiones sin fecha, hora o terapeuta no se cruzan. La regla del roadmap es un paciente por psicólogo y hora, salvo sesión grupal, de pareja o familia: (b) lista los posibles incumplimientos, no los resuelve. Ver pregunta 4.
- RN-17 (regla de diseño): `package_sessions` es el origen de las citas de la agenda. Se extiende con columnas o tablas hijas que apunten a `package_sessions.id` (como participantes, en esta spec, o la marca de asistencia, en horarios); no se creará una tabla de citas paralela. Desde la Fase 2C recepción también crea y edita filas aquí: `id` no cambia al editar, y las filas creadas en la app tienen `time_text` nulo. Contrato de conexión con horarios:
  - La agenda lee `professional_id`, `session_date`, `start_time`, `status`, `therapy` y el paciente a través de `package_id` → `patient_packages.patient_id`; desde la 0017, también `duration_minutes`, `is_group` y los participantes adicionales. También están `billing` y `total_sessions`, pero «Sesión 5 de 8» no sale de `position` (es el orden en la hoja): la numeración la define horarios.
  - `notes` puede contener datos clínicos: no se envía a ninguna pantalla del psicólogo, tampoco desde la copia que guarda `patient_changes`. El psicólogo nunca ve diagnóstico, motivo ni cobros.
  - El psicólogo ve sus citas en dos pantallas, «Mi día» y «Mi horario». Las dos leen las mismas filas de `package_sessions`, con las columnas del primer punto y el mismo filtro: solo las propias (`professional_id` = su cuenta). Implementar ambas corresponde a la spec de horarios.
  - Una sesión sin `professional_id` no aparece en ninguna de las dos; sin `session_date` o `start_time` no puede ubicarse en la agenda. Quién las detecta y cómo se avisan lo decide horarios.
  - La carga ya se hizo y todas las citas importadas tienen `professional_id` nulo: ninguna aparece en esas pantallas hasta vincularla (RN-45).
  - Una sesión importada o creada en la app no se contrasta con el horario enviado o confirmado del psicólogo (pregunta 20). Si puede haber citas fuera de semanas confirmadas (DEC-26) sigue pendiente en el roadmap.
  - **Duración y participantes los define y escribe esta spec** (RN-41 a RN-43, migración 0017); horarios solo los lee. Solicitudes de cambio y asistencia son de horarios, en sus migraciones `0015` y `0016`.
  - Quién escribe cada columna (propuesta, pendiente de acuerdo con horarios, pregunta 13): pacientes, todas salvo `status`; horarios, solo `status` al confirmar o corregir la asistencia (RN-38). Cada parte actualiza solo sus columnas, nunca la fila entera, y registra en `patient_changes` con la forma de "Contratos y datos".
  - Cambios de cita: las solicitudes son bidireccionales; recepción o el psicólogo la inician y la otra parte responde (indicado por el usuario, 2026-12-30). **Fecha y hora las escribe siempre pacientes** (propuesta): al aceptarse una solicitud, horarios guarda la respuesta y recepción ejecuta el cambio con la edición de citas de esta spec, que comprueba cruces, pago e historial. Coincide con el supuesto de horarios (pregunta 44 de su spec). Esta spec no implementa solicitudes. Una cita fuera del plan cabe en el esquema como paquete `per_session` con `source` nulo; si se usa así lo decide horarios.

Reglas de la Fase 1B. "Error" bloquea `--apply`; "advertencia" solo se lista.

- RN-18 (bloque sin título): un encabezado sin título de paquete, cuya primera fila numerada (columna `SESIÓN`) es 1, abre un paquete nuevo. Se decide al leer esa fila: si antes aparece un título, manda el título; si la numeración continúa, sigue el mismo paquete. Cualquier otro caso (la numeración se reinicia sin encabezado, o el encabezado se repite sin 1 ni continuación) no abre paquete y se lista como advertencia `numberingUnexpected`. El total se propone con el número más alto del bloque y el usuario confirma modalidad y total en la revisión; sin confirmar es el error `packageUnconfirmed`.
- RN-19 (títulos): "N SESIONES" al inicio de la celda abre un paquete solo en la columna A; en otra columna no. Ningún título se busca de la columna I en adelante. La frecuencia se reconoce también como "N POR SEMANA", sin "VECES".
- RN-20 (columnas): los campos se leen por su título, solo en las columnas A–H.
  - Título vacío: vale por posición, según la plantilla fija A–H de "Estructura real del Excel", solo si los demás títulos del encabezado están en su lugar y todas las celdas con datos de esa columna en el bloque son del tipo: fecha, hora, estado y número deben leerse como tales (RN-07, RN-22); en terapia, terapeuta y notas ninguna debe leerse como fecha, hora ni estado. Lo deducido se lista (`columnInferred`). Un error de fórmula de Excel en el lugar del título (`#REF!`, `#N/A`, `#NAME?` y similares) cuenta como título vacío.
  - `DIA` es una columna conocida que no se guarda; solo sirve para contrastar la fecha (RN-22). Sin título se toma siempre por posición y su contenido nunca bloquea.
  - Si no se puede deducir, o una fila de sesión tiene datos en una columna de A a H sin campo reconocido, es el error `unknownColumn` con hoja y letra de columna: nunca se pierden en silencio la hora, el terapeuta ni el estado.
  - De la columna I en adelante están los pagos, **excluidos a propósito**: no se importan, no dan `unknownColumn` y la segunda `FECHA` (K) nunca reemplaza a la de la sesión (B).
- RN-21 (qué fila es sesión): una fila crea sesión solo si tiene número (entero positivo en la columna `SESIÓN`), fecha u hora con algún dígito, o estado no vacío, siempre en A–H. Un número solo basta y queda pendiente. Las demás filas con datos en A–H, como la del nombre del bloque siguiente o una con solo `DIA`, no crean sesión y se listan (RN-24). Una fila con datos solo desde la columna I es de pagos: no crea sesión ni error y solo se cuenta.
- RN-22 (horas y fechas mal escritas): `time_text` no cambia. Se corrigen sin preguntar los separadores (`;`, `::`, espacios) y las cuatro cifras seguidas (`0420 P. M.` = 16:20); después rige RN-15, así que sin a. m./p. m. sigue siendo dudosa. Un separador fuera de lugar (`0:500 P.M.`) se propone (17:00) y se confirma en la revisión. En fechas, `//` se lee como `/`. Una fecha de 2016 se propone como 2026 si con ese año existe, cae en el día de la semana que dice `DIA` en su fila y no queda antes de la fecha anterior ni después de la siguiente. Si no cumple, `DIA` está vacío o no se confirma, la fecha queda vacía y se lista (`suspectYear`); nunca se carga 2016 sin que el usuario lo escriba en la revisión. Si `DIA` saliera de una fórmula sobre la fecha, coincidiría con 2016 y no habría propuesta: falla del lado seguro.
  - Contraste con `DIA`: toda sesión con fecha final (tras la revisión) y `DIA` no vacío que no coincidan se lista como la advertencia `weekdayMismatch`, sin bloquear ni corregir nada. `DIA` se lee por sus tres primeras letras, sin tildes ni mayúsculas (`LUN` a `DOM`), o como el día de la fecha si la celda es una fecha; un texto ilegible cuenta como no coincidente.
- RN-23 (hoja de otra persona): `sheetNameMismatch` salta solo si no coincide ninguna de estas dos cosas: el nombre de la hoja con el `N°` de la fila de `BASE`, sin contar espacios ni un punto final, o el nombre del paciente con el título interno de la hoja (texto anterior al primer encabezado). El código de la columna A no interviene: no aparece dentro de las hojas. Hoy la regla compara el nombre del paciente con el de la hoja, que es un número, y salta en 27 de 27.
- RN-24 (conciliación): por cada paciente activo, `report.json` incluye filas con datos de su hoja, repartidas en títulos, encabezados, sesiones, filas sin sesión (cada una con su número de fila) y filas solo de pagos (su cantidad, RN-21), además de paquetes, sesiones, paquetes en curso y pendientes sin fecha. Las filas con datos se cuentan directamente sobre las celdas; si el reparto no suma ese total es el error `unreconciled`. La consola muestra solo los números.
- RN-25 (documento corregido tras una carga): si un `source` del paciente ya pertenece a otro paciente, se revierte todo lo de ese paciente (ni persona, ni paciente, ni paquetes) y se lista `FALLO fila N sourceOwnedByOther`; los demás siguen. Un paciente sin paquetes no se puede detectar así.
- RN-26 (corrección humana, sin adivinar): estado con texto libre y enlace a hoja inexistente se corrigen en el Excel; un documento inválido, como un DNI de 7 dígitos, en el Excel o en la revisión. Los tres son errores. La columna `PAQUETE` de `BASE` ("N SESIONES" o "POR SESION") se compara por modalidad y total con los paquetes en curso; si no coincide con ninguno, está vacía o tiene otra forma, es la advertencia `basePackageMismatch`. `BASE` no tiene frecuencia: sale solo del título del bloque (RN-19) o queda nula. Si falta el título `N°` o `PAQUETE` en `BASE`, esa comparación no se hace y se lista una vez `baseColumnMissing`. Toda hoja con sesiones a la que no apunta ninguna fila de `BASE` es la advertencia `unlinkedSheet`, con su posición en el libro, si está oculta y la fila de `BASE` del activo si su título interno comparte al menos dos palabras con el nombre.
- RN-27 (sin base): `--offline` simula sin conectarse a ninguna base ni exigir sus variables, avisa que las cuentas profesionales no se verificaron y es incompatible con `--apply`.

Reglas de las Fases 2, 2B, 2C y 2D.

- RN-28 (copia única, **ya ejecutada**): el Excel se cargó una sola vez en producción, por orden del usuario y antes de las Fases 2B a 2D y de la asistencia de horarios: 27 pacientes, 56 paquetes, 957 sesiones, sin fallos (registro: 31/12/2026). No se repite. **Hasta la 2C los cambios se anotan en el Excel y se pasan a mano** (decisión del usuario). Quién pasa cada cambio, cuándo y cómo se comprueba que no falte ninguno está en las preguntas 24 y 25. El historial de la app (RN-30) registra quién y cuándo pasó el cambio, no cuándo ocurrió en el Excel.
- RN-29 (un `--apply` posterior no pisa la app): **no se vuelve a ejecutar `--apply` contra producción**; el Excel que se sigue anotando haría que el importador agregue bloques nuevos como paquetes, incluso duplicando los ya pasados a mano. Hasta T15 ningún control del código lo impide. El importador nunca modifica filas existentes, pero hoy sí puede agregar paquetes a un paciente ya cargado, por ejemplo si se insertó un bloque en su hoja y cambió el `source`. Desde la Fase 2D (pregunta 23):
  - Si el paciente ya tiene algún paquete y todos vienen del Excel (`source` no nulo), se omite entero y se cuenta. Repetir tras un fallo parcial sigue cargando a los que faltaron.
  - Si tiene algún paquete creado en la app (`source` nulo), no se carga nada suyo, se lista `FALLO fila N appPackagesExist` y los demás siguen.
- RN-30 (trazabilidad): completar la fecha y toda alta o cambio de paquete o cita insertan una fila en `patient_changes`, en la misma sentencia que el cambio, con quién, cuándo, `before` (nulo en un alta) y `after` completos. Si el historial falla, no hay cambio. Guardar sin cambios no escribe nada. Regla del usuario (2026-12-29): "si, siempre como trazabilidad, no solo para precios, sino para servicios y atenciones".
- RN-31 (pago verificado, propuesta mínima, pregunta 12): regla del usuario (2026-12-26): "la recpeción verifica el pago ahi mismo y deja separada la agenda del servicio para para ese paciente". La app no guarda una reserva con el pago por verificar: sin la confirmación «Pago verificado en recepción», el servidor rechaza y no escribe nada. No existe un estado "por verificar". La confirmación queda en el historial (quién y cuándo), sin importe ni medio. Se exige al:
  - crear un paquete, aumentar su total o cambiar su modalidad;
  - crear una cita, o completar la fecha u hora que le faltaba a una pendiente. Excepción: la cubre el pago inicial si el paquete se creó en la app con total y la cita cabe en él (DEC-26).

  Una cita con varios participantes se confirma una sola vez (DEC-21). La cuota pendiente al registrar «Asistió» (DEC-35) la resuelve horarios con la asistencia.
- RN-32 (paquete): se crean y editan modalidad (`package` o `per_session`), total (entero de 1 a 999, obligatorio con `package`, nulo con `per_session`) y frecuencia semanal (opcional, entero de 1 a 99). `source` queda nulo en los creados en la app y nunca se edita. El total no puede quedar por debajo de sus citas no reprogramadas. El terapeuta y la terapia van en cada cita (pregunta 17).
- RN-33 (cita): se crean y editan fecha, hora de inicio, duración (RN-41), terapia, psicólogo y notas; desde la Fase 2D, también participantes y sesión grupal (RN-42, RN-43). El estado no se edita aquí y limita qué puede editarse (RN-38).
  - Al crear, fecha, hora, duración, terapia (1 a 100 caracteres) y psicólogo son obligatorios; notas, opcional (hasta 2000). El estado inicial es `pending`. Se admiten fechas pasadas.
  - Al editar una importada incompleta, lo que falta puede seguir vacío, pero un dato existente no puede vaciarse, salvo las notas.
  - El psicólogo debe ser profesional según RN-14; el ya guardado se conserva si no se cambia. Al elegirlo se guardan `professional_id` y su nombre en `therapist`, salvo al vincular una cita que no está `pending` (RN-45).
  - Al cambiar la hora, `time_text` pasa a nulo; el texto original queda en el historial.
  - `position` la asigna el servidor (la mayor del paquete más uno), no se edita ni se muestra. El cronograma se ordena por fecha, hora y `position`, sin fecha al final. No se muestra "Sesión 5 de 8" (la numeración la define horarios).
  - Reprogramar es cambiar la fecha u hora de la misma cita: conserva su `id`. La app no comprueba las 24 h de aviso (DEC-27) ni la fecha límite (DEC-32).
- RN-34 (cruces por solape): una cita no reprogramada no puede solaparse, en la misma fecha, con otra no reprogramada del mismo psicólogo ni con otra de cualquiera de sus pacientes (titular o participante, DEC-21). Regla de origen: "Sin superposición de citas del paciente ni del profesional" (`02` B04.2).
  - Hay solape si cada una empieza antes de que termine la otra, con fin = inicio + duración: 10:00 y 10:20 de 40 minutos se cruzan; 10:00 y 10:40, no se solapan. Con el mismo psicólogo se exige además el margen de RN-44.
  - Se comprueba al crear, al agregar un participante, al quitar la marca grupal y al cambiar o completar fecha, hora, duración o psicólogo. Editar otro dato de una cita importada que ya estaba cruzada no se bloquea. No se compara con citas sin fecha u hora; sin psicólogo, solo se comparan los pacientes.
  - Con el psicólogo, la única excepción es la sesión grupal (RN-43), desde la Fase 2D; en la 2C no hay ninguna. Con los pacientes no hay excepción.
- RN-35 (fuera del total): si el paquete ya tiene tantas citas no reprogramadas como su total, crear otra exige una segunda confirmación, que queda en el historial, y la de pago. No se prohíbe porque una recuperación puede necesitarla.
- RN-36 (ediciones simultáneas): se guarda solo si el registro sigue como se cargó en pantalla; si no, se rechaza con «El registro cambió mientras tanto. Vuelve a abrir el cronograma.». Esto incluye una asistencia confirmada mientras tanto. Dos altas o cambios simultáneos que se solapan, aunque empiecen a distinta hora, no pueden guardarse ambos.
- RN-37 (en curso, paquetes de la app): un paquete con `source` nulo está en curso si tiene una cita `pending`, si sus citas no reprogramadas son menos que su total o si es por sesión y no tiene citas. Lo importado sigue con RN-06, y también el respaldo: si ninguno está en curso, cuenta el último por `created_at`.
- RN-38 (estado; Fase 2C): pacientes crea toda cita en `pending` y no vuelve a escribir `status`; registrar la asistencia es de horarios (decisión del usuario, 2026-12-30). **Acordado:** con `attended` o `missed`, Pacientes no cambia la cita sin anular antes la confirmación; la única excepción, aceptada por horarios, es completar un dato vacío (fecha, hora, terapia o psicólogo) en una cita importada, nunca cambiar uno existente, con historial (RN-30). El resto del reparto de escritura de la tabla sigue como propuesta (pregunta 13).

  | `status` | Quién lo escribe | Notas |
  |---|---|---|
  | `pending` | Pacientes, solo al crear la cita; horarios, solo al anular una asistencia confirmada por error | Reprogramar en la app no lo cambia: se mueve la fecha |
  | `attended` | Horarios, cuando recepción confirma | La marca del psicólogo sin confirmar se guarda en una tabla de horarios y no toca `status`. Horarios exige la cuota pagada (DEC-35) |
  | `missed` | Horarios, cuando recepción confirma | Consume la sesión (RN-09) |
  | `rescheduled` | Nadie en la app; solo el importador | Histórico del Excel; no ocupa horario |
  | `made_up` | Nadie en la app; solo el importador | Una recuperación nueva es una cita `pending`; vincularla a la original queda para INC-08 |
  | `advanced` | Nadie en la app; solo el importador | Igual; ver pregunta 3 |

  - Qué edita recepción aquí: en una cita `pending`, todo lo de RN-33. En cualquier otro estado, solo las notas y, si es importada, completar un dato vacío (fecha, hora, terapia o psicólogo). Para corregir otro dato de una cita con asistencia confirmada, primero se anula la asistencia en horarios.
  - Marcada por el psicólogo y sin confirmar: `status` sigue en `pending` y recepción puede editarla. Horarios guarda con la marca la fecha, la hora y el psicólogo, y no la confirma si cambiaron.
  - En citas con varios participantes, la asistencia es por participante y el consumo, por cita (DEC-22): horarios guarda la primera y pone `attended` si asistió al menos uno, `missed` si no asistió nadie.
- RN-39 (notas): `notes` no se envía a quien tiene la marca «también atiende como psicólogo», aunque tenga `patients:manage`; ve «Notas ocultas» y, si edita la cita, las notas se conservan. El rol psicólogo no accede a nada de esto (RN-12). Ver pregunta 18.
- RN-40 (sin borrado): no hay acción para borrar o anular; ver pregunta 14.
- RN-41 (duración, pregunta 16): toda cita tiene duración en minutos. Al crear o editar se elige 40, 60 u 80, los únicos valores documentados (DEC-13; `02` B04.1); el formulario propone 40 y no la deduce de la terapia (#7 sigue abierto). La cita debe terminar el mismo día. Las importadas quedan en 40, porque el Excel no la trae.
- RN-42 (participantes, pregunta 21): en pareja y familia hay **una sola cita**, en el paquete de un paciente (el titular), con los demás como participantes adicionales (DEC-09, DEC-10, DEC-21). Consume una sesión, solo de ese paquete.
  - Cada participante es un paciente ya registrado, distinto del titular y sin repetir; se busca por documento. Máximo 9 adicionales. No se guarda su rol ni si es pareja o familia: lo dice la terapia.
  - Agregar o quitar uno es editar la cita (RN-30, RN-36, RN-38). La cita se ve en el cronograma del titular con los nombres de los demás.
  - Las importadas quedan sin adicionales; se completan a mano en las que siguen `pending`.
- RN-43 (sesión grupal, propuesta, pregunta 15): cada paciente tiene su propia cita, en su propio paquete, marcada «Sesión grupal». El mismo psicólogo admite varias a la vez solo si todas las que se solapan están marcadas y tienen igual inicio y duración. Una cita grupal no lleva participantes adicionales. Las importadas quedan sin marcar; marcar una `pending` no se bloquea por un cruce previo.
- RN-44 (margen entre citas; Fase 2C, excepción grupal en la 2D): entre dos citas no reprogramadas del mismo psicólogo y fecha deben quedar al menos 10 minutos entre el fin de una y el inicio de la otra. Los 10 minutos no se suman a `duration_minutes` ni cambian la 0017. No se aplica a las citas de un mismo paciente con psicólogos distintos (ahí rige solo el solape de RN-34).
  - Única excepción: la misma sesión grupal (todas con `is_group` e igual inicio y duración). Frente a otras citas, el grupo sí respeta el margen.
  - Se comprueba en los mismos casos que RN-34 y en la misma transacción y bloqueo. Rechaza con `professionalConflict`, sin nombrar al otro paciente.
  - Las citas del Excel que no lo cumplen **se marcan, no se bloquean**. La carga ya se hizo sin marcarlas: cómo se calcula y se muestra la marca está en la pregunta 26.
- RN-45 (vincular el psicólogo; Fase 2C, cita por cita): la cita importada conserva el texto del Excel en `therapist` y tiene `professional_id` vacío. Vincularla a una cuenta real es editar la cita, con historial (quién, cuándo, antes y después). En una cita `attended` o `missed` solo se completa `professional_id` y el texto `therapist` existente no se cambia (excepción de RN-38). Las 236 sin psicólogo se completan igual. Las cuentas deben ser reales (pendiente de Clerk de producción). La vinculación masiva no tiene fase aprobable todavía (pregunta 22).

## Actores y matriz de acceso

| Actor o rol | Recurso o acción | Permitido | Condición |
|---|---|---|---|
| Recepción, admin, superadmin | Pantalla de Pacientes: ver paquete y cronograma; completar fecha; crear y editar paquetes y citas | Sí | `patients:manage` |
| Los anteriores con la marca de psicólogo | Ver o editar `notes` | No | RN-39, pregunta 18 |
| Cualquiera | Cambiar el estado de una cita desde Pacientes | No | La asistencia es de horarios (RN-38) |
| Cualquiera | Borrar o anular paquetes o citas | No | No existe la acción (RN-40) |
| Psicólogo, `user`, sin sesión | Lo anterior | No | La lectura de las citas propias del psicólogo la define la spec de horarios (RN-12) |
| Usuario responsable, en su terminal | Ejecutar el importador | Sí | Orden expresa para la base real |

## Diseño y dependencias

Sin dependencias de `package.json`. El único componente shadcn nuevo es `Textarea` (Fase 2C). El extractor usa Python con `openpyxl`, instalado en la máquina de quien importa.

- `scripts/patients-import/extract.py` (nuevo): `docs/matriz.xlsx` → `scripts/patients-import/data/extracted.json` con las celdas tal cual. Sin reglas.
- `scripts/patients-import/rules.mjs` (nuevo): bloques, estados, fechas, horas, propuesta de nombres, validaciones y advertencias. Puro y probado.
- `scripts/patients-import/load.mjs` (nuevo, patrón de `scripts/db-migrate.mjs`): la primera corrida genera `scripts/patients-import/data/review.json` (sin sobrescribir uno existente) y el reporte; lee de la base las cuentas profesionales; con `--apply` escribe usando el archivo revisado.
- Fase 1B, sobre lo existente:
  - `rules.mjs`: RN-18 a RN-24 y RN-26, dentro de `readSheet`, `parseTime`, `parseDate`, `parseWorkbook` y `applyReview`. Sigue puro.
  - `extract.py`: agrega `hidden` (booleano) a cada hoja. Un `extracted.json` sin ese campo se rechaza (`extractOutdated`); al volver a extraer cambia la huella y la revisión anterior queda `reviewStale`, así que no se mezclan revisiones de las reglas viejas.
  - `load.mjs`: revisión ampliada, conciliación, `--offline`, RN-25, e inserta `created_at` con `clock_timestamp()`. El `default now()` de la tabla da la misma hora a todos los paquetes de una transacción y no permitiría saber cuál es el último.
- Orden de trabajo del usuario: corregir primero el Excel, extraer, y después completar la revisión. Cada extracción nueva obliga a generar otra revisión.
- Fases 2 a 2D, sin rutas nuevas; todo cuelga de `/dashboard/patients`. Rutas relativas a `modules/patients/`:

| Pieza | Origen | Fase |
|---|---|---|
| `utils/packageRules.ts` | nuevo: en curso, usadas y cuándo se exige el pago; puro. La versión del importador trabaja en memoria sobre el Excel y no conoce `source` nulo | 2, 2B, 2C |
| `services/packages.service.ts` | nuevo: lecturas y escrituras de paquetes y citas, separadas de `patients.service.ts`, que trata la identidad | 2 a 2D |
| `services/patients.service.ts`, `schemas/patients.schema.ts`, `types/patients.types.ts`, `actions/patients.actions.ts` | existentes; se reutilizan `handle`, `birthDateField` y, para buscar participantes, `findPatientAction` | 2 a 2D |
| `components/PatientSchedule.tsx` | nuevo: no hay vista de cronograma; `Dialog`, `Table` y `Badge` shadcn (instalado) | 2 a 2D |
| `components/PatientsView.tsx`, `components/PatientDetailSheet.tsx` | existentes; `PatientSummary` no cambia | 2 |
| `components/PackageFormDialog.tsx` | nuevo: formulario propio del dominio, patrón de `ServiceFormDialog` (interno de `catalog`); `Dialog`, `Select`, `Input`, `Label`, `Switch`, `Button` shadcn (instalado) | 2B |
| `formatDate` (exportado desde `components/PatientSummary.tsx`, como ya `MISSING_VALUE`) y `usageText` (en `utils/packageRules.ts`) | existentes, hoy duplicados en `PatientSchedule.tsx`, `PatientSummary.tsx` y `PatientsView.tsx`; se dejan en un solo sitio | 2B |
| `components/SessionFormDialog.tsx` | nuevo, mismo patrón; fecha y hora con `Input` nativo `type="date"` y `type="time"`; duración y tipo de documento con `Select` y sesión grupal con `Switch`, shadcn (instalado) | 2C, 2D |
| `components/ui/textarea.tsx` | shadcn (instalar: `npx shadcn@latest add textarea`); `Input` perdería los saltos de línea de las notas | 2C |
| `listProfessionals`, `getProfessional` de `@/modules/availability/server` | existentes (API pública, también en la rama de horarios) | 2C |

- Escrituras: mismo patrón que `modules/account/services/profile.service.ts`, un `sql.transaction` con el bloqueo `pg_advisory_xact_lock` en una sentencia previa y una única sentencia que comprueba, escribe e inserta el historial. Aislamiento `ReadCommitted` explícito, para que esa sentencia vea lo que confirmó quien tenía el bloqueo.
- Bloqueos de una cita, siempre en este orden para no producir interbloqueos: primero todos sus pacientes (titular y participantes) por id ascendente; después psicólogo + fecha de destino. La clave usa la fecha y no la hora: así dos citas que se solapan con distinto inicio compiten por el mismo bloqueo. Como ninguna cita pasa de medianoche, basta una fecha.
- No se crea una restricción de solape en la base: fallaría con los cruces importados. El bloqueo solo protege a quien lo toma; por eso fecha, hora, duración, psicólogo y participantes se escriben únicamente desde el servicio de pacientes (RN-17).
- `version` = `md5` de la fila completa (en una cita, más sus participantes ordenados), calculado en la base al leer. Al guardar se compara dentro del `where` del propio `update`, junto con la condición de estado de RN-38: así detecta también una asistencia que horarios confirme a la vez, sin columna nueva y sin enviar las notas a quien no debe verlas.

### Estructura real del Excel

Verificada en solo lectura (2026-12-30): 56 encabezados en 27 hojas, siempre en el mismo orden.

| Columna | Título | Uso |
|---|---|---|
| A | `SESIÓN` | Número de sesión; hoy el código no lo reconoce |
| B | `FECHA` | Fecha |
| C | `DIA` (vacío en 3) | Solo contraste con la fecha |
| D | `HORA` (vacío en 2) | Hora |
| E | `TIPO DE TERAPIA` o la variante ya reconocida | Terapia |
| F | `ASISTENCIA` (vacío en 2) | Estado |
| G | `NOTAS` | Notas |
| H | `TERAPEUTA` (vacío en 2, error de fórmula en otros 2) | Terapeuta |
| I, J, K, L | `PAGOS`/`PAGO`, `MEDIO`/`MEDIOS`, otra `FECHA`, sin título útil pero con datos | Pagos: excluidos |

`BASE`, con los títulos en la fila 1:

| Columna | Título | Uso |
|---|---|---|
| A | sin título | Código que contiene el documento: dato personal, no se usa (RN-10) |
| B | `N°` | Nombre de la hoja; 3 hojas llevan un punto final (RN-23) |
| C, D, E | `APELLIDOS Y NOMBRES`, `DNI`, `ESTADO` | Persona y filtro de activos |
| F | `PAQUETE` | Comparación (RN-26) |
| G | `CRONOGRAMA` | Enlace a la hoja |
| H | `FECHA DE CONSULTA` | No se usa |

## Contratos y datos

Migración `db/migrations/0014_patient_packages.sql`. Numeración: 0012 es de admisión (`feat/madre-admision`), 0013 de la disponibilidad semanal (`feat/madre-horarios-semanal`, `0013_availability_weeks.sql`), 0014 es de esta spec, 0015 (`0015_availability_confirmations.sql`) y 0016 son de horarios y 0017 es de esta spec, para duración y participantes. 0014 no depende de 0012, 0013, 0015 ni 0016.

Comprobado el 31/12/2026 sobre las ramas locales, las referencias remotas descargadas y los worktrees: `main` tiene 0001 a 0011 y 0014; 0012 está en `feat/madre-admision`; 0013 y 0015, en `feat/madre-horarios-semanal`; ninguna tiene 0016 ni 0017, que sigue libre para esta spec. Los registros de horarios dan 0012, 0013 y 0015 ya aplicadas en producción. La 2B no usa migración ni depende de horarios.

- `patients.birth_date`: se quita `not null`.
- `patient_packages`: `id`, `patient_id` → `patients(person_id)`, `billing` (`package` | `per_session`), `total_sessions` (nulo si es por sesión), `frequency_per_week` (nulo), `source` único y **nulo permitido** (hoja y bloque; los paquetes que no vengan del Excel no tienen), `created_at`.
- `package_sessions`: `id` (uuid estable, referencia para la agenda), `package_id`, `position` (orden en la hoja), `session_date` (nulo), `time_text` (nulo), `start_time` (`time`, nulo), `therapy`, `status` (`pending` | `attended` | `missed` | `rescheduled` | `made_up` | `advanced`), `therapist` (texto, nulo), `professional_id` `uuid` nulo → `app_users(id) on delete set null`, `notes`; único `(package_id, position)`; índice `(professional_id, session_date)`.
- `patient_changes`: `id`, `patient_id`, `actor_id` (texto), `changed_at`, `before`, `after`; solo inserción. Alcance y actor del importador: pregunta 8.

`professional_id` referencia `app_users(id)`: no existe una tabla de profesionales, y la disponibilidad ya identifica así al psicólogo (`db/migrations/0011_availability.sql`, presente en esta rama). `on delete set null` no impide borrar cuentas y el texto `therapist` se conserva.

Archivo de revisión (`review.json`), además de los datos de cada persona:

```ts
{
  confirmed: boolean; // pregunta 7
  therapists: Record<string, string | null>; // texto del Excel -> app_users.id
  times: Record<string, string | null>; // texto de hora dudoso -> "HH:mm"
  // Fase 1B
  packages: Record<string, { // "<hoja>#<bloque>" (= source), solo bloques sin título
    proposedTotal: number; // informativo, no se carga
    billing: "package" | "per_session" | null; // null = sin confirmar
    totalSessions: number | null; // entero > 0 con "package"; null con "per_session"
  }>;
  dates: Record<string, string | null>; // "<hoja>!<fila>" -> "YYYY-MM-DD"; solo fechas de 2016
}
```

Las hojas se llaman como el `N°` de `BASE`, así que estas claves no llevan nombres de pacientes. `packages` se genera con `billing` y `totalSessions` en `null`: `confirmed: true` no basta para confirmar un total. Las propuestas de `times` y `dates` se dan por confirmadas con `confirmed: true`, como hasta ahora.

La migración 0014 no cambia en la Fase 1B: los datos nuevos caben en sus columnas y el orden de los paquetes sale de `created_at`.

`Patient.birthDate`, `age` y `classification` pasan a admitir `null`.

### Fases 2 a 2D

**Fases 2 y 2B sin migración nueva:** las columnas de 0014 alcanzan y no se edita. La 2C agrega la 0017 y la 2D la usa. `patient_changes` alcanza en todas: tiene actor, fecha, `before` nulo para altas y `after`. Cada fila de la app guarda en `before` y `after` `{ entity: "patient" | "package" | "session", row: <fila completa> }` (en una cita, con `participants`: ids de los adicionales), y en `after` las confirmaciones dadas (`paymentVerified`, `overTotal`). `patient_id` es el del titular. Las filas del importador conservan su forma. Límites: se consulta por paciente, no por cita; la base no impide un cambio hecho fuera de la app sin historial; y si se borra una cuenta, `on delete set null` vacía `professional_id` sin registrarlo.

Si otra respuesta del usuario exige esquema (anular, pago como columna, servicio del paquete), entra en la 0017 mientras no esté escrita; después, en otro número acordado con horarios.

### Migración 0017 (Fase 2C)

`0017_session_duration_participants.sql`, en `db/migrations/`. Depende solo de 0014; ni 0015 ni 0016 la necesitan ni la bloquean. Solo agrega: no cambia columnas existentes.

```sql
alter table package_sessions
  add column duration_minutes integer not null default 40,
  add column is_group boolean not null default false,
  add constraint package_sessions_duration_check check (duration_minutes between 1 and 1440);

-- Additional patients of a shared appointment; the package owner is never listed here.
create table package_session_participants (
  session_id uuid not null references package_sessions (id),
  patient_id uuid not null references patients (person_id),
  primary key (session_id, patient_id)
);
create index package_session_participants_patient_idx on package_session_participants (patient_id);
```

- **Filas existentes e importadas:** toman 40 y `false` por el valor por defecto, y no tienen participantes. El importador no cambia y nada queda nulo. Consecuencia: la base no distingue un 40 supuesto de uno elegido; se deduce de `source` no nulo y de que no haya historial de edición. La app siempre envía el valor.
- **Los límites de la base son técnicos** (1 a 1440); los valores ofrecidos y el máximo de participantes los valida el servidor (RN-41, RN-42). También en el servidor: que el titular no figure como adicional, que una cita grupal no tenga adicionales y que termine el mismo día; un `check` no puede ver otra tabla y el último haría fallar una carga.
- **Por qué solo adicionales:** el titular ya sale del paquete; repetirlo obligaría a cambiar el importador y dejaría citas sin nadie si faltara la fila.
- **Rollback**, solo en base local o desechable; pierde duraciones, marcas y participantes: `drop table package_session_participants;`, quitar las dos columnas de `package_sessions` y borrar su fila de `schema_migrations`. Con datos reales se corrige con otra migración. La versión anterior de la app funciona con la 0017 aplicada, así que revertir el código no exige revertir el esquema.

### Aviso a horarios

Para copiar a la sesión de horarios antes de escribir la migración:

```text
Aviso de patients-history: cambios de esquema sobre package_sessions (migración 0017, aún sin escribir ni aprobar)

Archivo: db/migrations/0017_session_duration_participants.sql. Depende solo de 0014.

1. package_sessions.duration_minutes  integer not null default 40, check entre 1 y 1440
   Fin de la cita = start_time + duration_minutes; nunca pasa de medianoche si se creó o editó en la app.
   Importadas: 40 (el Excel no trae duración). La app ofrece 40, 60 y 80.
2. package_sessions.is_group  boolean not null default false
   Sesión grupal: una cita por paciente, cada una en su paquete. Es la misma sesión si coinciden
   psicólogo, fecha, hora y duración, y todas tienen is_group. Importadas: false (el Excel no lo dice).
3. Tabla package_session_participants
   session_id uuid not null -> package_sessions(id)
   patient_id uuid not null -> patients(person_id)
   clave primaria (session_id, patient_id); índice por patient_id
   Pareja y familia: una sola cita; aquí van solo los pacientes ADICIONALES. El titular sigue saliendo de
   package_id -> patient_packages.patient_id. Todos los pacientes de una cita = titular + adicionales.

Lectura: horarios solo lee estas columnas y la tabla. notes sigue sin enviarse al psicólogo.

Por acordar (propuesta):
a. Pacientes escribe todo package_sessions salvo status, y crea las citas en pending.
b. Horarios escribe solo status: attended o missed al confirmar recepción, y pending al anular una
   confirmación. rescheduled, made_up y advanced quedan solo en lo importado.
c. La marca del psicólogo sin confirmar va en una tabla de horarios (0016), por participante, con la fecha,
   hora y psicólogo que tenía la cita; si cambiaron, no se confirma.
d. Cita con varios participantes: attended si asistió al menos uno; missed si ninguno.
e. Al aceptar una solicitud de cambio, fecha y hora las escribe pacientes: recepción edita la cita.
f. Cada cambio de status inserta en patient_changes, en la misma sentencia y con el paciente titular:
   before y after = { entity: "session", row: <fila completa>, participants incluidos }.
g. Actualizar solo la columna propia, con el estado esperado en el where; nunca la fila entera.
h. Cuota pendiente al registrar "Asistió" (DEC-35): la resuelve horarios.
i. La copia ya se hizo: recepción necesita registrar asistencia aunque la cita no tenga psicólogo vinculado.
No se crea restricción de solape en la base: los cruces importados la harían fallar.

Ya acordado: 10 minutos entre citas del mismo profesional, sin sumarlos a duration_minutes, con la
excepción de la misma sesión grupal; con attended o missed, pacientes no cambia la cita sin anular antes,
salvo completar datos vacíos en importadas. El importador no marcó las que incumplen el margen: la marca
se calculará en pacientes (propuesta).
```

### Contratos

```ts
// Fase 2
type PackageSummary = {
  id: string; billing: "package" | "per_session"; totalSessions: number | null;
  used: number; therapies: string[]; // terapias distintas de sus citas
};
type PatientListRow = Patient & { packages: PackageSummary[]; hasPackages: boolean }; // packages: solo en curso
type ScheduleSession = {
  id: string; sessionDate: string | null; startTime: string | null; timeText: string | null;
  therapy: string | null; status: SessionStatus; therapist: string | null;
  professionalId: string | null; notes: string | null;
};
type SchedulePackage = {
  id: string; imported: boolean; billing: "package" | "per_session"; totalSessions: number | null;
  frequencyPerWeek: number | null; sessions: ScheduleSession[];
};
getPatientScheduleAction({ patientId }): { ok: true; packages: SchedulePackage[]; notesHidden: boolean } | Failure;
completeBirthDateAction({ patientId, birthDate }): { ok: true; patient: Patient } | Failure;

// Fase 2B: SchedulePackage suma `version`
createPackageAction({ patientId, billing, totalSessions, frequencyPerWeek, paymentVerified });
updatePackageAction({ packageId, version, billing, totalSessions, frequencyPerWeek, paymentVerified });

// Fase 2C: ScheduleSession suma `version` y `durationMinutes`; getPatientScheduleAction suma `professionals: { id, name }[]`
createSessionAction({ packageId, sessionDate, startTime, durationMinutes, therapy, professionalId, notes?, paymentVerified, overTotal });
updateSessionAction({ sessionId, version, sessionDate, startTime, durationMinutes, therapy, professionalId, notes?, paymentVerified });

// Fase 2D: ScheduleSession suma `isGroup` y `participants: { id, name }[]` (adicionales);
// createSessionAction y updateSessionAction suman `isGroup: boolean` y `participantIds: string[]`
```

`status` no es una clave de estas acciones: enviarla se rechaza.

Esquemas zod estrictos; una clave de más se rechaza. El titular de un paquete o cita lo obtiene el servidor, nunca llega del cliente. Omitir `notes` las conserva; un actor con la marca que las envíe es rechazado. Los rechazos que el usuario puede resolver llevan `reason`: `stale`, `paymentRequired`, `professionalConflict`, `patientConflict`, `overTotal`, `totalBelowSessions`, `sessionClosed` (RN-38); los demás usan el mensaje genérico. El aviso de cruce no nombra al otro paciente.

## No funcionales

- Privacidad: los tests usan datos inventados; los datos reales no se cargan en bases de prueba.
- Atomicidad: cada paciente se carga en una transacción; un fallo no deja paquetes a medias. En la app, cada cambio y su historial van en una sola sentencia.
- Nada del paciente, su paquete o sus citas va en la URL ni en los logs, que solo llevan la operación y el código del error.
- El listado no hace una consulta por fila: lee los paquetes de los 8 pacientes de la página en una sola.

## Fallos, seguridad y recuperación

| Fallo o amenaza | Detección | Respuesta | Recuperación |
|---|---|---|---|
| Documento inválido, duplicado o estado desconocido | Simulación | Se lista y `--apply` no escribe | Corregir y repetir |
| Enlace a una hoja de otra persona | Ni el `N°` ni el título interno coinciden (RN-23) | Se lista, no bloquea | Corregir el enlace en el Excel |
| Enlace a una hoja inexistente | Simulación | Se lista y `--apply` no escribe | Corregir el Excel |
| Bloque sin título | Numeración reiniciada en 1 | Se propone el total; sin confirmar, `--apply` no escribe | Confirmar en la revisión |
| Columna de A a H sin título, con error de fórmula o desconocida, con datos | Plantilla fija A–H (RN-20) | Se deduce y se lista, o `--apply` no escribe | Corregir el encabezado en el Excel |
| Datos de pagos (I en adelante) | Posición de la columna | Se excluyen a propósito; las filas solo de pagos se cuentan | Ninguna: fuera de alcance |
| Fecha que no coincide con `DIA` | Simulación (RN-22) | Advertencia, no bloquea | Corregir en el Excel el dato equivocado |
| Fila con datos fuera de la conciliación | Suma de filas (RN-24) | `--apply` no escribe | Corregir la regla y repetir |
| Documento corregido tras una carga | `source` de otro paciente | Rollback del paciente y se lista | Corregir a mano el documento ya cargado; nunca se duplica |
| Hoja con sesiones sin enlace | Simulación | Se lista, no se importa | Enlazarla en `BASE` y repetir |
| Fecha imposible o fuera de orden | Simulación | Se lista; la imposible queda vacía | Corregir en el Excel |
| Fallo a mitad de la carga | Error de base | Rollback del paciente | Repetir (RN-05) |
| Excel, JSON o revisión versionados por error | `.gitignore` (T1) y `git status` | No se agregan | Quitar antes del commit |
| `professional_id` inexistente o no profesional | Simulación | Se lista y `--apply` no escribe | Corregir la revisión |
| Terapeuta sin cuenta o hora ilegible | Simulación | Se lista; queda nulo, no bloquea | Vincular en la revisión antes de `--apply` |
| Exceso de sesiones o cruce de terapeuta | Simulación | Advertencia, no bloquea | El usuario revisa el Excel |
| Desplegar la Fase 2 sin la migración 0014 aplicada | Smoke en la base de pruebas; el listado falla | No desplegar | Aplicar 0014 antes, con orden expresa |
| Actor sin permiso llama a una acción | `patients:manage` en el servidor | Mensaje genérico, sin leer ni escribir | No requiere |
| Dos personas editan lo mismo | `version` (RN-36) | Se rechaza la segunda | Volver a abrir y repetir |
| Dos personas reservan horarios que se solapan | Bloqueo por fecha y comprobación en la misma transacción (RN-34) | Se guarda solo una | Elegir otro horario |
| Recepción edita la cita mientras se confirma su asistencia | `version` y estado en el `where` (RN-36, RN-38) | Se rechaza la edición | Volver a abrir; anular la asistencia si hay que corregir |
| Horarios escribe fecha u hora sin el bloqueo de pacientes | Acuerdo de RN-17 y revisión del diff de horarios | Podría crear un cruce | Usar la edición de citas de pacientes |
| Desplegar la Fase 2C sin la 0017 aplicada | Smoke en la base de pruebas; el cronograma falla | No desplegar | Aplicar 0017 antes, con orden expresa |
| Pago sin confirmar | RN-31 en el servidor | No se guarda la reserva | Verificar el pago y confirmar |
| Paquete o cita creados por error | — | No se pueden borrar (RN-40) | Pregunta 14 |
| Falla el historial | Misma sentencia | No queda el cambio | Reintentar |
| `--apply` después de la carga | RN-29: hasta T15, solo la regla operativa; después, el importador | No ejecutarlo; con T15, omite o rechaza al paciente | Hacer el cambio en la app |
| Cambio anotado en el Excel que no se pasa, o se pasa dos veces | Cotejo manual (pregunta 24) | No hay control en la app | Editar el paquete; uno duplicado no se puede borrar (RN-40) |
| Desarrollo, pruebas o UAT contra producción | `.env.local` que apunta a `ep-noisy-pond` | No ejecutar la app ni scripts con esa conexión | Pasar a la rama «pruebas» o a una base desechable |

## Criterios de aceptación

### Fase 1

- [x] AC-01 (RN-01) Dado un libro inventado con activos e inactivos, cuando se simula, entonces solo aparecen los activos con su hoja.
- [x] AC-02 (RN-06, RN-07) Dada una hoja con dos bloques, entonces se obtienen dos paquetes con sus sesiones y estados, incluidos `FALTÓ` = faltó y `ADELANTO` = adelanto.
- [x] AC-03 (RN-07, negativo) Dado un estado desconocido, entonces se lista y `--apply` no escribe nada.
- [x] AC-04 (RN-03, negativo) Sin archivo de revisión confirmado (marca según pregunta 7), `--apply` no escribe.
- [x] AC-05 (RN-04, RN-05) Dado un documento existente, entonces no cambia la persona; una segunda corrida no duplica nada.
- [x] AC-06 (RN-10) Sin `--apply` no hay escrituras; la consola no muestra nombres ni documentos.
- [x] AC-07 (RN-02) Dado un paciente sin fecha, entonces listado y ficha muestran "Por completar" sin error.
- [x] AC-08 (RN-02, negativo) Dado un alta desde la aplicación sin fecha, entonces se rechaza.
- [x] AC-13 (RN-03, RN-14) Dado un texto de terapeuta vinculado en la revisión, entonces sus sesiones guardan texto y `professional_id`; sin vínculo guardan `professional_id` nulo y se cuentan en el reporte.
- [x] AC-14 (RN-14, negativo) Dado un `professional_id` inexistente o de una cuenta no profesional, entonces se lista y `--apply` no escribe.
- [x] AC-15 (RN-15) Dada una hora inequívoca, se guardan `time_text` y `start_time`; dada una dudosa, `start_time` usa el valor confirmado en la revisión o queda nulo y se lista.
- [x] AC-16 (RN-16) Dado un paquete con más sesiones que su total y dos pacientes con igual terapeuta, fecha y hora, entonces la simulación lista ambos casos y no impide `--apply`.
- [x] AC-17 (RN-11) Con `matriz.xlsx`, su temporal, `extracted.json` y `review.json` de prueba en sus rutas, `git check-ignore` los reconoce todos y `git status` no los muestra.
- [x] AC-18 (RN-17) La migración no crea otra tabla de citas; `source`, `session_date`, `start_time` y `professional_id` admiten nulo y `package_sessions.id` es la clave primaria.

### Fase 1B

Con libros inventados, salvo AC-33. Lo marcado en la Fase 1 debe seguir cumpliéndose.

- [x] AC-19 (RN-18) Dado un encabezado repetido, sin título, cuya numeración vuelve a 1 y llega a 8, entonces hay dos paquetes y la revisión propone 8 para el segundo, con `billing` nulo; si la numeración continúa en 9, hay uno solo; si se reinicia sin encabezado, se lista `numberingUnexpected`.
- [x] AC-20 (RN-18, negativo) Dado ese bloque sin confirmar, aunque la revisión tenga `confirmed: true`, entonces se lista `packageUnconfirmed` y `--apply` no escribe; confirmado como paquete de 8 o como por sesión, se carga con total 8 o nulo.
- [x] AC-21 (RN-19) "8 SESIONES" en la columna A abre un paquete de 8 y en la columna C no; "2 POR SEMANA" da frecuencia 2.
- [x] AC-22 (RN-20) Dado un encabezado A–L como el real, entonces se leen los siete campos de A a H, `DIA` no se guarda, la fecha es la de B aunque K tenga otra, y los datos de I a L no aparecen en las sesiones ni dan `unknownColumn`. Con el título de hora, terapeuta o estado vacío, o `#REF!` en terapeuta, y el resto en su lugar, las sesiones conservan ese dato y se lista `columnInferred`; con `DIA` sin título no hay error, sea cual sea su contenido.
- [x] AC-23 (RN-20, negativo) Dado un título vacío con contenido de otro tipo o con otra columna fuera de lugar, o una columna desconocida con datos entre A y H, entonces se lista `unknownColumn` y `--apply` no escribe.
- [x] AC-24 (RN-21) Una fila con solo un nombre, en cualquier columna de A a H salvo estado, no crea sesión y figura en la conciliación; una con solo el número crea una sesión pendiente sin fecha; una con datos solo desde la columna I no crea sesión, ni siquiera con una fecha en K, no da `missingHeader` ni `sessionOutsidePackage` y se cuenta como fila solo de pagos.
- [x] AC-25 (RN-22) `4;20PM`, `4::20 PM`, `4 : 20 PM` y `0420 P. M.` dan 16:20; `0:500 P.M.` propone 17:00 y solo se guarda confirmada; `0420` sin a. m./p. m. queda como propuesta. `time_text` conserva el original.
- [x] AC-26 (RN-22) `05//01/2026` se lee 2026-01-05. Una fecha de 2016 que con 2026 cae en el día de `DIA` y respeta el orden se propone con 2026 y se guarda al confirmar; una que no cumple, con `DIA` vacío o con valor nulo en la revisión, queda sin fecha y se lista `suspectYear`. Una sesión cuya fecha final no cae en el día de `DIA` se lista `weekdayMismatch`, conserva su fecha y no impide `--apply`; con `DIA` vacío no se lista.
- [x] AC-27 (RN-23) Con `N°` 12 en `BASE`, una hoja `12` o `12.` no se lista; tampoco una de otro número cuyo título interno coincide con el nombre del paciente; si no coincide ninguno, se lista `sheetNameMismatch`.
- [x] AC-28 (RN-24) Para cada activo, filas con datos = títulos + encabezados + sesiones + filas sin sesión + filas solo de pagos; cada fila sin sesión aparece con su número y las de pagos con su cantidad, también en la consola; dado un reparto que no suma, se lista `unreconciled` y `--apply` no escribe.
- [x] AC-29 (RN-25, negativo) Dado un paciente ya cargado cuyo documento cambia en la revisión, cuando se repite `--apply`, entonces no se crea persona ni paciente, se lista `sourceOwnedByOther`, el código de salida es 1 y los demás pacientes se procesan.
- [x] AC-30 (RN-26) La simulación lista, sin bloquear, un `PAQUETE` de `BASE` distinto de los que están en curso (y no lista "8 SESIONES" con uno de 8 en curso, ni "POR SESION" con uno por sesión), la falta del título `N°` o `PAQUETE`, y una hoja oculta con sesiones sin enlace, con la fila del activo si el título coincide; esa hoja no se importa.
- [x] AC-31 (RN-26, negativo) Con un estado de texto libre, un enlace a hoja inexistente o un DNI de 7 dígitos en un solo activo, `--apply` no escribe a ningún paciente.
- [x] AC-32 (RN-06, RN-27) `--offline` termina sin cliente de base ni variables de conexión y se rechaza junto con `--apply`. El reporte marca en curso los dos paquetes de un paciente con pendientes en ambos, y solo el último si no hay pendientes. La carga inserta los paquetes en el orden de la hoja con `clock_timestamp()`.
- [x] AC-33 (RN-10, RN-24, RN-27) Dado el Excel real, cuando se extrae y se simula con `--offline`, entonces: código 0; 28 activos; conciliación completa de cada uno; ningún `unreconciled`, `unknownColumn`, `missingHeader` ni `sessionOutsidePackage`; los errores restantes son solo de corrección humana (`unknownStatus`, `sheetNotFound`, `invalidDocument`, `packageUnconfirmed`); y una comprobación automática, que solo responde sí o no, confirma que la salida no contiene nombres, documentos ni códigos del libro. Las cifras de RN-06 (26 filas, 2 paquetes, un activo con 2 en curso) son del Excel sin corregir y sirven de referencia: una diferencia no hace fallar el criterio, pero se explica en el veredicto.

### Fase 2

- [x] AC-09 (RN-06, RN-09) Cada fila del listado muestra todos los paquetes en curso, cada uno con su modalidad, sus terapias y sus usadas / total (asistió + faltó; un paquete con 2 asistidas, 1 falta y 1 reprogramada muestra 3), y el acceso al cronograma, o "Sin cronograma" si no tiene paquetes. Dos paquetes con sesiones pendientes se ven ambos, sin sumarse; sin pendientes en ninguno, solo el último. Paquete por sesión: pregunta 6.
- [x] AC-10 (RN-13) Al abrir el cronograma se ven todos los paquetes, en curso o no, con fecha, hora, terapia, estado, terapeuta y notas, sin controles de edición en esta fase. Si solo hay `time_text`, se muestra ese texto; un dato vacío se muestra "Por completar".
- [x] AC-11 (RN-02, RN-30) Dado un paciente sin fecha, cuando se completa una válida, entonces la ficha y el listado muestran la edad y hay una fila de historial con actor, `before` y `after`.
- [x] AC-12 (RN-12, negativo) Un actor sin `patients:manage` no obtiene paquetes ni sesiones por la pantalla de Pacientes o sus acciones, ni escribe la fecha. La lectura de citas propias del psicólogo queda fuera de este criterio (spec de horarios).
- [x] AC-34 (RN-02, RN-30, negativo) Una fecha mal formada, anterior a 1900 o futura se rechaza; si el paciente ya tiene fecha (otra persona la completó antes), se rechaza con aviso. En ambos casos no cambia nada ni hay historial.
- [x] AC-35 (RN-39, negativo) Dado un actor con `patients:manage` y la marca de psicólogo, entonces la respuesta del servidor no contiene ninguna nota y la pantalla dice «Notas ocultas».

### Fase 2B

- [x] AC-36 (RN-32, RN-30) Dado un paciente, con o sin paquetes, cuando recepción crea un paquete de 8 con el pago confirmado, entonces aparece en el cronograma y el listado, con `source` nulo, y hay una fila de historial con actor, `before` nulo, `after` y la confirmación de pago.
- [x] AC-37 (RN-32, negativo) Se rechazan sin escribir: `package` sin total, `per_session` con total, un total o frecuencia fuera de rango o no entero, y una clave desconocida.
- [x] AC-38 (RN-31, negativo) Crear un paquete, aumentar su total o cambiar su modalidad sin la confirmación de pago devuelve `paymentRequired` y no escribe, aunque se llame a la acción directamente. Bajar el total o cambiar la frecuencia no la exige.
- [x] AC-39 (RN-32, RN-30) Editar un paquete, importado o no, conserva `id`, `source` y `created_at` y registra anterior y nuevo; guardar sin cambios no escribe ni registra.
- [x] AC-40 (RN-32, negativo) Dado un paquete con 6 citas no reprogramadas, bajar el total a 5 devuelve `totalBelowSessions`; a 6 se guarda.
- [x] AC-41 (RN-36, negativo) Dado un paquete modificado por otra persona después de abrirlo, guardar devuelve `stale` y conserva el cambio de la otra persona.
- [x] AC-42 (RN-37) Dado un paquete de la app de 8 sin citas, está en curso junto a uno importado con pendientes; con 8 citas no reprogramadas y ninguna pendiente deja de estarlo, salvo que sea el último y no haya otro.
- [x] AC-43 (RN-12, negativo) Psicólogo, `user` y sin sesión no crean ni editan paquetes por ninguna acción.

- [x] AC-65 (RN-02) Dada una carga del listado en curso (búsqueda o cambio de página), cuando se guarda la fecha de nacimiento, entonces al terminar la carga la fila muestra la edad guardada, no un dato anterior, y el listado no queda marcado como ocupado.
- [x] AC-66 (sugerencias de la Fase 2) `formatDate` y `usageText` quedan definidos una sola vez en `modules/patients/`, `onSaved` es obligatorio y `PatientsPage` exige el tipo de fila; el listado, el cronograma y la ficha muestran los mismos textos que antes y los tests existentes pasan sin cambiar sus textos esperados.

AC-44 pasó a la Fase 2D.

### Fase 2C

- [ ] AC-56 (RN-41, RN-17) Dada la 0014 con citas cargadas, cuando se aplica la 0017, entonces esas citas quedan con 40 minutos, sin marca grupal ni participantes y sin otro cambio; la base rechaza una duración de 0 y un participante repetido o inexistente; el importador sigue cargando sin cambios; y el rollback devuelve el esquema de 0014.
- [ ] AC-57 (RN-41, negativo) Se rechazan sin escribir una duración ausente o distinta de 40, 60 u 80 y una cita que terminaría después de medianoche; 23:20 con 40 minutos se guarda. El formulario propone 40.
- [ ] AC-45 (RN-33, RN-30) Dada una cita nueva válida, entonces queda `pending`, con su duración, con la siguiente `position`, `professional_id`, el nombre en `therapist` y `time_text` nulo; se ve en su orden y hay historial con `before` nulo.
- [ ] AC-46 (RN-33, RN-30) Cambiar fecha, hora, duración, terapia, psicólogo o notas de una cita pendiente conserva `id` y `position` y registra anterior y nuevo; guardar sin cambios no escribe; una importada incompleta admite editar solo un dato.
- [ ] AC-47 (RN-33, negativo) Se rechazan sin escribir: alta sin fecha, hora, terapia o psicólogo; vaciar un dato existente distinto de las notas; y un psicólogo inexistente o que no es profesional.
- [ ] AC-48 (RN-31, negativo) Sin confirmar el pago se rechaza con `paymentRequired`: una cita en un paquete importado o por sesión, una por encima del total, y completar la fecha u hora que faltaba en un paquete importado. Una cita dentro del total de un paquete de la app se guarda sin pedirlo.
- [ ] AC-49 (RN-34, RN-44, negativo) Dado un psicólogo con una cita no reprogramada de 10:00 a 10:40, otra de otro paciente a las 10:00, a las 10:20, a las 10:40, a las 10:49 o a las 9:40 con 60 minutos devuelve `professionalConflict` sin nombrarlo; a las 10:50, o a las 9:10 con 40, se guarda (a las 9:11, no); si la existente está reprogramada, no hay cruce. Alargar una cita hasta dejar menos de 10 minutos antes de la siguiente también se rechaza. Editar solo las notas de una importada ya cruzada se guarda. La duración guardada no incluye los 10 minutos.
- [ ] AC-50 (RN-34, negativo) Dos citas del mismo paciente que se solapan devuelven `patientConflict`, aunque sean de paquetes y psicólogos distintos.
- [ ] AC-51 (RN-34, RN-36, negativo) Dadas dos altas simultáneas para el mismo psicólogo y fecha, a las 10:00 y a las 10:20, o dos ediciones que llevan allí citas distintas, entonces se guarda exactamente una, con una sola fila de historial. Dada una cita cambiada por otra persona, guardar devuelve `stale`.
- [ ] AC-52 (RN-35) Dado un paquete de 8 con 8 citas no reprogramadas, la novena devuelve `overTotal`; con la segunda confirmación y el pago se guarda y queda registrado.
- [ ] AC-53 (RN-38, negativo) El formulario muestra el estado sin control para cambiarlo y enviar `status` se rechaza. En una cita que no está `pending`, cambiar fecha, hora, duración, terapia o psicólogo devuelve `sessionClosed`; editar sus notas se guarda, y también completar un dato vacío si es importada. Si su asistencia se confirma después de abrirla, guardar se rechaza y conserva el estado nuevo.
- [ ] AC-54 (RN-39, negativo) Un actor con la marca de psicólogo edita la hora de una cita con notas: las notas se conservan, no aparecen en ninguna respuesta y enviar `notes` se rechaza.
- [ ] AC-55 (RN-12, negativo) Psicólogo, `user` y sin sesión no crean ni editan citas por ninguna acción.
- [ ] AC-62 (RN-44) Dadas dos citas importadas del mismo psicólogo con menos de 10 minutos entre ellas, entonces el cronograma marca las que correspondan según la pregunta 26, sin escribir en la base y sin impedir ver ni editar sus notas; cambiar fecha, hora, duración o psicólogo de una de ellas exige el margen.
- [ ] AC-63 (RN-45, RN-38, RN-30) Dada una cita importada `attended` con `therapist` y sin `professional_id`, vincularla guarda la cuenta, conserva el texto y el estado y registra quién, cuándo, antes y después; una `pending` sin psicólogo se completa igual. Cambiar un dato existente en la `attended` devuelve `sessionClosed` y no escribe.

### Fase 2D

- [ ] AC-58 (RN-42, RN-30) Dada una cita con dos participantes adicionales, entonces hay una sola fila de cita, el cronograma del titular muestra sus nombres, cuenta como una sesión del paquete y el historial guarda los ids; quitar uno registra anterior y nuevo.
- [ ] AC-59 (RN-42, negativo) Se rechazan sin escribir: el titular como adicional, un participante repetido, uno que no es paciente, más de 9, y cambiar participantes o la marca grupal en una cita que no está `pending`.
- [ ] AC-60 (RN-42, RN-34, negativo) Dado un paciente con una cita propia, agregarlo como participante a otra que se solapa devuelve `patientConflict`, y también crearle una cita que se solapa con una donde participa. Dos operaciones simultáneas de este tipo guardan solo una.
- [ ] AC-61 (RN-43) Dadas dos citas grupales de distintos pacientes, con igual psicólogo, fecha, inicio y duración, ambas se guardan. Devuelve `professionalConflict` si una no está marcada, si difiere el inicio o la duración, o al quitar la marca a una de ellas. Una grupal con participantes adicionales se rechaza.
- [ ] AC-64 (RN-44, negativo) Dadas dos grupales de 10:00 con 40 minutos del mismo psicólogo, ambas se guardan sin margen entre sí; otra cita suya a las 10:40 se rechaza y a las 10:50 se guarda; dos importadas marcadas como grupales con igual inicio y duración dejan de figurar como incumplimiento entre sí.
- [ ] AC-44 (RN-29) Dado un paciente cargado cuyo libro trae ahora otro bloque, un segundo `--apply` no agrega ni cambia nada suyo y lo cuenta; dado uno con un paquete de la app, se lista `appPackagesExist`, el código de salida es 1 y los demás se procesan; un paciente que falló antes sí se carga.

## Trazabilidad

| RN | Contrato o tabla | AC | Prueba |
|---|---|---|---|
| RN-01, RN-06, RN-07, RN-08 | `rules.mjs` | AC-01 a AC-03 | `rules.test.mjs` |
| RN-03, RN-04, RN-05, RN-10 | `load.mjs`, `review.json` | AC-04 a AC-06, AC-13, AC-33 | `load.test.mjs`, simulación real |
| RN-14 | `package_sessions.professional_id`, `load.mjs` | AC-13, AC-14 | `load.test.mjs` |
| RN-15 | `start_time`, `rules.mjs` | AC-15 | `rules.test.mjs`, `load.test.mjs` |
| RN-16 | `rules.mjs` | AC-16 | `rules.test.mjs`, `load.test.mjs` |
| RN-17 | migración | AC-18 (esquema); el contrato de lectura se verifica en la spec de horarios | revisión de la migración y base desechable |
| RN-02 | migración, tipos | AC-07, AC-08, AC-11 | `patients.service.test.ts`, `PatientsView.test.tsx` |
| RN-06 (en curso), RN-37 | `rules.mjs`, `load.mjs`, `created_at`; app: `packageRules.ts` | AC-32, AC-09, AC-42 | `rules.test.mjs`, `load.test.mjs`, `packageRules.test.ts` |
| RN-18 | `rules.mjs`, `review.json` (`packages`) | AC-19, AC-20 | `rules.test.mjs`, `load.test.mjs` |
| RN-19, RN-20, RN-21 | `rules.mjs` | AC-21 a AC-24 | `rules.test.mjs`, `load.test.mjs` |
| RN-22 | `rules.mjs`, `review.json` (`times`, `dates`) | AC-25, AC-26 | `rules.test.mjs`, `load.test.mjs` |
| RN-23, RN-26 | `rules.mjs`, `extract.py` (`hidden`) | AC-27, AC-30, AC-31 | `rules.test.mjs`, `load.test.mjs` |
| RN-24 | `rules.mjs`, `report.json` | AC-24, AC-28, AC-33 | `rules.test.mjs`, `load.test.mjs`, simulación real |
| RN-25 | `load.mjs`, `patient_packages.source` | AC-29 | `load.test.mjs` |
| RN-27 | `load.mjs` | AC-32, AC-33 | `load.test.mjs`, simulación real |
| RN-09, RN-13 | `PatientSchedule` | AC-09, AC-10 | `PatientsView.test.tsx` |
| RN-11 | `.gitignore` | AC-17 | `git check-ignore`, revisión del diff |
| RN-12 | acciones | AC-12, AC-43, AC-55 | `patients.actions.test.ts` |
| RN-28 | carga ejecutada | — (operativa) | `docs/evidence/environment.md` |
| RN-29 | `load.mjs` | AC-44 | `load.test.mjs` |
| RN-30 | `patient_changes` | AC-11, AC-34, AC-36, AC-39, AC-45, AC-46 | `patients.service.test.ts`, `packages.service.test.ts`, base desechable |
| RN-31 | `paymentVerified`, `packageRules.ts` | AC-38, AC-48 | `packageRules.test.ts`, `packages.service.test.ts`, formularios |
| RN-32 | `createPackageAction`, `updatePackageAction` | AC-36, AC-37, AC-39, AC-40 | `patients.schema.test.ts`, `packages.service.test.ts`, `PackageFormDialog.test.tsx` |
| RN-33 | `createSessionAction`, `updateSessionAction` | AC-45 a AC-47 | `patients.schema.test.ts`, `packages.service.test.ts`, `SessionFormDialog.test.tsx` |
| RN-34 | bloqueo y comprobación por solape | AC-49 a AC-51, AC-60, AC-61 | `packages.service.test.ts`, base desechable |
| RN-35 | `overTotal` | AC-52 | `packages.service.test.ts`, `SessionFormDialog.test.tsx` |
| RN-36 | `version` | AC-41, AC-51 | `packages.service.test.ts`, base desechable |
| RN-38 | `status`, `sessionClosed` | AC-53 | `patients.schema.test.ts`, `packages.service.test.ts`, `SessionFormDialog.test.tsx`, base desechable |
| RN-39 | `notesHidden` | AC-35, AC-54 | `patients.actions.test.ts` |
| RN-40 | no existe la acción | — | Revisión del diff |
| RN-41 | `duration_minutes` | AC-56, AC-57, AC-49 | `patients.schema.test.ts`, `packages.service.test.ts`, base desechable |
| RN-42 | `package_session_participants` | AC-58 a AC-60 | `patients.schema.test.ts`, `packages.service.test.ts`, `SessionFormDialog.test.tsx`, base desechable |
| RN-43 | `is_group` | AC-61 | `packages.service.test.ts`, `SessionFormDialog.test.tsx`, base desechable |
| RN-44 | comprobación de margen, `professionalConflict`, marca calculada | AC-49, AC-62, AC-64 | `packageRules.test.ts`, `packages.service.test.ts`, `PatientSchedule.test.tsx`, base desechable |
| RN-45 | `professional_id`, `updateSessionAction`, `patient_changes` | AC-63 | `packages.service.test.ts`, `SessionFormDialog.test.tsx`, base desechable |
| Sugerencias de la Fase 2 (RN-02, RN-09) | `formatDate`, `usageText`, `PatientsPage`, `onSaved` | AC-65, AC-66 | `PatientsView.test.tsx`, `packageRules.test.ts`, lint y build |

## Matriz de pruebas

| Cambio | Unit | Integración | E2E / manual | Seguridad | Migración / rollback |
|---|---|---|---|---|---|
| Esquema | — | Restricciones, únicos, nulos y `on delete set null` de `professional_id` | — | — | Aplicar y revertir solo en base local o desechable |
| Importador | Reglas (estados con tildes, ADELANTO, horas, advertencias) y carga (base simulada) | Carga del ejemplo inventado | Simulación sobre el Excel real | Sin datos en consola | — |
| Ajuste al Excel real (Fase 1B) | Bloques, columnas A–L, filas, horas, fechas y su contraste con `DIA`, conciliación y advertencias; carga con base simulada, incluido `sourceOwnedByOther` | Extracción de un libro inventado con una hoja oculta; orden por `created_at` en base desechable | AC-33, con `--offline` | Sin datos en consola | Sin cambios de esquema |
| Listado, cronograma y fecha (Fase 2) | En curso, usadas, servicio con base simulada, acciones y vista | Consultas sobre 0014 en base desechable | Smoke en escritorio y 390 px, teclado y foco al cerrar | Acceso por rol, marca de psicólogo, notas ausentes de la respuesta | — |
| Paquetes y sugerencias (Fase 2B) | Esquemas, reglas (incluido `usageText`), servicio con base simulada, acciones, formulario y vista (AC-65, AC-66) | Escritura con historial, `stale` y fallo del historial en base desechable o aislada | Feliz y negativo, en entorno aislado | Acceso por rol, llamada directa sin pago | — |
| Citas y duración (Fase 2C) | Esquemas (duración, medianoche, `status` rechazado), reglas, servicio, acciones y formulario | En base desechable: solape parcial, contiguo y por duración; dos conexiones simultáneas con distinta hora de inicio; asistencia confirmada durante una edición | Feliz, cruce, fuera del total y diálogo sobre diálogo | Acceso por rol, notas, llamada directa sin pago, `status` enviado | 0017 sobre 0014 con citas cargadas y su rollback (AC-56), solo en base local o desechable |
| Participantes, grupal e importador (Fase 2D) | Esquemas, servicio, acciones, formulario y cronograma; importador con base simulada | En base desechable: cruces por participante, grupal y dos altas simultáneas con un paciente en común | Agregar y quitar participantes; grupal | Acceso por rol; el aviso de cruce no nombra a nadie | Sin cambios de esquema |

Las pruebas con la base simulada no ejecutan el SQL. **Toda prueba contra una base, también las de la Fase 2B, usa una base desechable o aislada de producción, nunca `ep-noisy-pond`.** La base desechable requiere una orden expresa; sin ella, sus casos (en la 2B: escritura con historial, `stale` y fallo del historial; después, AC-51, AC-56 y AC-60) figuran como NO EJECUTADO y deben probarse antes de desplegar la fase en producción.

Aplicar la migración o cargar datos en la base de MADRE requiere una orden expresa; esta spec no la autoriza.

## Archivos sensibles

Ninguno en la fase actual (Fase 2B), ni en la 2D: no hay migración nueva ni cambios en `lib/`. La Fase 2C sí lleva una, la 0017: su ruta se agrega aquí al activar esa fase (ver su plan) y hasta entonces no está autorizada. La migración 0014 está en el commit `ac33fe9` y no se edita: `git hash-object` debe seguir dando `a0eb070a998b840d15d07c21ddd1b69af34361d5` (verificado el 2026-12-30).

## Precondiciones y pendientes de entorno

No son tareas del developer. Detalle en `docs/evidence/environment.md`, «Pendientes del entorno».

- `ep-noisy-pond` es **producción**, con datos reales de menores. No se usa para desarrollo, pruebas ni UAT.
- El `.env.local` de este worktree **sigue apuntando a producción** (verificado por el usuario el 31/12/2026). Mientras siga así no se ejecuta aquí la app, ni migraciones, ni scripts que conecten a la base. Los tests unitarios con la base simulada no la necesitan.

| Pendiente | Responsable | Bloquea |
|---|---|---|
| Pasar los `.env.local` de los worktrees a la rama «pruebas» de Neon | Usuario | Probar en local y la UAT de la 2B |
| Confirmar que la rama «pruebas» se creó antes de la carga; si fue después, puede tener datos reales y no sirve como entorno aislado | Usuario | Anotarla como entorno aislado |
| Instancia de Clerk de producción | Usuario | Cuentas reales para vincular (RN-45) |
| Cuentas de prueba: retirar su acceso | Usuario | Vincular solo cuentas reales |
| Horarios y plantillas inventados en producción | Horarios | Que horarios muestre citas reales |
| Borrado de los demás pacientes inventados | Usuario | Listado de producción limpio |

La UAT de la 2B exige un entorno aislado y una anotación nueva; la excepción de la Fase 2 no se extiende.

## Plan de tareas

### Fase 1

- [x] T1 — migración y fecha opcional · archivos: `db/migrations/0014_patient_packages.sql`, `modules/patients/types/patients.types.ts`, `modules/patients/services/patients.service.ts`, `modules/patients/services/patients.service.test.ts`, `modules/patients/components/PatientSummary.tsx`, `modules/patients/components/PatientsView.tsx`, `modules/patients/components/PatientsView.test.tsx`, `.gitignore` (conservar la línea `/docs/matriz.xlsx` sin commitear y agregar `/docs/~$matriz.xlsx` y `/scripts/patients-import/data/`) · depende de: — · secuencial (base) · AC-07, AC-08, AC-17, AC-18
- [x] T2 — reglas de importación · archivos: `scripts/patients-import/rules.mjs`, `scripts/patients-import/rules.test.mjs` · depende de: T1 · secuencial · AC-01 a AC-03, AC-15, AC-16
- [x] T3 — extractor y carga · archivos: `scripts/patients-import/extract.py`, `scripts/patients-import/load.mjs`, `scripts/patients-import/load.test.mjs` · depende de: T2 · secuencial · AC-04 a AC-06, AC-13 a AC-16

### Fase 1B

Cinco archivos, los mismos de T2 y T3; por eso todo es secuencial. Los tests de la Fase 1 que contradicen una regla nueva se ajustan y se nombran en el informe: la fila con solo número (RN-21) y la hoja de otra persona (RN-23).

- [x] T6 — bloques, títulos, columnas y filas; agrega los títulos `SESIÓN` (y `N°`, que ya usa un test de la Fase 1) y `DIA`, y limita la lectura a A–H · archivos: `scripts/patients-import/rules.mjs`, `scripts/patients-import/rules.test.mjs` · depende de: T3 · secuencial (base) · AC-19, AC-21 a AC-24
- [x] T7 — horas, fechas y contraste con `DIA`, conciliación con filas de pagos, y comparación con `N°` y `PAQUETE` de `BASE` · archivos: `scripts/patients-import/rules.mjs`, `scripts/patients-import/rules.test.mjs`, `scripts/patients-import/extract.py` · depende de: T6 · secuencial · AC-24 (conciliación), AC-25 a AC-28, AC-30, AC-32 (en curso)
- [x] T8 — revisión ampliada (incluye `weekdayMismatch` sobre la fecha confirmada), `--offline`, conciliación en consola y carga · archivos: `scripts/patients-import/rules.mjs`, `scripts/patients-import/rules.test.mjs`, `scripts/patients-import/load.mjs`, `scripts/patients-import/load.test.mjs` · depende de: T7 · secuencial · AC-20, AC-23, AC-25, AC-26, AC-28, AC-29, AC-31, AC-32
- [x] T9 — simulación sobre el Excel real · archivos: ninguno versionado (solo `scripts/patients-import/data/`, ignorada) · depende de: T8 · secuencial · la ejecuta el usuario, o el developer con su orden expresa; como evidencia se copia solo la consola; un error fuera de los previstos en AC-33 vuelve a esta spec antes de tocar las reglas · AC-33

### Fase 2

Ver paquetes y citas, y completar la fecha. 15 archivos. T4 y T5 se redefinieron el 2026-12-30, sin haber empezado.

- [x] T4 — reglas y lecturas de paquetes · archivos: `modules/patients/types/patients.types.ts`, `modules/patients/utils/packageRules.ts`, `modules/patients/utils/packageRules.test.ts`, `modules/patients/services/packages.service.ts`, `modules/patients/services/packages.service.test.ts` · depende de: T9 · secuencial (base) · AC-09, AC-10
- [x] T5 — listado con paquetes, fecha de nacimiento y acciones · archivos: `modules/patients/services/patients.service.ts`, `modules/patients/services/patients.service.test.ts`, `modules/patients/schemas/patients.schema.ts`, `modules/patients/actions/patients.actions.ts`, `modules/patients/actions/patients.actions.test.ts` · depende de: T4 · secuencial · AC-09, AC-11, AC-12, AC-34, AC-35
- [x] T10 — diálogo de cronograma · archivos: `modules/patients/components/PatientSchedule.tsx` · depende de: T5 · paralelo (con T11) · AC-10, AC-35
- [x] T11 — completar la fecha en la ficha · archivos: `modules/patients/components/PatientDetailSheet.tsx` · depende de: T5 · paralelo (con T10) · AC-11, AC-34
- [x] T12 — columnas del listado e integración; prueba también el diálogo y la ficha · archivos: `modules/patients/components/PatientsView.tsx`, `modules/patients/components/PatientsView.test.tsx`, `app/dashboard/patients/page.test.tsx` · depende de: T10, T11 · secuencial · AC-09 a AC-11, AC-34, AC-35

### Fase 2B

Crear y editar paquetes, y las 3 sugerencias pospuestas (T27). 5 tareas, 16 archivos, 5 de ellos tests. Sin migración, dependencias ni componentes shadcn nuevos. T15 (importador) sigue en la Fase 2D.

Orden: T13; después, en paralelo, la rama T14 → T16 y T27 (archivos disjuntos entre sí); por último T17, que comparte `PatientSchedule.tsx`, `PatientsView.tsx` y su test con T27 y por eso va después.

- [x] T13 — esquemas y reglas de paquete (en curso de la app, exigencia de pago), y las piezas compartidas de T27: `usageText` en `packageRules.ts` y `PatientsPage` sin tipo de fila por defecto · archivos: `modules/patients/types/patients.types.ts`, `modules/patients/schemas/patients.schema.ts`, `modules/patients/schemas/patients.schema.test.ts`, `modules/patients/utils/packageRules.ts`, `modules/patients/utils/packageRules.test.ts` · depende de: T12 · secuencial (base) · AC-37, AC-38, AC-42
- [x] T14 — escritura con historial y acciones · archivos: `modules/patients/services/packages.service.ts`, `modules/patients/services/packages.service.test.ts`, `modules/patients/actions/patients.actions.ts`, `modules/patients/actions/patients.actions.test.ts` · depende de: T13 · paralelo (con T27) · AC-36, AC-38 a AC-43
- [x] T16 — formulario de paquete · archivos: `modules/patients/components/PackageFormDialog.tsx`, `modules/patients/components/PackageFormDialog.test.tsx` · depende de: T14 · paralelo (con T27) · AC-36 a AC-41
- [x] T27 — sugerencias pospuestas de la Fase 2: listado en curso al guardar la fecha, una sola definición de `formatDate` y `usageText`, y `onSaved` obligatorio · archivos: `modules/patients/components/PatientSummary.tsx`, `modules/patients/components/PatientDetailSheet.tsx`, `modules/patients/components/PatientSchedule.tsx`, `modules/patients/components/PatientsView.tsx`, `modules/patients/components/PatientsView.test.tsx` · depende de: T13 · paralelo (con T14 y T16) · AC-65, AC-66
- [x] T17 — crear y editar desde el cronograma, también sin paquetes; el listado se actualiza al guardar · archivos: `modules/patients/components/PatientSchedule.tsx`, `modules/patients/components/PatientsView.tsx`, `modules/patients/components/PatientsView.test.tsx` · depende de: T16, T27 · secuencial · AC-36, AC-39

### Fase 2C

Crear y editar citas con su duración. 15 archivos. Antes de empezarla:

1. Enviar el «Aviso a horarios», acordar lo pendiente de la pregunta 13 y responder las preguntas 14 a 17, 21, 22 y 26, que pueden cambiar la 0017 o sus reglas.
2. Comprobar que 0017 siga libre en todas las ramas.
3. Actualizar `Fase actual`, agregar a «Archivos sensibles» la línea con la ruta de la migración 0017 y volver a aprobar.

Horarios espera la 0017 para mostrar citas; T18 no depende del código de las Fases 2 y 2B, así que puede adelantarse como fase propia si el usuario lo pide.

- [ ] T18 — base: migración 0017 e instalación de `Textarea` · archivos: `db/migrations/0017_session_duration_participants.sql`, `components/ui/textarea.tsx` · depende de: T17 · secuencial (base) · AC-46, AC-56
- [ ] T19 — esquemas y reglas de cita · archivos: `modules/patients/types/patients.types.ts`, `modules/patients/schemas/patients.schema.ts`, `modules/patients/schemas/patients.schema.test.ts`, `modules/patients/utils/packageRules.ts`, `modules/patients/utils/packageRules.test.ts` · depende de: T18 · secuencial · AC-47, AC-48, AC-49, AC-53, AC-57, AC-62
- [ ] T20 — escritura con cruces por solape, historial y acciones · archivos: `modules/patients/services/packages.service.ts`, `modules/patients/services/packages.service.test.ts`, `modules/patients/actions/patients.actions.ts`, `modules/patients/actions/patients.actions.test.ts` · depende de: T19 · secuencial · AC-45 a AC-55, AC-62, AC-63
- [ ] T21 — formulario de cita · archivos: `modules/patients/components/SessionFormDialog.tsx`, `modules/patients/components/SessionFormDialog.test.tsx` · depende de: T20 · secuencial · AC-45 a AC-50, AC-52 a AC-54, AC-57, AC-63
- [ ] T22 — crear y editar desde el cronograma, que muestra la duración; no cambia las props que recibe de `PatientsView` · archivos: `modules/patients/components/PatientSchedule.tsx`, `modules/patients/components/PatientSchedule.test.tsx` · depende de: T21 · secuencial · AC-45, AC-46, AC-53, AC-62

### Fase 2D

Participantes, sesión grupal y protección del importador. 13 archivos. Usa la 0017, sin editarla. Al empezarla, actualizar `Fase actual`, quitar la ruta de la 0017 de «Archivos sensibles» y volver a aprobar.

- [ ] T23 — esquemas de participantes y grupal · archivos: `modules/patients/types/patients.types.ts`, `modules/patients/schemas/patients.schema.ts`, `modules/patients/schemas/patients.schema.test.ts` · depende de: T22 · secuencial (base) · AC-59, AC-61
- [ ] T24 — lectura y escritura de participantes, y cruces por participante y grupal · archivos: `modules/patients/services/packages.service.ts`, `modules/patients/services/packages.service.test.ts`, `modules/patients/actions/patients.actions.ts`, `modules/patients/actions/patients.actions.test.ts` · depende de: T23 · secuencial · AC-58 a AC-61, AC-64
- [ ] T25 — participantes y marca grupal en el formulario · archivos: `modules/patients/components/SessionFormDialog.tsx`, `modules/patients/components/SessionFormDialog.test.tsx` · depende de: T24 · secuencial · AC-58, AC-59, AC-61
- [ ] T26 — participantes en el cronograma · archivos: `modules/patients/components/PatientSchedule.tsx`, `modules/patients/components/PatientSchedule.test.tsx` · depende de: T25 · secuencial · AC-58
- [ ] T15 — el importador respeta lo ya cargado y lo creado en la app; el mensaje "Paquetes omitidos" se ajusta y se nombran los tests cambiados · archivos: `scripts/patients-import/load.mjs`, `scripts/patients-import/load.test.mjs` · depende de: T22 · paralelo (con T23 a T26) · AC-44

## Preguntas abiertas

Aprobar la spec acepta las propuestas.

1. **Recuperación y sesiones usadas.** El flujo B09 pide consumo único ("Conservar historial y controlar consumo único"), pero el Excel no dice qué sesión original recupera cada fila RECUPERO. Propuesta: RECUPERO no suma (la original ya cuenta si figura como falta). Riesgo: si la original figura como REPROGRAMADO, se cuenta de menos. Alternativa: que RECUPERO sume, con riesgo de doble consumo.
2. **Dónde se marca la asistencia tras la carga. SUSTITUIDA (pedido del 2026-12-30).** En la app cuando horarios entregue la asistencia (RN-38); mientras tanto, en el Excel (pregunta 25).
3. **ADELANTO y reprogramación tardía.** Ninguna fuente define si ADELANTO ya se atendió; el pendiente #14 de `10_Decisiones` sigue abierto para los estados de asistencia. Además, el flujo consume la sesión si el aviso fue de menos de 24 h y el Excel no registra el aviso. Propuesta: ADELANTO y REPROGRAMADO no suman; se guardan como estados propios, así que cambiar la cuenta no exige recargar.
4. **Sesión grupal en el Excel.** No hay un marcador verificado en la matriz. Propuesta: no reconocerla en la carga y marcarla después en la app (RN-42, RN-43); la advertencia RN-16 lista todos los cruces y el usuario descarta los grupales. ¿Cómo se anota una sesión grupal, de pareja o de familia?
5. **Volver a importar. CERRADA (pedido del 2026-12-30).** No se reimporta: la carga única ya se hizo y lo que falte o cambie se completa a mano en la app (RN-28, RN-29).
6. **"Sesiones" en paquetes por sesión.** Propuesta: "N usadas", sin total.
7. **Confirmación del archivo de revisión.** Propuesta: se genera con `confirmed: false` y el usuario lo cambia a `true` a mano; `--apply` exige además que corresponda al mismo `extracted.json` (huella guardada en la revisión).
8. **Actor y trazabilidad.** Propuesta: `--apply` exige `--actor <correo>` de una cuenta activa `admin` o `superadmin` y guarda su id en `actor_id`. Se traza todo, no solo el paciente: por cada paciente cargado, una fila en `patient_changes` cuyo `after` incluye la persona (creada o reutilizada), sus paquetes y sesiones; la agenda, al editar sesiones, deberá registrar cada cambio con antes y después. ¿Basta con esa fila por paciente o se requiere una por paquete y sesión? En la app hay una fila por cada alta o cambio (RN-30).
9. **Hojas sin enlace.** Hay hojas ocultas, sin enlace desde `BASE`, con sesiones de un paciente activo. Propuesta: no se importan y la simulación las lista (RN-26); si alguna debe entrar, se enlaza en `BASE`. ¿Son historial antiguo o falta el enlace?
10. **Un activo que no puede resolverse. CERRADA (usuario, en la carga).** Se considera inactivo y no se carga (RN-01): se cargaron 27.
11. **Títulos de columna reales. CERRADA (2026-12-30).** Respondida con la lectura del Excel: ver "Estructura real del Excel". Las dos columnas que faltaban son `SESIÓN` (A) y `DIA` (C); en `BASE`, el código no tiene título y no se usa, y el paquete es `PAQUETE`.

Nuevas (2026-12-30). La 18 afecta a la Fase 2, igual que las 1, 3 y 6; las demás, a la 2B, la 2C o la 2D.

12. **Pago (2B y 2C).** ¿Basta con que recepción confirme «Pago verificado» para guardar? Propuesta: RN-31, sin importe, medio ni comprobante. Consecuencia: queda quién lo confirmó y cuándo, pero la app no sabe cuánto se pagó ni qué cuota falta; depende de lo que declare recepción. De las reservas importadas no se sabe si estaban pagadas. Alternativa: esperar al módulo de pagos (INC-07), lo que retrasa dejar el Excel.
13. **Quién escribe el estado y el horario de una cita (2C). Parcialmente cerrada.** Que la asistencia es de horarios ya está decidido, y también la protección de `attended` y `missed` con su excepción (RN-38). Queda por acordar el resto. Propuesta: la tabla de RN-38 (pacientes crea en `pending`; horarios escribe `attended`, `missed` y la vuelta a `pending`; los otros tres quedan solo en lo importado) y que pacientes escriba siempre fecha y hora, también al aceptarse una solicitud de cambio (RN-17). Consecuencias: corregir una cita con asistencia confirmada pide dos pasos, y hasta que horarios entregue la asistencia ninguna cita de la app puede pasar de pendiente; con la carga ya hecha, la asistencia se sigue anotando en el Excel (pregunta 25).
14. **Borrar o anular (2B y 2C).** El pedido no lo menciona. Propuesta: no incluirlo. Consecuencia: un paquete o cita creados por error solo se corrigen editándolos, y una cancelación con aviso no tiene estado propio: su horario sigue ocupado hasta cambiarle la fecha. Añadir "anulada" cambia el esquema: conviene decidirlo antes de escribir la 0017.
15. **Sesión grupal (2D).** Pareja y familia ya están decididas: una cita compartida (DEC-21, RN-42). Falta la grupal, cuyos participantes y cobro siguen abiertos (#6). Propuesta: una cita por paciente, cada una en su paquete y marcada (RN-43). Consecuencia: cada uno consume y paga lo suyo. Alternativa: una sola cita con participantes, como en pareja; entonces solo consumiría el paquete del titular. Relacionada con la 4.
16. **Duración (2C).** ¿Sirve elegir entre 40, 60 y 80 minutos, con 40 propuesto, y dejar en 40 todas las importadas? Propuesta: sí (RN-41). Consecuencias: recepción debe cambiarla a mano cuando no sea 40; una importada que dure más ocupará de menos en la agenda hasta corregirla. La simulación del Excel sigue listando solo cruces a la misma hora (RN-16): los solapes parciales importados no se avisan. Alternativa: duración fija por servicio, que exige decidir #7.
17. **Servicio del paquete (2B).** La tabla no guarda el servicio contratado. Propuesta: mostrar las terapias de sus citas, como texto y sin vínculo al catálogo (RN-08). Consecuencia: un paquete nuevo sin citas no dice qué servicio es. Guardarlo cambia el esquema: conviene decidirlo antes de escribir la 0017.
18. **Notas y personal que también es psicólogo (Fase 2).** Propuesta: ocultárselas (RN-39), por la regla de que el psicólogo no las ve. Consecuencia: si quien atiende recepción tiene esa marca, no podrá leer ni escribir notas. Es la pregunta 58 de horarios, aún sin decidir.
19. **Citas en serie (2C).** Propuesta: crear una por una; la serie recurrente (DEC-30) es de INC-04B. Consecuencia: un paquete de 8 requiere 8 altas.
20. **Horario del psicólogo (2C).** Propuesta: no comprobar si envió esa disponibilidad, porque su alcance frente a DEC-26 sigue sin decidir. Consecuencia: se puede reservar fuera de su horario.
21. **Participantes (2D).** ¿Basta con guardar quiénes participan, hasta 9 además del titular, sin su rol ni si es pareja o familia? Propuesta: sí (RN-42); el 9 es un tope técnico, sin fuente. Consecuencias: la cita se ve solo en el cronograma del titular, no en el de los demás; y si el Excel trae la misma sesión en las hojas de dos pacientes, quedan dos citas que no se pueden unir, porque no hay borrado (pregunta 14).

Nuevas tras la carga (31/12/2026). Afectan a la 2B las 24 y 25; la 23, a la 2D; la 22 y la 26, a la 2C.

22. **Vinculación masiva de psicólogos.** Cita por cita queda en la 2C (RN-45), pero son cientos de citas. Propuesta: una Fase 2E, después de la 2C y con las cuentas reales creadas, que vincule todas las citas de un mismo texto de `therapist` a una cuenta, con historial por cita y sin cambiar el texto; las 236 sin psicólogo se completan una por una. Sin tareas ni AC aprobables hasta que la confirmes. Alternativa: hacerlo solo cita por cita.
23. **¿Sigue haciendo falta T15?** Propuesta: sí, se mantiene en la 2D como protección contra un `--apply` accidental. Alternativa: quitar T15 y AC-44 y dejar solo la regla operativa de RN-29.
24. **Paso a mano de los cambios del Excel.** ¿Quién los pasa, cuándo y cómo se sabe que no falta ninguno? Propuesta: recepción marca en el Excel cada cambio pasado, con fecha y nombre; los paquetes nuevos o cambiados se pasan al publicar la 2B y las citas al publicar la 2C, y desde entonces no se vuelve a anotar lo que la app ya permite. Antes de publicar la 2C se coteja el Excel una vez. Ante una diferencia con un dato ya editado en la app, manda lo que recepción confirme y queda en el historial. Ojo: las 82 celdas corregidas antes de la carga están en una copia, no en el Excel original.
25. **Asistencia anotada en el Excel.** Pacientes no puede escribir `status` (RN-38). Propuesta: sigue en el Excel hasta que horarios entregue la asistencia, y recepción la registra allí, incluida la atrasada. Consecuencia: hasta entonces «usadas» no refleja las sesiones posteriores a la carga. ¿Puede horarios registrar asistencia de fechas pasadas y de citas sin psicólogo vinculado?
26. **Cómo se marcan las citas del Excel sin los 10 minutos (2C).** Propuesta: se calcula al mostrar, sin columna ni escritura; una etiqueta «Menos de 10 min entre citas» (`Badge`) en el cronograma, solo en citas importadas `pending`; se compara por `professional_id` o, si está vacío, por el texto `therapist`; las sin psicólogo, fecha u hora no se marcan. Las reales de grupo quedarán marcadas hasta señalarlas en la 2D. Además: (a) al crear o mover una cita cerca de una importada sin vincular, propuesta: no bloquear (no hay cuenta que comparar); (b) al completar datos vacíos de una importada `attended` o `missed` que quede sin margen o solapada, propuesta: guardar y marcar, porque registra lo que ya ocurrió.

## Definition of Done

Fase 1B: además de lo siguiente, la salida de consola de AC-33 consta en el veredicto y la migración 0014 conserva su huella. Cerrar la fase no autoriza `--apply` sobre la base real.

Fases 2 a 2D: 0014 conserva su huella, y ninguna autoriza migrar, desplegar ni volver a cargar el Excel. La carga ya se hizo (RN-28), así que cada fase escribirá sobre datos reales al desplegarse: sus pruebas en base desechable se ejecutan antes, y el despliegue requiere una orden expresa.

AC de la fase con evidencia en el veredicto del reviewer; lo no ejecutado de la matriz figura como NO EJECUTADO con su motivo.
