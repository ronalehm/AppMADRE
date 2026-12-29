# Registro UAT: patients-identification (INC-02 · Identificación del paciente, Fase 1)

Formato: `docs/forms/uat.md` (secciones 5, 6 y 8). Reglas: `docs/SETUP.md`, «UAT y cambios solicitados».

## Portada

- Iniciativa: INC-02 · Pacientes, Fase 1 (identificación; spec patients-identification)
- Estado de la ronda: CERRADA
- PR: #14
- Rama: sin dato
- Commit probado: `9f2f5f749e63cab3d8430dbcbebfa1708206cab4`
- URL probada: http://localhost:3000/dashboard/attention/new
- Fecha: 29/12/2026
- Validador de Producto: Ronald
- Modalidad: sin dato

## Desviación de la regla de merge

El PR #14 se integró en `main` **antes** de la UAT. Queda anotado como desviación de la regla de merge de `docs/SETUP.md`, «UAT y cambios solicitados». La aceptación posterior no la corrige.

## Gate de inicio de ronda

- gate: obligatorio
- Justificación: sin dato
- alcance: PR
- PR: #14 · Rama: sin dato · Commit exacto: `9f2f5f749e63cab3d8430dbcbebfa1708206cab4`
- Datos para empezar: URL http://localhost:3000/dashboard/attention/new · Commit exacto `9f2f5f749e63cab3d8430dbcbebfa1708206cab4` · Casos UAT-01 a UAT-06 · Validador Ronald
- Anotación del entorno: `docs/evidence/environment.md`

| # | Condición | Estado |
|---|---|---|
| 1 | PR identificable, con rama y commit exacto | PR #14 y commit identificados; rama sin dato. PR ya integrado en `main` (ver desviación) |
| 2 | Verificaciones técnicas previas a UAT aprobadas por el reviewer | APROBADO del reviewer para este commit, según lo informado |
| 3 | Copia local o entorno de pruebas del commit del PR | Entorno local (URL de la portada); aplicación de la migración `0007` en la base de prueba: sin dato |
| 4 | Cuentas y bases de datos de prueba aisladas de producción | Anotación vigente en `docs/evidence/environment.md` |
| 5 | Alcance funcional y casos UAT disponibles para el Orchestrator | Casos UAT-01 a UAT-06 definidos en la spec (Fase 1) |
| 6 | Instrucciones sencillas para el usuario funcional | sin dato |

### Revisión técnica

APROBADO del reviewer para el commit `9f2f5f7`, según lo informado:

- vitest: 1362 pruebas PASS, 7 omitidas
- lint: PASS
- build: PASS
- AC-01 a AC-14 (AC-10 con base simulada)

### Entorno

Local. Anotación vigente en `docs/evidence/environment.md`.

## Registro UAT compacto

Entorno verificado: local, http://localhost:3000. alcance: PR.

Verificación de código (una vez por ronda y funcionalidad): sin dato.

### Pruebas

#### Automatizadas

| Prueba | Tipo | Estado de resultado | Commit exacto | Qué validó | Conclusión de impacto ante commit nuevo |
|---|---|---|---|---|---|
| Suite vitest, lint y build (reviewer) | automatizada | PASS (7 pruebas omitidas) | `9f2f5f7` | AC-01 a AC-14 (AC-10 con base simulada) | sin dato |
| M1: migraciones desde cero y repetición | automatizada | PASS | `9f2f5f7` | Base desechable `madre_m1` | sin dato |
| M7: reversión manual y reaplicación | automatizada | PASS | `9f2f5f7` | Base desechable `madre_m1` | sin dato |
| M7: borrar el usuario creador deja `created_by` nulo | automatizada | PASS previo | sin dato | Informado en la evidencia de la spec; no forma parte de esta corrida | sin dato |

M2 a M6: sin dato en este registro.

Estado de ciclo de vida: 1. resultado automatizado.

##### Salida de M1 y M7

Líneas tomadas del resultado de la corrida (fecha UTC 2026-12-29T19:39:29.300Z, commit `9f2f5f749e63cab3d8430dbcbebfa1708206cab4`):

```text
[PASS] Guarda: select current_database() es madre_m1
[PASS] Guarda: la base no tiene tablas de usuario
[PASS] M1: primera corrida del runner (7 OK)
[PASS] M1: segunda corrida del runner (7 SKIP)
[PASS] M7: reversion manual en una transaccion
    drop table patients; drop table persons; delete registro 0007; commit
[PASS] M7: persons, patients y registro 0007 no existen
    persons=false patients=false registro_0007=0
[PASS] M7: reaplicacion (6 SKIP y 1 OK)
[PASS] M7: persons, patients y registro 0007 existen
    persons=true patients=true registro_0007=1
```

#### Manuales

Resultados confirmados por Producto.

| Prueba | Tipo | Estado de resultado | Commit exacto | Qué validó el usuario | Conclusión de impacto ante commit nuevo |
|---|---|---|---|---|---|
| UAT-01 | manual | PASS | `9f2f5f7` | Registrar un menor | sin dato |
| UAT-02 | manual | PASS | `9f2f5f7` | Recuperar un paciente ya registrado | sin dato |
| UAT-03 | manual | PASS | `9f2f5f7` | Registrar adultos con DNI y CE, con ceros | sin dato |
| UAT-04 | manual | PASS | `9f2f5f7` | Datos inválidos; se vio «La fecha no puede ser futura.» | sin dato |
| UAT-05 | manual | PASS | `9f2f5f7` | Mismo documento desde dos ventanas. Clics a mano: no prueba concurrencia estricta | sin dato |
| UAT-06 | manual | PASS | `9f2f5f7` | El psicólogo no tiene acceso | sin dato |
| Caso adicional con admin | manual | NO EJECUTADO | `9f2f5f7` | No estaba entre los casos del brief | sin dato |

Estado de ciclo de vida de UAT-01 a UAT-06: 2. resultado manual confirmado.

**Resultado general: PASS (6 de 6).** El caso adicional con admin no cuenta en este total.

### Observaciones (12 campos)

| ID | Prueba relacionada | Descripción | Clasificación | Prioridad | Decisión | Autorización | Implementación (PR y/o ticket) | Regresión | Aceptación | Responsable / asignado | Estado de ciclo de vida |
|---|---|---|---|---|---|---|---|---|---|---|---|
| INC-02-ADJ-01 (OBS-01) | sin dato | El campo de documento no limita la longitud | UX (preliminar) | P3 | Posponer; no bloquea | Sin autorización | Cambio aparte en la sesión de Pacientes; ticket de Linear: PUBLICACIÓN PENDIENTE | PENDIENTE | sin dato | PENDIENTE | 4. mejora solicitada |

Detalle de INC-02-ADJ-01:

- Propuesta: DNI con máximo de 8 y teclado numérico; CE con máximo de 12 según el tipo; sin límite nuevo en nombres.
- A cuidar: un límite simple no debe recortar un valor pegado con espacios (AC-03).
- Versión observada: PENDIENTE (Ronald). La falta de límite se confirmó leyendo el código de `9f2f5f7`.

### Estados de ciclo de vida

1. resultado automatizado
2. resultado manual confirmado
3. evidencia pendiente
4. mejora solicitada
5. cambio autorizado
6. cambio implementado y revisado
7. revalidación funcional aceptada

## Resumen de cierre

```md
Funcionalidad o iniciativa: INC-02 · Pacientes, Fase 1 (identificación)
URL: http://localhost:3000/dashboard/attention/new
Commit: 9f2f5f749e63cab3d8430dbcbebfa1708206cab4
Validador: Ronald

Resultados (una línea por funcionalidad):
- UAT-01 · Registrar un menor · PASS
- UAT-02 · Recuperar un paciente ya registrado · PASS
- UAT-03 · Adultos con DNI y CE, con ceros · PASS
- UAT-04 · Datos inválidos · PASS
- UAT-05 · Mismo documento desde dos ventanas · PASS (no prueba concurrencia estricta)
- UAT-06 · Psicólogo sin acceso · PASS
- Caso adicional con admin · NO EJECUTADO

Observaciones:
- INC-02-ADJ-01 · esperado: el campo de documento limita la longitud (propuesta) · ocurrió: no la limita · prioridad: P3 · decisión de Producto: posponer

Pendientes o bloqueados:
- Ticket de Linear de INC-02-ADJ-01: PENDIENTE · quien administra el backlog
- Versión observada de INC-02-ADJ-01: PENDIENTE · Ronald
- Borrar la rama desechable de Neon: PENDIENTE · equipo técnico
- Developer original: PENDIENTE
- Publicador: PENDIENTE
- Gate de liberación a DEV Beta: PENDIENTE
Aceptación: sí
Nota: este resumen no autoriza cambios.
```

## Aceptación funcional

- Sí: Producto (Ronald) acepta la Fase 1 en el commit `9f2f5f749e63cab3d8430dbcbebfa1708206cab4`.
- Esta aceptación no aprueba specs ni autoriza cambios ni la liberación a DEV Beta.

---

# Fase 2: listado y ficha

## Portada (Fase 2)

- Iniciativa: INC-02 · Pacientes, Fase 2 (listado y ficha; spec patients-identification)
- Estado de la ronda: CERRADA
- PR: #16 (en borrador al iniciar la ronda)
- Rama: `feat/madre-pacientes-fase2`
- Commit probado: `d599700fbf9e93a2967e00e0ac18cd85f3c0558e`
- URL probada: http://localhost:3000/dashboard/patients
- Fecha: 29/12/2026
- Validador de Producto: Ronald
- Modalidad: ASISTIDA

## Gate de inicio de ronda (Fase 2)

- gate: obligatorio
- Justificación: sin dato
- alcance: PR
- PR: #16 · Rama: `feat/madre-pacientes-fase2` · Commit exacto: `d599700fbf9e93a2967e00e0ac18cd85f3c0558e`
- Datos para empezar: URL http://localhost:3000/dashboard/patients · Commit exacto `d599700fbf9e93a2967e00e0ac18cd85f3c0558e` · Casos UAT-07, UAT-08 y UAT-10 · Validador Ronald
- Anotación del entorno: `docs/evidence/environment.md`

| # | Condición | Estado |
|---|---|---|
| 1 | PR identificable, con rama y commit exacto | PR #16 (borrador), rama y commit identificados |
| 2 | Verificaciones técnicas previas a UAT aprobadas por el reviewer | APROBADO del 29/12/2026 para `d599700`, según lo informado |
| 3 | Copia local o entorno de pruebas del commit del PR | Entorno local. Commit servido en localhost según el brief, no verificado por `product` |
| 4 | Cuentas y bases de datos de prueba aisladas de producción | Anotación vigente en `docs/evidence/environment.md` |
| 5 | Alcance funcional y casos UAT disponibles para el Orchestrator | Casos UAT-07, UAT-08 y UAT-10 definidos en la spec (Fase 2) |
| 6 | Instrucciones sencillas para el usuario funcional | sin dato |

### Revisión técnica (Fase 2)

APROBADO del reviewer el 29/12/2026 para el commit `d599700`, según lo informado:

- Alcance: T6 a T10; AC-15 a AC-20, AC-23 y AC-24
- vitest: 1440 pruebas PASS, 7 omitidas
- lint: PASS
- build: PASS
- No ejecutado: SQL contra base real en la revisión; revisión visual a 390 px

El APROBADO del reviewer no es aceptación funcional.

## Registro UAT compacto (Fase 2)

Entorno verificado: local, http://localhost:3000. alcance: PR.

Verificación de código (una vez por ronda y funcionalidad): sin dato.

### Pruebas

#### Automatizadas

| Prueba | Tipo | Estado de resultado | Commit exacto | Qué validó | Conclusión de impacto ante commit nuevo |
|---|---|---|---|---|---|
| Suite vitest, lint y build (reviewer) | automatizada | PASS (7 pruebas omitidas) | `d599700` | AC-15 a AC-20, AC-23 y AC-24 | ajena → PASS vigente (ver «Impacto por commit») |

Estado de ciclo de vida: 1. resultado automatizado.

#### Manuales

Resultados informados en el resumen de Producto.

| Prueba | Tipo | Estado de resultado | Commit exacto | Qué validó el usuario | Conclusión de impacto ante commit nuevo |
|---|---|---|---|---|---|
| UAT-07 | manual | PASS | `d599700` | Admin busca pacientes y abre la ficha | ajena → PASS vigente (ver «Impacto por commit») |
| UAT-08 | manual | PASS | `d599700` | Psicólogo sin acceso a Pacientes | ajena → PASS vigente (ver «Impacto por commit») |
| UAT-10 | manual | PASS CON OBSERVACIÓN | `d599700` | CE buscado en minúsculas | ajena → PASS vigente (ver «Impacto por commit») |

Estado de ciclo de vida de UAT-07, UAT-08 y UAT-10: 2. resultado manual confirmado.

**Resultado general: PASS CON OBSERVACIÓN.**

### Impacto por commit

Comprobado con `git diff d599700 HEAD --stat`, con `HEAD` en `5cfa307`: un único archivo, `docs/evidence/patients-identification-uat.md` (165 inserciones).

| Commit posterior a `d599700` | Contenido | Conclusión |
|---|---|---|
| `625b874` `docs(uat): record INC-02 phase 1 acceptance (#18)` | Registro UAT de la Fase 1 | ajena → PASS vigente: solo documentación |
| `5cfa307` merge de `origin/main` en la rama | Integra `625b874` | ajena → PASS vigente: la diferencia frente a `d599700` es solo ese documento; no cambian código, pruebas ni configuración |

El mensaje del merge puede enmendarse, lo que cambiaría su hash; la conclusión se mantiene si el contenido no cambia.

### Observaciones (12 campos, Fase 2)

| ID | Prueba relacionada | Descripción | Clasificación | Prioridad | Decisión | Autorización | Implementación (PR y/o ticket) | Regresión | Aceptación | Responsable / asignado | Estado de ciclo de vida |
|---|---|---|---|---|---|---|---|---|---|---|---|
| INC-02-ADJ-02 | UAT-10 | El tipo de documento elegido (DNI/CE) se puede seleccionar, pero no cambia de color | VISUAL (preliminar) | PENDIENTE · Producto | Posponer al backlog | Sin autorización | PR #16 (comentario en el hilo: PUBLICACIÓN PENDIENTE); ticket de Linear: PUBLICACIÓN PENDIENTE | PENDIENTE · orchestrator | sin dato | PENDIENTE · orchestrator | 4. mejora solicitada |

Detalle de INC-02-ADJ-02:

- Esperado: el tipo de documento elegido (DNI/CE) se distingue.
- Ocurrió: se puede seleccionar, pero no cambia de color.
- Pantalla afectada: «Nueva atención» (`/dashboard/attention/new`), selector «Tipo de documento» de `modules/patients/components/PatientIdentification.tsx`, de la Fase 1. Ubicación confirmada leyendo el código; no está en el listado ni en la ficha de la Fase 2.
- Nota de lectura de código (no es diagnóstico ni verificación visual): `components/ui/toggle.tsx` define `aria-pressed:bg-muted` para el elemento pulsado. PENDIENTE · Developer: comprobar en pantalla si ese tono se distingue.
- Destino sugerido: comentario en el hilo del PR #16, como pospuesta al backlog.

## Resumen de cierre (Fase 2)

```md
Funcionalidad o iniciativa: INC-02 · Pacientes, Fase 2 (listado y ficha)
URL: http://localhost:3000/dashboard/patients
Commit: d599700fbf9e93a2967e00e0ac18cd85f3c0558e
Validador: Ronald

Resultados (una línea por funcionalidad):
- UAT-07 · Admin busca pacientes y abre la ficha · PASS
- UAT-08 · Psicólogo sin acceso a Pacientes · PASS
- UAT-10 · CE buscado en minúsculas · PASS CON OBSERVACIÓN
Resultado general: PASS CON OBSERVACIÓN

Observaciones:
- INC-02-ADJ-02 · esperado: el tipo de documento elegido (DNI/CE) se distingue · ocurrió: se puede seleccionar, pero no cambia de color · prioridad: PENDIENTE · Producto · decisión de Producto: posponer

Pendientes o bloqueados:
- Publicación de INC-02-ADJ-02 y ticket de Linear: PUBLICACIÓN PENDIENTE · quien administra el backlog
- Prioridad de INC-02-ADJ-02: PENDIENTE · Producto
- Commit servido en localhost: según el brief, no verificado por product
- Developer original y publicador: PENDIENTE · orchestrator
- Gate de liberación a DEV Beta: PENDIENTE · DevOps / Integrador
Aceptación: sí
Nota: este resumen no autoriza cambios, merge ni liberación.
```

## Aceptación funcional (Fase 2)

- Sí: Producto (Ronald) acepta la Fase 2 en el commit `d599700fbf9e93a2967e00e0ac18cd85f3c0558e`.
- Esta aceptación no aprueba specs ni autoriza cambios, merge ni liberación a DEV Beta.

---

# Fase 3: Inicio sin búsqueda ficticia

## Portada (Fase 3)

- Iniciativa: INC-02 · Pacientes, Fase 3 (Inicio sin búsqueda ficticia; spec patients-identification)
- Estado de la ronda: CERRADA
- PR: #19 (borrador)
- Rama: `feat/madre-pacientes-fase3`
- Commit probado: `6eeee83b763bd395880339334aecf7d23516290f`
- URL probada: http://localhost:3000/dashboard
- Fecha: sin dato
- Validador de Producto: Ronald
- Modalidad: ASISTIDA

## Gate de inicio de ronda (Fase 3)

- gate: obligatorio
- Justificación: sin dato
- alcance: PR
- PR: #19 · Rama: `feat/madre-pacientes-fase3` · Commit exacto: `6eeee83b763bd395880339334aecf7d23516290f`
- Datos para empezar: URL http://localhost:3000/dashboard · Commit exacto `6eeee83b763bd395880339334aecf7d23516290f` · Casos UAT-09 y UAT-11 · Validador Ronald
- Anotación del entorno: `docs/evidence/environment.md`

| # | Condición | Estado |
|---|---|---|
| 1 | PR identificable, con rama y commit exacto | PR #19 (borrador), rama y commit identificados |
| 2 | Verificaciones técnicas previas a UAT aprobadas por el reviewer | APROBADO emitido antes del commit, sobre el árbol de trabajo (ver «Revisión técnica») |
| 3 | Copia local o entorno de pruebas del commit del PR | Entorno local. Commit servido en localhost no verificado por `product` |
| 4 | Cuentas y bases de datos de prueba aisladas de producción | Anotación vigente en `docs/evidence/environment.md` |
| 5 | Alcance funcional y casos UAT disponibles para el Orchestrator | Casos UAT-09 y UAT-11 definidos en la spec (Fase 3) |
| 6 | Instrucciones sencillas para el usuario funcional | sin dato |

### Revisión técnica (Fase 3)

APROBADO del reviewer emitido antes del commit `6eeee83`, sobre el árbol de trabajo; después solo se marcaron las casillas de la spec. Según lo informado:

- `npx vitest run`: PASS (1426 pruebas, 7 omitidas)
- `npm run lint`: PASS
- `npm run build`: PASS
- No ejecutado: un chequeo lateral denegado (fecha de `.env.local` y clases `h-8`/`h-11`), que Ronald aceptó sin hacer

El APROBADO del reviewer no es aceptación funcional.

## Registro UAT compacto (Fase 3)

Entorno verificado: local, http://localhost:3000. alcance: PR.

Verificación de código (una vez por ronda y funcionalidad): sin dato.

### Pruebas

#### Automatizadas

| Prueba | Tipo | Estado de resultado | Commit exacto | Qué validó | Conclusión de impacto ante commit nuevo |
|---|---|---|---|---|---|
| Suite vitest, lint y build (reviewer) | automatizada | PASS (7 pruebas omitidas) | árbol de trabajo previo a `6eeee83` | sin dato | sin dato |

Estado de ciclo de vida: 1. resultado automatizado.

#### Manuales

Resultados informados en el resumen de Producto.

| Prueba | Tipo | Estado de resultado | Commit exacto | Qué validó el usuario | Conclusión de impacto ante commit nuevo |
|---|---|---|---|---|---|
| UAT-09 | manual | PASS | `6eeee83` | Inicio de recepción, con los dos enlaces altos y cómodos de tocar | sin dato |
| UAT-11 | manual | PASS | `6eeee83` | Inicio del psicólogo sin acceso | sin dato |

Estado de ciclo de vida de UAT-09 y UAT-11: 2. resultado manual confirmado.

**Resultado general: PASS (2 de 2).**

### Observaciones (12 campos, Fase 3)

Ninguna.

## Resumen de cierre (Fase 3)

```md
Funcionalidad o iniciativa: INC-02 · Pacientes, Fase 3 (Inicio sin búsqueda ficticia)
URL: http://localhost:3000/dashboard
Commit: 6eeee83b763bd395880339334aecf7d23516290f
Validador: Ronald

Resultados (una línea por funcionalidad):
- UAT-09 · Inicio de recepción, con los dos enlaces altos y cómodos de tocar · PASS
- UAT-11 · Inicio del psicólogo sin acceso · PASS
Resultado general: PASS (2 de 2)

Observaciones: ninguna

Pendientes o bloqueados:
- Commit servido en localhost: no verificado por product
- Developer original y publicador: PENDIENTE · orchestrator
- Gate de liberación a DEV Beta: PENDIENTE · DevOps / Integrador
Aceptación: sí
Nota: este resumen no autoriza cambios, merge ni liberación.
```

## Aceptación funcional (Fase 3)

- Sí: Producto (Ronald) acepta la Fase 3 en el commit `6eeee83b763bd395880339334aecf7d23516290f`.
- Esta aceptación no aprueba specs ni autoriza cambios, merge ni liberación a DEV Beta.
