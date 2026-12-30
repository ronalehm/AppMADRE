# UAT · availability-schedule (INC-04A fase 1)

Formato según `docs/forms/uat.md`. Reglas en `docs/SETUP.md`, «UAT y cambios solicitados». Este registro contiene el gate de inicio de ronda, los resultados y el cierre de la ronda del 2026-12-29.

## Gate de inicio de ronda

- gate: obligatorio
- Justificación: la spec añade el horario semanal por profesional, con pantalla y migración de base de datos.
- alcance: PR
- PR: https://github.com/ronalehm/AppMADRE/pull/20 · Rama: `feat/madre-horarios` · Commit exacto: `cbf1beed2b66b71af90706a358d27848684604ae` (`cbf1bee`)
- Datos para empezar: URL http://localhost:3000/dashboard/availability · Commit exacto `cbf1beed2b66b71af90706a358d27848684604ae` · Casos UAT-01 a UAT-13 · Validador (nombre) Oztacen
- Modalidad: ASISTIDA
- Cuentas de prueba: usadas, según el validador
- Developer humano: PENDIENTE · Equipo técnico
- Publicador: PENDIENTE · Equipo técnico
- Anotación del entorno: `docs/evidence/environment.md`

| # | Condición | Estado |
|---|---|---|
| 1 | PR identificable, con rama y commit exacto | Cumplida |
| 2 | Verificaciones técnicas previas a UAT aprobadas por el reviewer | Cumplida: APROBADO para `cbf1bee` (detalle abajo) |
| 3 | Copia local o entorno de pruebas del commit del PR | Cumplida: copia local en http://localhost:3000, commit `cbf1bee` |
| 4 | Cuentas y bases de datos de prueba aisladas de producción | Cumplida: cuentas de prueba según el validador; base y aislamiento anotados en `docs/evidence/environment.md` |
| 5 | Alcance funcional y casos UAT disponibles para el Orchestrator | Cumplida: fase 1, casos UAT-01 a UAT-13 |
| 6 | Instrucciones sencillas para el usuario funcional | Cumplida: cards de prueba |

## Aprobación del reviewer para `cbf1bee`

- HEAD y cabeza del PR coinciden.
- Sin cambios sin commitear en código o migraciones.
- 20 archivos esperados.
- CI del PR en verde: `checks`, `audit`, `secrets`, Vercel.
- Verificación integral anterior, sobre el árbol antes de commitear: `vitest` dos veces (1748 pass, 7 omitidos), `lint` y `build` PASS.

No comprobado:

- Identidad byte a byte entre ese árbol y el commit.
- Firma de la spec.
- Ejecución del SQL de la migración 0011 por el reviewer.

## Registro UAT

Entorno verificado: local, http://localhost:3000/dashboard/availability. alcance: PR. Validador: Oztacen. Fecha: 2026-12-29. Modalidad: ASISTIDA.

Verificación de código: availability-schedule fase 1 | `/dashboard/availability` | `cbf1beed2b66b71af90706a358d27848684604ae`

### Pruebas

Automatizadas: las del reviewer, en la sección anterior. No cuentan como PASS manual.

Manuales: 13 de 13 PASS.

| Prueba | Tipo | Estado de resultado | Commit exacto | Qué validó el usuario | Conclusión de impacto ante commit nuevo |
|---|---|---|---|---|---|
| UAT-01 | manual | PASS | `cbf1bee` | Psicólogo guarda y recarga su horario | «ajena → PASS vigente» (ver «Impacto de commits nuevos») |
| UAT-02 | manual | PASS | `cbf1bee` | Fin anterior al inicio | «ajena → PASS vigente» (ver «Impacto de commits nuevos») |
| UAT-03 | manual | PASS | `cbf1bee` | Horarios superpuestos | «ajena → PASS vigente» (ver «Impacto de commits nuevos») |
| UAT-04 | manual | PASS | `cbf1bee` | Horarios contiguos (repetida con 09:00-12:00 y 12:00-13:00), validada por pantalla | «ajena → PASS vigente» (ver «Impacto de commits nuevos») |
| UAT-05 | manual | PASS | `cbf1bee` | Quitar todo | «ajena → PASS vigente» (ver «Impacto de commits nuevos») |
| UAT-06 | manual | PASS | `cbf1bee` | `?professional` ajeno | «ajena → PASS vigente» (ver «Impacto de commits nuevos») |
| UAT-07 | manual | PASS | `cbf1bee` | Recepción ve solo profesionales | «ajena → PASS vigente» (ver «Impacto de commits nuevos») |
| UAT-08 | manual | PASS | `cbf1bee` | Recepción guarda horario ajeno | «ajena → PASS vigente» (ver «Impacto de commits nuevos») |
| UAT-09 | manual | PASS | `cbf1bee` | Admin guarda horario ajeno | «ajena → PASS vigente» (ver «Impacto de commits nuevos») |
| UAT-10 | manual | PASS | `cbf1bee` | Personal marcado como psicólogo | «ajena → PASS vigente» (ver «Impacto de commits nuevos») |
| UAT-11 | manual | PASS | `cbf1bee` | Usuario sin rol | «ajena → PASS vigente» (ver «Impacto de commits nuevos») |
| UAT-12 | manual | PASS | `cbf1bee` | Guardado desactualizado | «ajena → PASS vigente» (ver «Impacto de commits nuevos») |
| UAT-13 | manual | PASS | `cbf1bee` | Historial en `availability_changes` (consulta de solo lectura, 8 filas) | «ajena → PASS vigente» (ver «Impacto de commits nuevos») |

Estado de ciclo de vida de las pruebas manuales: resultado manual confirmado.

### Impacto de commits nuevos

- Evaluado: `cbf1bee..7475e27` (`git diff --name-status`): `A docs/evidence/availability-schedule-uat.md`, `M docs/evidence/environment.md`.
- Conclusión para UAT-01 a UAT-13: «ajena → PASS vigente».
- Justificación: el cambio solo toca `docs/evidence/`; no modifica código, migraciones ni configuración de la aplicación, por lo que no alcanza ninguna área probada ni las de seguridad, integridad, aislamiento o permisos.
- La misma evaluación vale para el commit que versione esta anotación, siempre que solo toque `docs/evidence/`. Si toca cualquier otro archivo, se evalúa de nuevo.

### Aclaraciones

- El validador usó horarios distintos de los de las cards.
- El historial consultado no tenía horarios contiguos; por eso se repitió UAT-04, validada por pantalla.
- En una pantalla pegada apareció un código donde va el nombre del profesional. El validador confirmó después que se ve el nombre. No se registra observación.

### No cubierto por la UAT

- Rechazo de escritura enviando el id de otro profesional o de una cuenta no profesional.
- Llamada a la acción o a la ruta sin sesión.

Aparte: según el reviewer, AC-03 a AC-05 tienen tests automáticos o revisión por lectura. No cuentan como PASS manual.

### Observaciones

Ninguna.

## Cierre de ronda

- Funcionalidad o iniciativa: availability-schedule (INC-04A), fase 1
- URL: http://localhost:3000/dashboard/availability
- Commit: `cbf1beed2b66b71af90706a358d27848684604ae`
- Validador: Oztacen
- Resultados: horario semanal por profesional · 13 de 13 PASS
- Observaciones: ninguna
- Pendientes o bloqueados:
  - Developer humano: PENDIENTE · Equipo técnico
  - Publicador: PENDIENTE · Equipo técnico
  - Versionar este archivo y `docs/evidence/environment.md`
- Aceptación funcional: sí. Oztacen acepta la fase 1 en `cbf1bee`.

Nota: este resumen no autoriza cambios, merge ni liberación a DEV Beta (la liberación corresponde a DevOps / Integrador).
