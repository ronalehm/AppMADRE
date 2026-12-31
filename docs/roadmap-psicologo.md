# Roadmap del perfil psicólogo

Orden de entregas del perfil psicólogo y su integración con el resto de APP MADRE.
Es informativo: no aprueba ni autoriza implementación.

- Detalle funcional y de cada fase: spec `availability-weekly-submission`. Si difiere de este documento, vale la spec aprobada.
- Incrementos (INC-xx): para su orden prevalece `docs/handoff/11_Roadmap_incrementos.md`. Este documento ordena solo las entregas del perfil psicólogo.
- Decisiones (DEC-xx) y pendientes (#): `docs/handoff/10_Decisiones_13-12-2026.md`.
- «Pregunta N»: pregunta abierta de la spec `availability-weekly-submission`.

## Estado actual

- Fase 3 (pantalla semanal en pocos pasos, turnos de 40 minutos): en el PR #22.
- Fase 3B (el ajuste por el que se pausó la UAT del PR #22): commiteada (`3982c65`). Producto reportó la UAT con 8/8 PASS y aceptación sobre `3982c65`; el registro de esa UAT en teléfono está pendiente.
- Fase 3G (estado visible por semana): aprobada y es la fase actual; sin commit.

## Ahora

En este orden:

| Entrega | Alcance | Depende de | Estado |
|---|---|---|---|
| A · «Mi horario» (fase 3B) | Camino feliz en celular, editar semana, confirmar envío | Fase 3 | Commiteada (`3982c65`); UAT reportada 8/8 PASS, registro pendiente |
| A2 · Estado visible por semana (fase 3G) | Dentro de «Mi horario»: tira de semanas y una franja de estado, cualquier día y sin consultas nuevas | A | Aprobada; es la actual |
| B · Ir a una fecha y aviso al salir (fase 3E) | Consultar hasta un año atrás, en solo lectura; avisar al salir con cambios sin enviar o sin guardar | A y A2 | Tras la 3G |
| C · Punto «Falta enviar» en el menú (fase 3F) | Señal junto a «Mi horario», de viernes a domingo, si falta enviar la semana siguiente | A | Tras la 3G |
| D · Citas en solo lectura en «Mi horario» | Cada psicólogo ve sus citas con el nombre del paciente; el espacio con paciente queda bloqueado y lo libre se sigue editando (decisión del usuario) | A, `package_sessions` (rama patients-history, sin integrar), el contrato de duración y participantes que definirá `patients-history`, y resolver el detalle de la D (preguntas 49 a 53, 55 y 56); para publicarla, la copia del Excel | Aún no aprobable: falta detallarla |
| E · «Mi día» (fase 3C) | Citas de hoy y la semana (misma lectura que D), franja de envío del viernes, «Editar horario» | A, C y D | Aún no aprobable |
| F · Abrir el día en edición (fase 3D) | Tocar un día en «Mi día» lo abre en «Mi horario», listo para editar | E | Aún no aprobable |

- La 3G (A2) pasa delante de la 3E (B) y la 3F (C).
- Relación entre la 3G y la 3F: la 3G resuelve el estado dentro de «Mi horario»; la 3F sigue igual, un punto en el menú, de viernes a domingo, para ver desde otras páginas que falta enviar. Comparten el texto «Falta enviar»; no comparten archivos salvo que la 3F extienda `utils/weeks.ts`.
- B y C no dependen de las citas.
- **«Mi día» no sale sin citas:** D es requisito de E.
- **Fuente de D y E:** `package_sessions`, de la spec `patients-history`. Su RN-17 es el contrato de conexión: no se crea otra tabla de citas.
- La migración `0014`, que crea `package_sessions`, ya tiene commit (`ac33fe9`, rama `feat/madre-patients-history`) y está lista para integrarse, según la sesión patients-history. Corrección del 31/12/2026: ya consta aplicada en producción (`ep-noisy-pond-b6hasb2o`, ver `docs/evidence/environment.md`), aunque no está en `db/migrations` de esta rama. Falta integrarla en `main`; las pruebas pendientes van en la rama «pruebas» de Neon. El importador del Excel también tiene commit (`b97ea2e`, misma rama), sin integrar. D sigue bloqueada hasta esa integración y la del contrato de duración y participantes.

**Reparto con `patients-history` (decisión del usuario, 2026-12-30):**

| Sesión | Construye | Migraciones |
|---|---|---|
| patients-history (su Fase 2) | Ver, crear y editar paquetes y citas desde recepción; duración y participantes en `package_sessions` | `0017`, si necesita una |
| horarios | Citas en «Mi horario» (D) y «Mi día» (E), marcar y confirmar asistencia (entrega 7); después de la copia del Excel, solicitudes de cambio (entrega 6) | `0015` (confirmación semanal, entrega 2) y `0016` |

- Todo cambio de esquema sobre `package_sessions` se avisa a la otra sesión antes de escribirlo.
- D depende del contrato de duración y participantes de la spec de `patients-history`: tiene contenido previsto, aún sin escribir (ver [Contrato previsto](#contrato-previsto-con-patients-history-0017)).

La spec `availability-weekly-submission` y la RN-17 de `patients-history` aún dicen que duración y participantes los diseña horarios; se alinean en su próxima revisión.

### Reglas de las sesiones

**Confirmado por el usuario:**

- La sesión dura 40 minutos por defecto, también las importadas.
- `duration_minutes` no incluye el margen.
- Se recomiendan de 10 a 15 minutos entre pacientes, por salida, ingreso y trámites.
- Entre dos citas del mismo profesional debe haber al menos 10 minutos; si no, el sistema no permite guardar.
- El psicólogo marca la hora de inicio de cada sesión, para corroborar retrasos.

**Aceptado por la sesión patients-history (margen de 10 minutos):**

- Entre citas del mismo profesional se exigen 10 minutos, validados al guardar, sin cambiar la `0017` ni `duration_minutes`.
- Las citas reprogramadas no cuentan.
- La regla vale también al aceptar una solicitud de cambio.
- Excepción grupal: no hay choque entre citas si todas están marcadas `is_group` y tienen igual inicio y duración. Frente a otras citas, el grupo sí respeta los 10 minutos.
- El importador carga las citas del Excel que no cumplan el margen y las marca.

**Precisiones propuestas por la sesión patients-history (sin confirmar):**

- Marcar solo citas `pending`.
- Calcular la marca al mostrar, sin columna.
- Permitir editar las notas sin resolver el choque; al cambiar fecha, hora, duración o profesional, se exige la regla.
- La marca es un aviso para revisar, porque el Excel no trae la duración.

**Propuestas sin confirmar:**

- Botón «Iniciar sesión» en el celular, con la hora puesta por el sistema (entrega de asistencia, a cargo de horarios, migración `0016`).

### Contrato previsto con patients-history (0017)

La `0017` es de `patients-history`, depende de la `0014` y **aún no está escrita**: su contenido es el previsto, no un contrato vigente.

| Elemento | Contenido previsto |
|---|---|
| `duration_minutes` | `int not null default 40`, check de 1 a 1440 |
| `is_group` | `boolean not null default false` |
| `package_session_participants(session_id, patient_id)` | PK compuesta e índice por `patient_id`; solo adicionales |

**Reparto de escritura propuesto por la sesión patients-history (sin confirmar):**

- Pacientes crea la cita en `pending` y escribe todo salvo `status`.
- Horarios escribe solo `status`: `attended` o `missed` cuando recepción confirma, y `pending` al anular.
- `rescheduled`, `made_up` y `advanced` solo llegan importados.
- La marca del psicólogo sin confirmar queda en una tabla de horarios (`0016`).
- Con varios participantes, la cita queda `attended` si asistió uno; no registra quién faltó.
- Cada cambio de `status` inserta en `patient_changes`, con `before` y `after`.

**Acordado con patients-history:**

- Con `status` `attended` o `missed`, Pacientes no cambia fecha, hora, duración, profesional, paciente ni participantes, ni borra la cita, sin que recepción la anule antes.
- Única excepción, en citas importadas del Excel: completar un dato vacío (fecha, hora, terapia o profesional), nunca cambiar uno existente; se registra quién, cuándo, el valor anterior y el nuevo.
- Las citas importadas llevan el nombre del psicólogo y `professional_id` vacío hasta que existan cuentas reales; mientras tanto no aparecen en «Mi horario» ni en «Mi día».
- Un `attended` importado no cuenta por sí solo para el pago.

**Propuestas aún sin respuesta:**

- Avisar antes si se anulan citas o paquetes.
- Aplicar la `0017` sin la `0015` ni la `0016` (ver [Riesgos antes del merge](#riesgos-antes-del-merge)).

### Corte del Excel

**Decisión del usuario (2026-12-30, pregunta 54):**

- El Excel se copia una sola vez. Ese día es la fecha de corte; desde entonces todo se hace en la app.
- El día exacto queda por fijar.

**Orden confirmado:**

1. Probar la migración `0014` en una base descartable (corrección del 31/12/2026: ya consta aplicada en producción; las pruebas van en la rama «pruebas» de Neon).
2. Construir ambas partes del reparto, la de patients-history y la de horarios, salvo las solicitudes de cambio.
3. Corregir el Excel.
4. Copiar el Excel una sola vez.

La spec `availability-weekly-submission` aún muestra abierta la pregunta 54; se actualizará en su próxima revisión.

**Requisitos previos a la copia:**

| Requisito | Quién lo usa | Relacionado con | Qué necesita resolver | Responsable |
|---|---|---|---|---|
| Ver, crear y editar paquetes y citas | Recepción | INC-04B e INC-06 | Duración y participantes (preguntas 50 y 51) | patients-history (su Fase 2) |
| Citas en «Mi horario» y «Mi día» (D y E) | Psicólogo | `package_sessions` | Detalle de la D | horarios |
| Marcar y confirmar asistencia (entrega 7) | Psicólogo y recepción | INC-07 e INC-08 | Dependencias con INC-07 e INC-08, y cuota impaga (DEC-35) | horarios |

**Solicitudes de cambio (entrega 6):** quedan para después de la copia y no son requisito del corte (decisión del usuario, 2026-12-30). Mientras tanto, recepción coordina como hoy y edita la cita en la app.

**Consecuencias (se deducen de la decisión):**

- D puede construirse y probarse con datos inventados cuando se integren la `0014` y la duración y participantes, pero no mostrará citas reales hasta la copia. Por eso D, E y F se publican después de la copia.
- Desde el corte, la asistencia ya no se anota en el Excel. Por eso **marcar y confirmar asistencia (entrega 7) va antes de la copia** (confirmado por el usuario, 2026-12-30). Conserva su número en la tabla del roadmap posterior, que no indica su posición.
- Siguen por resolver las dependencias de la 7 con INC-07 e INC-08, y la cuota impaga (DEC-35).

### Detalle de la D: qué resolver antes de detallarla

Las propuestas no están decididas. Los responsables indicados sí (decisión del usuario, 2026-12-30).

| Tema | Qué hay que resolver | Propuesta o responsable |
|---|---|---|
| Permiso (pregunta 49) | Ninguna ruta aplica hoy `agenda:read-own` | Reutilizarlo: ya existe en `lib/roles.ts` |
| Duración (pregunta 50) | `package_sessions` no la tiene; sin ella no se sabe qué espacio bloquear | Confirmado: 40 minutos por defecto, sin margen. Responsable: patients-history; columna prevista en la `0017`, sin escribir |
| Participantes (pregunta 51) | No existen; una sesión grupal, de pareja o familia aparece como varias citas a la misma hora | Responsable: patients-history; tabla prevista en la `0017`, sin escribir |
| Numeración «Sesión 5 de 8» (pregunta 52) | No sale de `position`: el total puede faltar, y recuperaciones y reprogramaciones son filas aparte | — |
| Migración de duración y participantes (pregunta 59) | Número decidido: `0017`; `0015` y `0016` son de horarios. Contenido previsto, sin escribir | Responsable: patients-history, en su spec; avisa a horarios antes de escribirla |
| Citas sin psicólogo, fecha u hora (pregunta 53) | Quién las detecta y las corrige | No se muestran al psicólogo; recepción o administración las corrige desde una lista |
| Cruces importados (pregunta 55) | Harían fallar la restricción de citas superpuestas | Corregirlos antes de crearla, con excepción para sesiones grupales, de pareja y familia |
| Estados (pregunta 56) | Qué estados de cita se muestran y cuáles bloquean el espacio; una reprogramada mostrada como vigente bloquearía un espacio libre | — |

## Roadmap posterior

El número identifica la entrega, no su posición. La 7 va antes de la copia del Excel; las solicitudes de cambio de la 6, después (ver [Corte del Excel](#corte-del-excel)).

| # | Entrega | Alcance | Depende de | Estado |
|---|---|---|---|---|
| 1 | Correo del viernes | A primera hora, solo a quien no envió su semana | Proveedor de correo (#16) | Pendiente |
| 2 | Permisos y confirmación semanal | Recepción solo consulta; el psicólogo confirma cada semana; migración `0015`; se mantiene la palabra «Enviar»; al detallarla, conciliar los controles con lo que exista | A | Fase 4 de la spec, sin aprobar |
| 3 | Plantilla habitual | Guardar plantilla y enviar hasta 26 semanas | 2 | Fase 5 de la spec, sin aprobar |
| 4 | Seguimiento de recepción | Una sola lista de pendientes (ver detalle) | 2; se completa con 6 y 7 | Fase 6 de la spec, por detallar |
| 5 | Servicios y duraciones | Qué servicios atiende cada psicólogo y cuánto duran | Catálogo (INC-03), #7 | Pendiente |
| 6 | Ausencias y solicitudes | Vacaciones, feriados y ausencias; solicitudes bidireccionales | 2, D, pregunta 44 | Pendiente; las solicitudes de cambio, después de la copia del Excel |
| 7 | Asistencia | El psicólogo marca; recepción confirma o corrige | D; por resolver: INC-07 (pagos), INC-08 (#14) y DEC-35 | Pendiente; **antes de la copia del Excel** |
| 8 | Campana de notificaciones | Alertas por hacer y novedades | 6 y 7, que generan los avisos | Pendiente |
| 9 | Resultado clínico e informes | Registro tras la atención; informes de evaluación | 7, INC-09 (servicios documentarios) | Pendiente |
| 10 | Honorarios | Liquidación por psicólogo y período | 7, #10 | Fuera del roadmap de incrementos |

«Generar bloques» (fase 7 de la spec) es candidata a retirarse, sin decidir.

### Detalle de la 4: lista de recepción

| Pendiente en la lista | Se suma con |
|---|---|
| Horarios sin enviar | Entrega 4 |
| Solicitudes | Entrega 6 |
| Pacientes afectados | Entrega 6 |
| Asistencias por confirmar | Entrega 7 |

### Detalle de la 6: solicitudes bidireccionales

- Recepción o el psicólogo inician la solicitud; la otra parte responde.
- El psicólogo responde con pocos toques: «Aceptar», «Sugerir otro» o «No puedo».
- Aceptar un pedido de disponibilidad la agrega a su semana.
- El psicólogo solicita cambios de cita y recepción los ejecuta (supuesto, pregunta 44).

### Detalle de la 7: asistencia

1. El psicólogo marca si la sesión se realizó.
2. Recepción la confirma o la corrige.
3. La asistencia confirmada por recepción es el registro para el pago a cada psicólogo (decisión del usuario).

El psicólogo marca además la hora de inicio de cada sesión (confirmado); el botón «Iniciar sesión» y el reparto de escritura de `status` son propuestas (ver [Reglas de las sesiones](#reglas-de-las-sesiones)).

### Detalle de la 10: honorarios

- Se basan en las asistencias confirmadas, por psicólogo y período.
- La liquidación sigue fuera del roadmap de incrementos hasta definir #10.
- Si se borra la cuenta de un psicólogo, sus sesiones quedan sin vínculo y no se podrían liquidar por psicólogo: ver «Borrado de la cuenta de un psicólogo» en [Decisiones pendientes](#decisiones-pendientes).

### Temas relacionados

| Tema | Alcance | Dónde se ubica | Estado |
|---|---|---|---|
| Disponibilidad libre | Ver el espacio disponible no ocupado; solo se bloquea el espacio con paciente | Tras D y 2, con la agenda (INC-04B) | Pendiente |
| Pacientes e historial propios | El psicólogo ve solo lo suyo | Tras D (INC-02, INC-09) | Pendiente |
| Sesiones compartidas | Grupal, pareja y familia | Requiere participantes en `package_sessions` (pregunta 51, a cargo de patients-history); asistencia por participante en 7 (DEC-22); grupal pendiente (#6) | Pendiente |
| Consentimiento | Consentimiento informado | INC-07 | Pendiente |

## Reglas transversales

- El psicólogo es mobile first. Es una excepción a Desktop First (`docs/handoff/05_Modulos_pantallas_y_diseno.md`).
- Trazabilidad en cada cambio: quién, cuándo y qué. Todo cambio de paquete, cita o asistencia (incluidas marca, confirmación y corrección) registra quién, cuándo, valor anterior y valor nuevo.
- Lo marcado sin confirmar no cuenta para el pago al psicólogo.
- Que una sesión se consuma del paquete no implica que se pague al psicólogo.
- El recordatorio de envío en la app (franja y punto del menú) aparece desde el viernes y solo si falta enviar. Cuándo termina está por confirmar (ver decisiones pendientes).
- En pantalla, el psicólogo nunca ve diagnóstico, motivo ni cobros.
- Las notas de la sesión no se muestran al psicólogo en «Mi día» ni en «Mi horario».
- El Excel se copia una sola vez; desde ese día (fecha de corte), todo se hace en la app (decisión del usuario, 2026-12-30; ver [Corte del Excel](#corte-del-excel)).
- El estado importado del Excel no equivale a asistencia confirmada ni cuenta para el pago.
- Un paciente por psicólogo y hora, salvo sesión grupal, de pareja o familia.
- Entre dos citas del mismo profesional hay al menos 10 minutos; si no, no se puede guardar (confirmado). Excepciones: las sesiones grupales con igual inicio y duración, y las citas importadas del Excel, que se cargan y quedan marcadas (ver [Reglas de las sesiones](#reglas-de-las-sesiones)).
- Solo se reserva sobre lo confirmado por el psicólogo (alcance pendiente, ver DEC-26 abajo).

## Decisiones pendientes

Las propuestas no están decididas.

| Tema | Qué falta decidir | Propuesta |
|---|---|---|
| Paquetes completos (DEC-26) | DEC-26 confirma todas las sesiones desde la contratación; reservar solo semanas confirmadas no lo permite | Reservar sobre lo enviado por el propio psicólogo |
| Cuota impaga (DEC-35) | No se registra «Asistió» con la cuota pendiente: cómo encaja la marca del psicólogo | El psicólogo marca y recepción confirma tras cobrar |
| Mora (#27) | Qué pasa con la sesión y las siguientes cuando la cuota no se paga | — |
| Honorarios (#10) | Tarifa, período, inasistencias y avisos tardíos, sesiones compartidas, correcciones después de pagar | — |
| Día exacto del corte del Excel | La regla ya está decidida (ver [Corte del Excel](#corte-del-excel)); falta fijar el día | — |
| Dependencias de la entrega 7 | Va antes de la copia, pero depende de INC-07 e INC-08: qué parte de ellos necesita | — |
| Citas sin psicólogo | Qué pasa con ellas si el psicólogo cancela, se ausenta o deja el centro | No se descuenta la sesión al paciente |
| Personal que además es psicólogo | Permisos y menú; hoy el menú ignora esa marca | — |
| Notas en Pacientes (pregunta 58) | El personal que además es psicólogo vería allí las notas de la sesión: decidir si se acepta. Si se acepta, hay que aclarar RN-17 de `patients-history`, que prohíbe enviar `notes` a cualquier pantalla del psicólogo | — |
| Borrado de la cuenta de un psicólogo (pregunta 57) | Sus sesiones quedan sin vínculo: solo se conserva su nombre en texto. Afecta a honorarios (10) | Revocar la cuenta en vez de borrarla |
| «Generar bloques» | Retirarla o no | — |
| Recuperaciones tras la fecha final (DEC-32) | El documento de decisiones indica hoy que toda recuperación se realiza dentro de la fecha límite: confirmar si se mantiene | — |
| Fin de la franja (pregunta 47) | Qué pasa con la franja y el punto del menú si el plazo venció y nadie cargó la semana | Terminan el domingo |
| Aviso dentro de «Mi horario» (pregunta 46) | Si el aviso de la semana siguiente se limita a los días de la franja; hoy aparece cualquier día | Sí, desde la 3C |
| Permiso de citas (D, pregunta 49) | Si basta `agenda:read-own` o hace falta uno nuevo | Reutilizar `agenda:read-own`, que ya existe |
| Cambios de cita (pregunta 44) | Si el psicólogo solo solicita o ejecuta el cambio | Solo solicita (supuesto) |

## Riesgos antes del merge

- Corrección del 31/12/2026: `ep-noisy-pond-b6hasb2o` es producción, no una base de prueba. Allí constan aplicadas `0011`, `0012`, `0014` y `0015`, y la `0013` por deducción (ver `docs/evidence/environment.md`). Pruebas y migraciones van en la rama «pruebas» de Neon.
- Revisar, antes de cargar pacientes reales, los horarios y plantillas inventados que pueda haber en producción. No se ha borrado nada.
- La migración `0014` (`package_sessions`) está lista para integrarse según la sesión patients-history (`ac33fe9`, rama `feat/madre-patients-history`), pero falta integrarla en `main`; ya consta aplicada en producción, así que un cambio en ella no se aplicaría solo. Hasta la integración bloquea D, E y F.
- Por verificar (propuesta): que el runner de migraciones acepte aplicar la `0017` sin la `0015` ni la `0016`.
- `docs/matriz.xlsx` contiene datos reales: debe quedar fuera de git.
