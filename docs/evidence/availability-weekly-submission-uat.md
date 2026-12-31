# UAT · availability-weekly-submission (fase 3B)

Formato según `docs/forms/uat.md`. Reglas en `docs/SETUP.md`, «UAT y cambios solicitados». Spec: `availability-weekly-submission`. Checkpoint de cierre de ronda: resultado general PASS, válido solo para `3982c65`. El commit actual requiere nueva validación («Impacto ante commit nuevo»).

> **CORRECCIÓN (31/12/2026): la UAT de la fase 3B se ejecutó contra producción.** El usuario confirmó que `ep-noisy-pond-b6hasb2o` es la base de producción, no una de prueba. Las afirmaciones de aislamiento de Neon de este registro (condición 4 y «Entorno según la anotación vigente») eran erróneas, y el riesgo de que `0011` y `0013` no estén aplicadas en producción ya no vale (ver `docs/evidence/environment.md`). Puede haber horarios inventados, pendientes de revisar antes de cargar pacientes reales; no se ha borrado nada. Las pruebas siguientes van en la rama «pruebas» de Neon. El texto original se conserva; esta nota no cambia los resultados anotados de los casos.

## Gate de inicio de ronda

- gate: obligatorio
- Justificación: el PR cambia el flujo visible del horario semanal del profesional.
- alcance: PR
- PR: https://github.com/ronalehm/AppMADRE/pull/22 · Rama: `feat/madre-horarios-semanal` · Commit exacto: `3982c652c18df0a04ed919f3b7ca600ad72f1e84` (`3982c65`)
- Datos para empezar: URL https://ronald.tail706ac3.ts.net/dashboard/availability · Commit exacto `3982c652c18df0a04ed919f3b7ca600ad72f1e84` · Casos UAT-01 a UAT-08 · Validador (nombre) Oztacen
- Rol de prueba: psicólogo
- Developer humano: PENDIENTE · Equipo técnico
- Publicador: PENDIENTE · Equipo técnico
- Anotación del entorno: `docs/evidence/environment.md`

| # | Condición | Estado |
|---|---|---|
| 1 | PR identificable, con rama y commit exacto | Cumplida |
| 2 | Verificaciones técnicas previas a UAT aprobadas por el reviewer | Cumplida: APROBADO para `3982c65`, con el build no ejecutado en esta verificación (detalle abajo) |
| 3 | Copia local o entorno de pruebas del commit del PR | Cumplida por inferencia de fechas, no por hash (detalle abajo). Acceso del validador a la red Tailscale: sin dato |
| 4 | Cuentas y bases de datos de prueba aisladas de producción | Cumplida según la anotación vigente de `docs/evidence/environment.md` (detalle abajo). Migración `0013` en la base de prueba: aplicada al 30/12, por inferencia (detalle abajo) |
| 5 | Alcance funcional y casos UAT disponibles para el Orchestrator | Cumplida: fase 3B, casos UAT-01 a UAT-08 |
| 6 | Instrucciones sencillas para el usuario funcional | PENDIENTE · Orchestrator: sin constancia de cards entregadas |

Ronda cerrada con resultados reportados por Producto. No consta que las condiciones sin dato (condición 6 y acceso del validador a la red Tailscale) se registraran como cumplidas antes de la ronda: PENDIENTE · Orchestrator.

## Aprobación del reviewer para `3982c65`

- Resultado: APROBADO.
- `vitest --exclude "docs/**"`: PASS, 2102 (7 omitidos).
- `lint`: PASS.
- `tsc --noEmit`: PASS.
- `npm run build`: NO EJECUTADO en esta verificación (había un servidor en el puerto 3000). El build previo al commit fue PASS.

El APROBADO no es aceptación funcional.

## Correspondencia del despliegue

Se infiere que el build desplegado corresponde a `3982c65` por las fechas (-05:00):

| Hecho | Hora |
|---|---|
| Commit | 16:09:19 |
| `BUILD_ID` | 16:10:12 |
| `next start` | 16:11:07 |

El árbol estaba limpio. `BUILD_ID` no guarda el hash.

## Entorno según la anotación vigente

- Declaración de aislamiento de Oztacen (29/12): cuentas y base de prueba de Clerk y Neon aisladas de producción y de DEV Beta, sin datos reales.
- Clerk en instancia Development, Neon en un host distinto de producción y de DEV Beta, datos inventados.
- Migraciones en la base de prueba: según `environment.md` (30/12), antes de aplicar `0015_availability_templates.sql` era la única pendiente de la rama. Se infiere que `0013_availability_weeks.sql` ya estaba aplicada. En qué momento respecto de la ronda: sin dato.
- La anotación indica que el host de Neon no fue verificado en el panel por un agente.

## Casos

| ID | Qué hacer | Qué debe pasar | AC relacionados | Depende de | ¿Pasa? |
|---|---|---|---|---|---|
| UAT-01 | Con una mano en un teléfono, enviar la semana habitual | Se envía con 2 toques («Enviar horario» y «Confirmar»), sin zoom ni desplazamiento horizontal | AC-110, AC-130, AC-106 | — | PASS |
| UAT-02 | Crear tres turnos tocando espacios vacíos y deshacer el último | Quedan tres turnos de 40 minutos sin abrir diálogos; «Deshacer» quita solo el último | AC-100, AC-126 | — | PASS |
| UAT-03 | Cambiar la hora de un turno | El turno queda con la hora nueva sin enviar ni guardar la semana; el selector de hora abre sin zoom | AC-99, AC-127, AC-129 | — | PASS |
| UAT-04 | Desplazarse por el calendario | Los días siguen arriba y los botones abajo, sin tapar turnos | AC-106, AC-129 | — | PASS |
| UAT-05 | Enviar sin conexión, reconectar y reintentar | Sin conexión se muestra el error y se conserva el horario; al reconectar y reintentar, se envía | sin AC en la lista pendiente | — | PASS |
| UAT-06 | Editar una semana ya enviada y abrir el envío | El resumen muestra solo el cambio; al reenviar con contenido distinto se ve la nueva fecha de envío | AC-104 | Una semana enviada | PASS |
| UAT-07 | Abrir una semana pasada | Está en solo lectura y no permite crear, mover ni redimensionar turnos | AC-127 | — | PASS |
| UAT-08 | Repetir el horario en varias semanas y confirmar | El horario queda enviado en las semanas elegidas | AC-110 | — | PASS |

AC pendientes: AC-99, AC-100, AC-104, AC-106, AC-110, AC-126, AC-127, AC-129 y AC-130. Ninguno se da por cumplido. La relación con los casos es orientativa: un caso no cubre necesariamente todo el AC.

## Antecedente

La UAT anterior del PR #22, sobre `26df198`, quedó en pausa por el ajuste que dio origen a la fase 3B. No hay resultados registrables de esa ronda en `docs/evidence/`.

## Registro UAT

Entorno verificado: PENDIENTE · Orchestrator. URL reportada: https://ronald.tail706ac3.ts.net/dashboard/availability. alcance: PR. Validador: Oztacen (Producto; rol de prueba: psicólogo). Fecha de la ronda: sin dato.

Verificación de código: PENDIENTE · Orchestrator (sin constancia del registro al iniciar la ronda, sobre `3982c65`).

### Pruebas

Automatizadas: las del reviewer, en la sección anterior. No cuentan como PASS manual.

Manuales: 8 de 8 ejecutadas, 8 PASS, marcados por Producto. Estado de ciclo de vida de UAT-01 a UAT-08: resultado manual confirmado (solo para `3982c65`).

| Prueba | Tipo | Estado de resultado | Commit exacto | Qué validó el usuario | Conclusión de impacto ante commit nuevo |
|---|---|---|---|---|---|
| UAT-01 | manual | PASS | `3982c65` | Envió la semana habitual en 2 toques | afectada → revalidar: `f1ea0d0` cambia la pantalla probada (plantillas y rediseño) |
| UAT-02 | manual | PASS | `3982c65` | Creó tres turnos y deshizo el último | afectada → revalidar: `f1ea0d0` cambia la pantalla probada (plantillas y rediseño) |
| UAT-03 | manual | PASS | `3982c65` | Cambió la hora de un turno | afectada → revalidar: `f1ea0d0` cambia la pantalla probada (plantillas y rediseño) |
| UAT-04 | manual | PASS | `3982c65` | Se desplazó sin que se taparan turnos | afectada → revalidar: `f1ea0d0` cambia la pantalla probada (plantillas y rediseño) |
| UAT-05 | manual | PASS | `3982c65` | Envió sin conexión y reintentó | afectada → revalidar: `f1ea0d0` cambia la pantalla probada (plantillas y rediseño) |
| UAT-06 | manual | PASS | `3982c65` | Editó una semana enviada | afectada → revalidar: `f1ea0d0` cambia la pantalla probada (plantillas y rediseño) |
| UAT-07 | manual | PASS | `3982c65` | Semana pasada en solo lectura | afectada → revalidar: `f1ea0d0` cambia la pantalla probada (plantillas y rediseño) |
| UAT-08 | manual | PASS | `3982c65` | Repitió el horario en varias semanas | afectada → revalidar: `f1ea0d0` cambia la pantalla probada (plantillas y rediseño) |

### Resultado general y aceptación

- Resultado general: PASS.
- Observaciones de esta ronda: ninguna.
- Aceptación funcional: sí, para `3982c65` (Producto: Oztacen). No alcanza a commits posteriores.
- La aceptación no autoriza cambios ni el merge.

### Impacto ante commit nuevo

Commit actual evaluado: `604467c`. Commits posteriores al probado:

| Commit | Qué toca | Impacto |
|---|---|---|
| `f1ea0d0` | Pantalla de horario (vista, calendario, editor, diálogos de envío y copia), actions, services, pantalla nueva de plantillas y migración `0015` | afectada → revalidar |
| `604467c` | Solo documentación (`docs/`) | ajena: no cambia código |

Conclusión: los PASS de UAT-01 a UAT-08 y la aceptación valen solo para `3982c65`. El commit actual requiere nueva validación (PENDIENTE · Producto), previa verificación técnica del reviewer (PENDIENTE · Equipo técnico: este registro no tiene APROBADO para `f1ea0d0`).

### Observaciones

| ID | Prueba relacionada | Descripción | Clasificación | Prioridad | Decisión | Autorización | Implementación (PR y/o ticket) | Regresión | Aceptación | Responsable / asignado | Estado de ciclo de vida |
|---|---|---|---|---|---|---|---|---|---|---|---|
| INC-04A-ADJ-01 | sin dato | Solo se bloquea el espacio con paciente; lo libre se sigue editando | sin dato | PENDIENTE · Producto | Posponer a INC-04B (Producto y usuario) | sin dato | INC-04B; ticket: sin dato | PENDIENTE · Equipo técnico | PENDIENTE · Producto | PENDIENTE · Equipo técnico | mejora solicitada |

## Pendientes

- Developer humano: PENDIENTE · Equipo técnico.
- Publicador: PENDIENTE · Equipo técnico.
- Fecha de la ronda: sin dato.
- Condición 6 del gate y acceso del validador a la URL antes de la ronda: sin dato.
- Revalidación funcional del commit actual: PENDIENTE · Producto.

## Límites y riesgos

- La aceptación UAT no equivale a aprobar la spec `availability-weekly-submission` ni autoriza cambios o merge.
- Riesgo previo al merge: las migraciones `0011` y `0013` no están aplicadas en producción.
