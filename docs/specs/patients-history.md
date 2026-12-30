# Pacientes activos: paquete y cronograma

- Módulo: patients
- Estado: aprobado
- ID: SPEC-patients-history
- Riesgo: alto (datos personales y de salud de menores, esquema y migración, escritura en la base real)
- Ruta: SDD-ADVANCED (disparadores: datos personales y de salud, esquema y migración)
- Fase actual: Fase 1B
- Depende de: `docs/specs/patients-identification.md` (INC-02, integrado en `main`)

## Objetivo

Registrar en la base de datos los 28 pacientes activos de la matriz de Excel y que recepción vea, por cada uno, el servicio contratado, la cantidad de sesiones y su cronograma con el detalle.

Pedido del usuario: "por cada paciente se ve el servicio contratado, la cantidad de sesiones y si tiene cronograma y este cronograma se puede hacer clic y ver en detalle".

Decisiones del usuario (2026-12-30): primera entrega = los 28 activos completos; la fecha de nacimiento queda opcional en los importados; un paciente puede llevar paquetes en paralelo (dos terapias) y se muestran todos los que están en curso, cada uno con sus sesiones usadas / total.

La Fase 1 se aprobó con datos inventados. El análisis del Excel real mostró que sus reglas no alcanzan, y la Fase 1B las ajusta antes de cargar nada. Sustituye "el vigente es el último" de la versión aprobada (RN-06, RN-09, AC-09).

Esta spec sustituye, solo para los pacientes importados, dos puntos de SPEC-patients: "no incluye importar la matriz histórica" y la obligatoriedad de la fecha de nacimiento (RN-05). La spec anterior no se edita.

## Alcance y reglas

- Incluye:
  - Fase 1: tablas de paquete, sesiones y cambios; fecha de nacimiento opcional; terapeuta vinculado a su cuenta y hora normalizada; importador con simulación y advertencias.
  - Fase 1B: ajuste del importador al Excel real (RN-18 a RN-27), sin cambios de esquema ni de pantalla.
  - Fase 2: columnas Paquete, Sesiones y Cronograma en "Pacientes"; diálogo de cronograma; completar la fecha de nacimiento desde la ficha.
- No incluye: pagos, precios ni cuotas (las columnas I en adelante de cada cronograma se excluyen a propósito, RN-20); apoderado, celular o correo (INC-07); marcar asistencia o editar sesiones; importar pacientes inactivos; corregir el Excel desde el importador; agenda (esta entrega solo deja sus datos listos, RN-17).

Reglas:

- RN-01: se importan solo las filas `ACTIVO` de la hoja `BASE`; el cronograma de cada una es la hoja a la que apunta su enlace.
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
- RN-12: en la pantalla de Pacientes, ver el paquete y el cronograma y completar la fecha exige `patients:manage`, verificado en el servidor. Que el psicólogo lea sus propias citas (`professional_id` = su cuenta) lo define la spec de horarios (`availability-weekly-submission`), incluido qué permiso se usa, verificado en el servidor; esta spec no lo implementa ni lo prohíbe.
- RN-13: en esta entrega las sesiones son de solo lectura; la asistencia se sigue anotando en el Excel (**supuesto**, pregunta 2). El `status` importado es lo que decía el Excel: no equivale a una asistencia confirmada por recepción, por sí solo no cuenta para el pago al psicólogo y no indica si la cuota estaba pagada.
- RN-14: cada sesión guarda el terapeuta como texto (`therapist`) y `professional_id`, nulo permitido. El vínculo texto → cuenta sale solo del archivo de revisión; la primera corrida lista los textos distintos y las cuentas profesionales disponibles (misma condición que disponibilidad: no revocada, `psychologist`, o `is_psychologist` con rol `reception`, `admin` o `superadmin`). Un id que no cumpla bloquea `--apply`; sin vínculo se carga nulo y se cuenta en el reporte (esas sesiones no podrán bloquear agenda).
- RN-15: se conserva `time_text` tal cual y se guarda `start_time` (hora de inicio, hora de Lima). Si el texto no permite saber la hora sin adivinar (por ejemplo, sin indicar mañana o tarde), la primera corrida la propone en el archivo de revisión y el usuario la confirma. Texto ilegible o sin confirmar: `start_time` nulo y se lista, sin bloquear.
- RN-16: la simulación lista, sin bloquear: (a) paquetes con total cuyas sesiones no reprogramadas superan ese total; (b) sesiones no reprogramadas de dos o más pacientes distintos con el mismo terapeuta (`professional_id`, o el texto normalizado si no hay vínculo), fecha y `start_time`. Las sesiones sin fecha, hora o terapeuta no se cruzan. La regla del roadmap es un paciente por psicólogo y hora, salvo sesión grupal, de pareja o familia: (b) lista los posibles incumplimientos, no los resuelve. Ver pregunta 4.
- RN-17 (regla de diseño): `package_sessions` es el origen de las citas de la agenda. La agenda extenderá esta tabla (columnas o tablas hijas que apunten a `package_sessions.id`, como participantes o la sesión que se recupera); no se creará una tabla de citas paralela. Contrato de conexión con horarios:
  - La agenda lee `professional_id`, `session_date`, `start_time`, `status`, `therapy` y el paciente a través de `package_id` → `patient_packages.patient_id`. También están `billing` y `total_sessions`, pero «Sesión 5 de 8» no sale de `position` (es el orden en la hoja): la numeración la define horarios.
  - `notes` puede contener datos clínicos: no se envía a ninguna pantalla del psicólogo, tampoco desde la copia que guarda `patient_changes`. El psicólogo nunca ve diagnóstico, motivo ni cobros.
  - El psicólogo ve sus citas en dos pantallas, «Mi día» y «Mi horario». Las dos leen las mismas filas de `package_sessions`, con las columnas del primer punto y el mismo filtro: solo las propias (`professional_id` = su cuenta). Implementar ambas corresponde a la spec de horarios.
  - Una sesión sin `professional_id` no aparece en ninguna de las dos; sin `session_date` o `start_time` no puede ubicarse en la agenda. Quién las detecta y cómo se avisan lo decide horarios.
  - Una sesión importada no se contrasta con el horario enviado o confirmado del psicólogo. Si puede haber citas fuera de semanas confirmadas (DEC-26) sigue pendiente en el roadmap.
  - Duración, participantes, solicitudes de cambio y confirmación de asistencia no están en esta entrega. Su diseño lo decide horarios, en migraciones propias con otro número que `0015`, ya reservada para la confirmación semanal (`0015_availability_confirmations.sql`).
  - Cambios de cita: las solicitudes son bidireccionales; recepción o el psicólogo la inician y la otra parte responde (indicado por el usuario, 2026-12-30). Que recepción ejecute el cambio final sigue como supuesto de horarios (pregunta 44 de su spec). Esta spec no implementa solicitudes. Una cita fuera del plan cabe en el esquema como paquete `per_session` con `source` nulo; si se usa así lo decide horarios.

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

## Actores y matriz de acceso

| Actor o rol | Recurso o acción | Permitido | Condición |
|---|---|---|---|
| Recepción, admin, superadmin | Pantalla de Pacientes: ver paquete y cronograma; completar fecha | Sí | `patients:manage` |
| Psicólogo, `user`, sin sesión | Lo anterior | No | La lectura de las citas propias del psicólogo la define la spec de horarios (RN-12) |
| Usuario responsable, en su terminal | Ejecutar el importador | Sí | Orden expresa para la base real |

## Diseño y dependencias

Sin dependencias de `package.json` ni componentes shadcn nuevos. El extractor usa Python con `openpyxl`, instalado en la máquina de quien importa.

- `scripts/patients-import/extract.py` (nuevo): `docs/matriz.xlsx` → `scripts/patients-import/data/extracted.json` con las celdas tal cual. Sin reglas.
- `scripts/patients-import/rules.mjs` (nuevo): bloques, estados, fechas, horas, propuesta de nombres, validaciones y advertencias. Puro y probado.
- `scripts/patients-import/load.mjs` (nuevo, patrón de `scripts/db-migrate.mjs`): la primera corrida genera `scripts/patients-import/data/review.json` (sin sobrescribir uno existente) y el reporte; lee de la base las cuentas profesionales; con `--apply` escribe usando el archivo revisado.
- Fase 1B, sobre lo existente:
  - `rules.mjs`: RN-18 a RN-24 y RN-26, dentro de `readSheet`, `parseTime`, `parseDate`, `parseWorkbook` y `applyReview`. Sigue puro.
  - `extract.py`: agrega `hidden` (booleano) a cada hoja. Un `extracted.json` sin ese campo se rechaza (`extractOutdated`); al volver a extraer cambia la huella y la revisión anterior queda `reviewStale`, así que no se mezclan revisiones de las reglas viejas.
  - `load.mjs`: revisión ampliada, conciliación, `--offline`, RN-25, e inserta `created_at` con `clock_timestamp()`. El `default now()` de la tabla da la misma hora a todos los paquetes de una transacción y no permitiría saber cuál es el último.
- Orden de trabajo del usuario: corregir primero el Excel, extraer, y después completar la revisión. Cada extracción nueva obliga a generar otra revisión.
- Fase 2: `modules/patients/components/PatientSchedule.tsx` (nuevo) con `Dialog` y `Table` existentes.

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

Migración `db/migrations/0014_patient_packages.sql`. Numeración: 0012 es de admisión (`feat/madre-admision`), 0013 de la disponibilidad semanal (`feat/madre-horarios-semanal`, `0013_availability_weeks.sql`), 0014 es de esta spec y 0015 está reservada para la confirmación semanal de horarios (`0015_availability_confirmations.sql`); lo que extienda `package_sessions` usará otro número, que fija horarios. 0014 no depende de 0012, 0013 ni 0015.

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

## No funcionales

- Privacidad: los tests usan datos inventados; los datos reales no se cargan en bases de prueba.
- Atomicidad: cada paciente se carga en una transacción; un fallo no deja paquetes a medias.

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

- [ ] AC-09 (RN-06, RN-09) Cada fila del listado muestra todos los paquetes en curso, cada uno con sus usadas / total (asistió + faltó; un paquete con 2 asistidas, 1 falta y 1 reprogramada muestra 3), y el acceso al cronograma, o "Sin cronograma". Dos paquetes con sesiones pendientes se ven ambos, sin sumarse; sin pendientes en ninguno, solo el último. Paquete por sesión: pregunta 6.
- [ ] AC-10 (RN-13) Al abrir el cronograma se ven todos los paquetes con fecha, hora, terapia, estado, terapeuta y notas, sin edición.
- [ ] AC-11 (RN-02, RN-05) Completar una fecha válida actualiza la edad y registra el cambio.
- [ ] AC-12 (RN-12, negativo) Un actor sin `patients:manage` no obtiene paquetes ni sesiones por la pantalla de Pacientes o sus acciones, ni escribe la fecha. La lectura de citas propias del psicólogo queda fuera de este criterio (spec de horarios).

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
| RN-06 (en curso) | `rules.mjs`, `load.mjs`, `created_at`; Fase 2: `patients.service.ts` | AC-32, AC-09 | `rules.test.mjs`, `load.test.mjs`, `patients.service.test.ts` |
| RN-18 | `rules.mjs`, `review.json` (`packages`) | AC-19, AC-20 | `rules.test.mjs`, `load.test.mjs` |
| RN-19, RN-20, RN-21 | `rules.mjs` | AC-21 a AC-24 | `rules.test.mjs`, `load.test.mjs` |
| RN-22 | `rules.mjs`, `review.json` (`times`, `dates`) | AC-25, AC-26 | `rules.test.mjs`, `load.test.mjs` |
| RN-23, RN-26 | `rules.mjs`, `extract.py` (`hidden`) | AC-27, AC-30, AC-31 | `rules.test.mjs`, `load.test.mjs` |
| RN-24 | `rules.mjs`, `report.json` | AC-24, AC-28, AC-33 | `rules.test.mjs`, `load.test.mjs`, simulación real |
| RN-25 | `load.mjs`, `patient_packages.source` | AC-29 | `load.test.mjs` |
| RN-27 | `load.mjs` | AC-32, AC-33 | `load.test.mjs`, simulación real |
| RN-09, RN-13 | `PatientSchedule` | AC-09, AC-10 | `PatientsView.test.tsx` |
| RN-11 | `.gitignore` | AC-17 | `git check-ignore`, revisión del diff |
| RN-12 | acciones | AC-12 | `patients.actions.test.ts` |

## Matriz de pruebas

| Cambio | Unit | Integración | E2E / manual | Seguridad | Migración / rollback |
|---|---|---|---|---|---|
| Esquema | — | Restricciones, únicos, nulos y `on delete set null` de `professional_id` | — | — | Aplicar y revertir solo en base local o desechable |
| Importador | Reglas (estados con tildes, ADELANTO, horas, advertencias) y carga (base simulada) | Carga del ejemplo inventado | Simulación sobre el Excel real | Sin datos en consola | — |
| Ajuste al Excel real (Fase 1B) | Bloques, columnas A–L, filas, horas, fechas y su contraste con `DIA`, conciliación y advertencias; carga con base simulada, incluido `sourceOwnedByOther` | Extracción de un libro inventado con una hoja oculta; orden por `created_at` en base desechable | AC-33, con `--offline` | Sin datos en consola | Sin cambios de esquema |
| Listado y cronograma | Sí | Acciones | Smoke en escritorio y 390 px | Acceso por rol | — |

Aplicar la migración o cargar datos en la base de MADRE requiere una orden expresa; esta spec no la autoriza.

## Archivos sensibles

Ninguno en la Fase 1B. La migración 0014 se creó con la aprobación de la Fase 1, sigue sin commit y no se edita: `git hash-object` debe seguir dando `a0eb070a998b840d15d07c21ddd1b69af34361d5`.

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

Al empezarla, actualizar `Fase actual` y volver a aprobar.

- [ ] T4 — lecturas y acciones · archivos: `modules/patients/schemas/patients.schema.ts`, `modules/patients/types/patients.types.ts`, `modules/patients/services/patients.service.ts`, `modules/patients/services/patients.service.test.ts`, `modules/patients/actions/patients.actions.ts`, `modules/patients/actions/patients.actions.test.ts` · depende de: T9 · secuencial (base)
- [ ] T5 — listado, cronograma y fecha · archivos: `modules/patients/components/PatientsView.tsx`, `modules/patients/components/PatientsView.test.tsx`, `modules/patients/components/PatientSchedule.tsx`, `modules/patients/components/PatientDetailSheet.tsx`, `modules/patients/components/PatientSummary.tsx` · depende de: T4 · secuencial

## Preguntas abiertas

Aprobar la spec acepta las propuestas.

1. **Recuperación y sesiones usadas.** El flujo B09 pide consumo único ("Conservar historial y controlar consumo único"), pero el Excel no dice qué sesión original recupera cada fila RECUPERO. Propuesta: RECUPERO no suma (la original ya cuenta si figura como falta). Riesgo: si la original figura como REPROGRAMADO, se cuenta de menos. Alternativa: que RECUPERO sume, con riesgo de doble consumo.
2. **Dónde se marca la asistencia tras la carga.** Propuesta: sigue en el Excel hasta la fecha de corte, aún sin decidir (pregunta 5). Marcarla en la app es la entrega 7 del roadmap: el psicólogo marca y recepción confirma o corrige.
3. **ADELANTO y reprogramación tardía.** Ninguna fuente define si ADELANTO ya se atendió; el pendiente #14 de `10_Decisiones` sigue abierto para los estados de asistencia. Además, el flujo consume la sesión si el aviso fue de menos de 24 h y el Excel no registra el aviso. Propuesta: ADELANTO y REPROGRAMADO no suman; se guardan como estados propios, así que cambiar la cuenta no exige recargar.
4. **Sesión grupal.** No hay un marcador verificado en la matriz. Propuesta: no reconocerla por ahora; la advertencia RN-16 lista todos los cruces y el usuario descarta los grupales. ¿Cómo se anota una sesión grupal, de pareja o de familia?
5. **Volver a importar.** La asistencia sigue en el Excel, así que la aplicación queda como foto de la fecha de carga. `position` cambia al insertar filas y el número de bloque de `source` al insertar bloques. Propuesta: esta entrega no actualiza nada ya cargado; un paquete con `source` existente se omite entero y se cuenta en el reporte, por lo que tampoco completa después un `professional_id` o una hora. Actualizar queda para otra spec, que deberá fijar una identidad estable y no pisar sesiones que la agenda ya haya escrito en `package_sessions`. Cuando la aplicación empiece a escribir en las sesiones, el Excel deja de ser la fuente; la fecha de corte es una decisión pendiente, ya anotada en horarios (`docs/roadmap-psicologo.md`, "Fecha de corte del Excel"), y aquí no se decide. ¿Alcanza con la foto?
6. **"Sesiones" en paquetes por sesión.** Propuesta: "N usadas", sin total.
7. **Confirmación del archivo de revisión.** Propuesta: se genera con `confirmed: false` y el usuario lo cambia a `true` a mano; `--apply` exige además que corresponda al mismo `extracted.json` (huella guardada en la revisión).
8. **Actor y trazabilidad.** Propuesta: `--apply` exige `--actor <correo>` de una cuenta activa `admin` o `superadmin` y guarda su id en `actor_id`. Se traza todo, no solo el paciente: por cada paciente cargado, una fila en `patient_changes` cuyo `after` incluye la persona (creada o reutilizada), sus paquetes y sesiones; la agenda, al editar sesiones, deberá registrar cada cambio con antes y después. ¿Basta con esa fila por paciente o se requiere una por paquete y sesión?
9. **Hojas sin enlace.** Hay hojas ocultas, sin enlace desde `BASE`, con sesiones de un paciente activo. Propuesta: no se importan y la simulación las lista (RN-26); si alguna debe entrar, se enlaza en `BASE`. ¿Son historial antiguo o falta el enlace?
10. **Un activo que no puede resolverse.** Propuesta: `--apply` sigue bloqueado para todos hasta resolverlo, porque la entrega son los 28 completos. Alternativa: cargar los demás y listar el pendiente, con el riesgo de dar por completa una carga parcial.
11. **Títulos de columna reales. CERRADA (2026-12-30).** Respondida con la lectura del Excel: ver "Estructura real del Excel". Las dos columnas que faltaban son `SESIÓN` (A) y `DIA` (C); en `BASE`, el código no tiene título y no se usa, y el paquete es `PAQUETE`.

## Definition of Done

Fase 1B: además de lo siguiente, la salida de consola de AC-33 consta en el veredicto y la migración 0014 conserva su huella. Cerrar la fase no autoriza `--apply` sobre la base real.

AC de la fase con evidencia en el veredicto del reviewer; lo no ejecutado de la matriz figura como NO EJECUTADO con su motivo.
