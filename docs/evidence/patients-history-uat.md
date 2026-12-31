# Registro UAT: patients-history (Pacientes activos: paquete y cronograma)

Formato: `docs/forms/uat.md` (secciones 5, 6 y 8). Reglas: `docs/SETUP.md`, «UAT y cambios solicitados».

# Fase 2: ver paquetes y cronograma

## Portada

- Iniciativa: patients-history, Fase 2 (spec patients-history)
- Estado de la ronda: CERRADA
- PR: #23, https://github.com/ronalehm/AppMADRE/pull/23
- Rama: `feat/madre-patients-history`
- Commit probado: `f3a713704c69bc15f3634ad0a09a405436da1bb4`
- URL probada: http://localhost:3000/dashboard/patients
- Fecha de registro: 30/12/2026 (fecha del sistema al escribir este documento, no la de la ronda)
- Fecha y hora de la ronda: sin dato
- Validador de Producto: Ronald
- Modalidad: sin dato
- Fuente de los resultados: resumen de cierre emitido por `product` y pegado en el chat por el usuario
- Actualizado: 31/12/2026. La base usada era la de producción; aceptación mantenida con excepción (ver «Excepción de aislamiento»)

## Gate de inicio de ronda

- gate: obligatorio
- Justificación: el PR modifica comportamiento visible (listado, cronograma y ficha de pacientes)
- alcance: PR
- PR: #23 · Rama: `feat/madre-patients-history` · Commit exacto: `f3a713704c69bc15f3634ad0a09a405436da1bb4`
- Datos para empezar: URL http://localhost:3000/dashboard/patients · Commit exacto `f3a713704c69bc15f3634ad0a09a405436da1bb4` · Casos UAT-01 a UAT-07 · Validador Ronald
- Anotación del entorno: `docs/evidence/environment.md` (no vigente, según la corrección del 31/12/2026)

| # | Condición | Estado |
|---|---|---|
| 1 | PR identificable, con rama y commit exacto | PR #23, rama y commit identificados |
| 2 | Verificaciones técnicas previas a UAT aprobadas por el reviewer | APROBADO, sin bloqueantes, sobre el árbol antes del commit (ver «Revisión técnica») |
| 3 | Copia local o entorno de pruebas del commit del PR | Entorno local. Que localhost sirviera el commit probado no fue verificado por el orquestador |
| 4 | Cuentas y bases de datos de prueba aisladas de producción | **NO CUMPLIDA** (corregido el 31/12/2026): la base era la de producción. Excepción decidida por el propietario, ver «Excepción de aislamiento». Sustituido, decía: «Anotación vigente en `docs/evidence/environment.md`» |
| 5 | Alcance funcional y casos UAT disponibles para el Orchestrator | Casos UAT-01 a UAT-07, con su «Qué debe pasar» |
| 6 | Instrucciones sencillas para el usuario funcional | sin dato |

### Excepción de aislamiento (registro: 31/12/2026)

- Qué pasó: la ronda se ejecutó contra `ep-noisy-pond-b6hasb2o.c-2.sa-east-1.aws.neon.tech`, que es la base de producción, con cinco pacientes inventados. No se cumplió la condición 4 del gate.
- Datos en ese momento: antes de la carga del Excel, Ronald declaró «todo es inventado, no hay pacientes reales» y, sobre las 6 cuentas profesionales, «todas son de prueba».
- Decisión: a la pregunta «¿Mantenés la aceptación de la UAT con esa excepción registrada?», Ronald respondió «si».
- Es una excepción decidida por el propietario, no un cumplimiento de la condición 4. No se extiende a otras rondas: la próxima exige un entorno aislado y una anotación nueva.

### Revisión técnica

APROBADO del reviewer, sin bloqueantes, sobre el árbol antes del commit `f3a7137`. Según lo informado:

- `npx vitest run`: 2171 pruebas PASS, 7 omitidas de `profile.service.integrity.test.ts`
- `npm run lint`: código 0
- `npm run build`: código 0
- Servicios de la Fase 2 en PostgreSQL 17.12 local descartable: 69 comprobaciones, PASS. Se ejecutaron antes de la última corrección, que solo tocó la ficha y sus tests
- Verificaciones del PR en GitHub: sin dato

El APROBADO del reviewer no es aceptación funcional.

### Entorno y datos de prueba

- Aplicación en local, contra la base de producción (corregido el 31/12/2026; antes decía «base de prueba»). Migración `0014_patient_packages.sql` y base: ver `docs/evidence/environment.md`.
- Datos: cinco pacientes inventados, CE PRUEBA0001 a PRUEBA0005, cargados por el usuario con un script temporal fuera del repositorio. En los casos, «Uno», «Dos» y «Cuatro» son pacientes de prueba.
- Borrado de los cinco pacientes: HECHO (registro: 31/12/2026; fecha y hora de ejecución: sin dato). La salida del script mostró los cinco como «no está» y «Cambios confirmados.» Sustituye a: «Los datos siguen en la base de prueba. Borrado: PENDIENTE · Ronald.»

## Registro UAT compacto

Entorno verificado: local, http://localhost:3000, contra la base de producción (ver «Excepción de aislamiento»). alcance: PR.

Verificación de código (una vez por ronda y funcionalidad): listado, cronograma y ficha de pacientes | `modules/patients/components/PatientsView.tsx`, `modules/patients/components/PatientSchedule.tsx` y `modules/patients/components/PatientDetailSheet.tsx`, leídos por el orquestador | `f3a7137` (rama local y remota).

### Pruebas

Impacto (31/12/2026): el commit que agregue esta documentación no cambia código.

#### Automatizadas

| Prueba | Tipo | Estado de resultado | Commit exacto | Qué validó | Conclusión de impacto ante commit nuevo |
|---|---|---|---|---|---|
| Suite vitest (reviewer) | automatizada | PASS (2171 pasan, 7 omitidas) | árbol previo a `f3a7137` | Suite completa | ajena → PASS vigente: el commit de esta documentación no cambia código |
| Lint y build (reviewer) | automatizada | PASS (código 0) | árbol previo a `f3a7137` | `npm run lint` y `npm run build` | ajena → PASS vigente: el commit de esta documentación no cambia código |
| Servicios de la Fase 2 en PostgreSQL 17.12 local descartable | automatizada | PASS (69 comprobaciones) | árbol previo a la última corrección y a `f3a7137` | Servicios de la Fase 2; la corrección posterior solo tocó la ficha y sus tests | ajena → PASS vigente: el commit de esta documentación no cambia código |

Estado de ciclo de vida: 1. resultado automatizado.

#### Manuales

Resultados confirmados por Producto. Lo validado es el «Qué debe pasar» de cada caso.

| Prueba | Tipo | Estado de resultado | Commit exacto | Qué validó el usuario | Conclusión de impacto ante commit nuevo |
|---|---|---|---|---|---|
| UAT-01 · Listado (recepción) | manual | PASS | `f3a7137` | Uno muestra «Paquete de 8 sesiones» con «3 / 8 usadas» y «Paquete de 4 sesiones» con «1 / 4 usadas», sin sumarse; Dos, solo «Por sesión», «2 usadas»; Cuatro, «Sin cronograma» | ajena → PASS vigente: el commit de esta documentación no cambia código. Con la excepción de aislamiento |
| UAT-02 · Cronograma (recepción) | manual | PASS | `f3a7137` | Título del paciente correcto; fecha, hora, terapia, estado, terapeuta y notas; lo vacío dice «Por completar»; Uno con dos paquetes «En curso»; Dos muestra también el terminado, sin esa marca; nada editable | ajena → PASS vigente: el commit de esta documentación no cambia código. Con la excepción de aislamiento |
| UAT-03 · Completar fecha (recepción) | manual | PASS | `f3a7137` | La fecha futura se rechaza con «La fecha no puede ser futura.»; la válida muestra «Fecha de nacimiento guardada.» y la edad en ficha y listado; el formulario desaparece y el paquete sigue en la fila | ajena → PASS vigente: el commit de esta documentación no cambia código. Con la excepción de aislamiento |
| UAT-04 · Fecha ya completada (recepción) | manual | PASS | `f3a7137` | La segunda pestaña avisa «El paciente ya tiene fecha de nacimiento. Vuelve a cargar el listado.»; al recargar queda la primera fecha | ajena → PASS vigente: el commit de esta documentación no cambia código. Con la excepción de aislamiento |
| UAT-05 · Notas ocultas (recepción con marca de psicólogo) | manual | PASS | `f3a7137` | Dice «Notas ocultas» y no hay columna Notas | ajena → PASS vigente: el commit de esta documentación no cambia código. Con la excepción de aislamiento |
| UAT-06 · Sin permiso (psicólogo) | manual | PASS | `f3a7137` | Pacientes no está en el menú y la URL no muestra la pantalla ni datos | ajena → PASS vigente: el commit de esta documentación no cambia código. Con la excepción de aislamiento |
| UAT-07 · Celular, 390 px (recepción) | manual | PASS | `f3a7137` | Listado y cronograma de Uno se leen sin cortes y cada dato tiene su etiqueta | ajena → PASS vigente: el commit de esta documentación no cambia código. Con la excepción de aislamiento |

Estado de ciclo de vida de UAT-01 a UAT-07: 2. resultado manual confirmado.

**Resultado general: PASS (7 de 7)**, con la excepción de aislamiento registrada. Pruebas pendientes: ninguna.

### Observaciones (12 campos)

Ninguna.

### Notas técnicas pospuestas a la Fase 2B

Sugerencias técnicas, no observaciones UAT:

- Carga del listado en curso al guardar la fecha.
- Duplicación de `formatDate` y `usageText`.
- Tipos de `PatientsPage` y `onSaved`.

## Resumen de cierre

Bloque registrado el 30/12/2026, sin cambios. Lo que quedó sustituido está en «Actualización del cierre».

```md
Funcionalidad o iniciativa: patients-history, Fase 2 (ver paquetes y cronograma)
URL: http://localhost:3000/dashboard/patients
Commit: f3a713704c69bc15f3634ad0a09a405436da1bb4
Validador: Ronald

Resultados (una línea por funcionalidad):
- UAT-01 · Listado · PASS
- UAT-02 · Cronograma · PASS
- UAT-03 · Completar fecha · PASS
- UAT-04 · Fecha ya completada · PASS
- UAT-05 · Notas ocultas · PASS
- UAT-06 · Sin permiso · PASS
- UAT-07 · Celular, 390 px · PASS
Resultado general: PASS (7 de 7)

Observaciones: ninguna

Pendientes o bloqueados:
- Pruebas pendientes: ninguna
- Commit servido en localhost: no verificado por el orquestador
- Verificaciones del PR en GitHub: sin dato
- Borrado de los datos de prueba: PENDIENTE · Ronald
- Developer original y publicador: PENDIENTE · orchestrator
- Gate de liberación a DEV Beta: no evaluado
Aceptación: sí
Nota: este resumen no autoriza cambios, merge ni despliegue.
```

### Actualización del cierre (31/12/2026)

- Borrado de los datos de prueba: HECHO para los cinco pacientes, CE PRUEBA0001 a PRUEBA0005. Sustituye al pendiente del bloque.
- Aceptación: sí, mantenida con la excepción de aislamiento.
- Los demás pendientes del bloque siguen igual. Los del entorno están en `docs/evidence/environment.md`, «Pendientes del entorno».

## Después de la ronda: carga del Excel (registro: 31/12/2026)

- El usuario ejecutó la carga única en la misma base, después de la UAT: 27 pacientes, 56 paquetes y 957 sesiones, sin fallos. Detalle en `docs/evidence/environment.md`, «Carga única del Excel en producción».
- No formó parte de los casos UAT-01 a UAT-07; esta aceptación no la valida.
- La spec preveía 28 pacientes y la copia después de las fases 2B a 2D; el usuario ordenó adelantarla. Conciliación con la spec: PENDIENTE, en su próxima revisión; responsable: sin dato.
- Desde la carga, la base contiene datos personales y de salud reales de menores: no se usa para desarrollo, pruebas ni UAT.

## Aceptación funcional

- Sí: Producto (Ronald) acepta la Fase 2 en el commit `f3a713704c69bc15f3634ad0a09a405436da1bb4`.
- El 31/12/2026 se registra que Ronald mantiene la aceptación con la excepción de aislamiento: la condición 4 del gate no se cumplió.
- Esta aceptación vale para ese commit. No autoriza cambios, merge ni despliegue.

# Fase 2B: crear y editar paquetes

## Portada

- Iniciativa: patients-history, Fase 2B (spec patients-history)
- Estado: prueba PRELIMINAR, antes del PR. No es la UAT formal, no otorga un PASS definitivo y no habilita el merge
- **UAT formal: obligatoria y PENDIENTE**
- alcance: preliminar
- PR: todavía no existe
- Rama: `feat/madre-patients-history-2b`
- Versión probada: árbol de trabajo sin commit, con base en `9c5e70a`
- URL probada: http://localhost:3000/dashboard/patients
- Fecha: 31/12/2026
- Quién probó: Ronald (usuario)
- Anotación del entorno: `docs/evidence/environment.md` (sin anotación vigente)

## Registro UAT compacto

Entorno: local, http://localhost:3000. Host de la base usada: sin dato. alcance: preliminar.

Verificación de código (una vez por ronda y funcionalidad): sin dato.

### Pruebas

#### Automatizadas

Ejecutadas por el reviewer, con las variables de base de datos reemplazadas por valores inaccesibles. Resultado: APROBADO en 1 ciclo.

| Prueba | Tipo | Estado de resultado | Versión | Qué validó | Conclusión de impacto ante commit nuevo |
|---|---|---|---|---|---|
| Suite vitest (reviewer) | automatizada | PASS (2340 pasan, 7 omitidas) | preliminar, 31/12/2026, base `9c5e70a` | Suite completa | Se evalúa cuando exista el commit |
| Lint y build (reviewer) | automatizada | PASS | preliminar, 31/12/2026, base `9c5e70a` | Lint y build | Se evalúa cuando exista el commit |

Estado de ciclo de vida: 1. resultado automatizado.

#### Manuales

| Prueba | Tipo | Estado de resultado | Versión | Qué validó el usuario | Conclusión de impacto ante commit nuevo |
|---|---|---|---|---|---|
| Crear paquete | manual | PASS preliminar | preliminar, 31/12/2026, base `9c5e70a` | Paquete de 8 sesiones con el pago verificado: el cronograma muestra «0 / 8 usadas», «1 por semana» y «Sin citas registradas» | Se evalúa cuando exista el commit |
| Editar paquete | manual | PASS preliminar | preliminar, 31/12/2026, base `9c5e70a` | Al cambiar el total a 10, muestra «0 / 10 usadas» | Se evalúa cuando exista el commit |
| Historial de cambios | manual (consulta SQL sobre `patient_changes`) | PASS preliminar | preliminar, 31/12/2026, base `9c5e70a` | 3 filas, cada una con autor y hora: dos altas (total 8, dos pacientes y dos paquetes distintos) y una edición (total 10) del segundo paquete; `paymentVerified` verdadero en las tres | Se evalúa cuando exista el commit |

Estado de ciclo de vida: 2. resultado manual confirmado (preliminar).

### No probado contra una base real

- Edición concurrente sobre datos desactualizados (`stale`).
- Total menor que las sesiones registradas (`totalBelowSessions`).
- Escrituras simultáneas.
- Reversión de la operación cuando falla la escritura del historial.

### Sugerencias abiertas del reviewer

Sugerencias técnicas, no observaciones UAT:

- Un paquete importado con más sesiones que su total no permite cambiar ni siquiera la frecuencia sin subir el total.
- El mock de `patients.service.test.ts` se cambió fuera del plan (se agregó `imported: true`).
