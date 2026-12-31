# Validación del entorno

Anotación del entorno según `docs/SETUP.md`, «UAT y cambios solicitados», párrafo «Entorno».

> **Anotación vigente (31/12/2026), solo para el worktree `patients-history`.** Ver «Anotación vigente (31/12/2026)». Los demás worktrees siguen sin anotación vigente: sus `.env.local` están pendientes y sin verificar. `ep-noisy-pond-b6hasb2o.c-2.sa-east-1.aws.neon.tech` es la base de **producción**, y desde la carga del Excel contiene datos personales y de salud reales de menores. No se usa para desarrollo, pruebas ni UAT. Ver «Corrección: el host es producción (registro: 31/12/2026)». Las declaraciones previas se conservan como historia, marcadas donde quedó sustituido.

## Anotación vigente (31/12/2026)

Alcance: solo el worktree `patients-history`.

| Campo | Valor |
|---|---|
| Quién | Ronald |
| Cuándo | 31/12/2026 |
| Servicios validados | Clerk (instancia Development) y Neon (rama `pruebas`) |
| Resultado | Prueba preliminar de la Fase 2B superada (crear y editar paquete), con las filas de historial confirmadas. Alcance: preliminar |
| Aislamiento declarado | Aisladas de producción y solo con datos inventados (texto textual abajo) |

Declaración textual del usuario en el chat:

> «Confirmo que la rama pruebas de Neon y Clerk Development están aisladas de producción y solo tienen datos inventados. Ronald, 31/12.»

- Clerk: `grep -c pk_test_ .env.local` devolvió 1, ejecutado por el usuario.
- Neon: `grep -c ep-noisy-pond .env.local` devolvió 0, ejecutado por el usuario. Host: sin dato.
- No verificado en los paneles de Neon ni de Clerk por un agente.
- Si cambia la configuración (variables de entorno, credenciales, conexión o rama de base de datos, o instancia de un servicio), hay que revalidar y actualizar esta anotación.

## Anotación de montaje (histórica)

Declaración de Oztacen: «Clerk y Neon validados al montar el proyecto».

| Campo | Valor |
|---|---|
| Quién | Oztacen |
| Cuándo (fecha de montaje) | sin dato |
| Servicios validados | Clerk y Neon |
| Resultado | «validados», según la declaración |
| Aislamiento declarado | SUSTITUIDO el 31/12/2026, no vigente. Decía: «Cuentas y base de prueba aisladas de producción y de DEV Beta, sin datos reales» |

## Declaración de aislamiento (sustituida el 31/12/2026, no vigente)

> No era correcta: la base de Neon usada es la de producción. Se conserva el texto original.

Confirmada en el chat el 29/12/2026. Texto textual:

> «Confirmo que las cuentas y la base de prueba de Clerk y Neon están aisladas de producción y de DEV Beta, sin datos reales. Oztacen, [29/12].»

Respondió «sí» a:

1. Clerk usa instancia Development (claves `pk_test_`).
2. Neon usa un host distinto de producción y de DEV Beta.
3. Los datos son inventados, de ninguna persona real.

## Base de Neon (29/12/2026)

> Corregido el 31/12/2026: el título decía «Base de prueba de Neon». El host es producción; la migración 0007 se aplicó, por tanto, en producción.

- Host: `ep-noisy-pond-b6hasb2o.c-2.sa-east-1.aws.neon.tech`, indicado y autorizado por el usuario en el chat como base de prueba (sustituido el 31/12/2026: es producción).
- No verificado en el panel de Neon por un agente.
- Migración `0007_persons_patients.sql` aplicada por el usuario. Salida: `SKIP` de `0001` a `0006`, `OK` en `0007`.

## Migración 0011 en la base de Neon (29/12/2026)

> Corregido el 31/12/2026: el título decía «en la base de prueba de Neon». El host es producción; la migración se aplicó, por tanto, en producción.

- Migración `0011_availability.sql` aplicada por el usuario el 29/12/2026.
- Host `ep-noisy-pond-b6hasb2o.c-2.sa-east-1.aws.neon.tech`, base `neondb`. Las dos cadenas de `.env.local`, directa y `-pooler`, apuntan a él, según salida que pegó el usuario.
- Salida de `npm run db:migrate`: `SKIP` de `0001_app_users.sql` a `0010_catalog_codes.sql`, `OK` en `0011_availability.sql`.
- Fuente: salida pegada en el chat. No verificado en el panel de Neon por un agente.

## Migración 0014 en la base de Neon (registro: 30/12/2026)

> Corregido el 31/12/2026: el título decía «en la base de prueba de Neon». El host es producción; la migración se aplicó, por tanto, en producción.

- Migración `0014_patient_packages.sql` aplicada por el usuario. Fecha de aplicación: sin dato; la del título es la fecha de registro.
- Host `ep-noisy-pond-b6hasb2o.c-2.sa-east-1.aws.neon.tech`, directo y `-pooler`, según salida que pegó el usuario antes de copiar `.env.local` al worktree. Después, el script de datos de prueba, que solo acepta ese host, funcionó con el `.env.local` del worktree. Nombre de la base: sin dato.
- Salida de `npm run db:migrate`: `SKIP` de `0001_app_users.sql` a `0011_availability.sql`, `OK` en `0014_patient_packages.sql`. Las migraciones 0012 y 0013 no están en la rama.
- Datos de prueba: cinco pacientes inventados, CE PRUEBA0001 a PRUEBA0005, cargados por el usuario con un script temporal fuera del repositorio. Al 30/12/2026 seguían en la base, con el borrado pendiente. Actualización del 31/12/2026: borrados (ver «Borrado de los cinco pacientes de prueba»).
- Fuente: salida pegada en el chat. No verificado en el panel de Neon por un agente.

## Corrección: el host es producción (registro: 31/12/2026)

- Fuente: Ronald, en el chat, 30 y 31/12/2026. Textual: «este es producción» y «la base que te pase es producción ya te dije». No verificado en el panel de Neon por un agente.
- Host: `ep-noisy-pond-b6hasb2o.c-2.sa-east-1.aws.neon.tech`.
- La declaración de aislamiento del 29/12/2026 (Oztacen) y los títulos que llamaban a esta base «base de prueba» no eran correctos. La anotación deja de estar vigente.
- Las migraciones 0007, 0011 y 0014 se aplicaron, por tanto, en producción.
- Contenido antes de la carga del Excel, según declaró Ronald: «todo es inventado, no hay pacientes reales». Sobre las 6 cuentas profesionales: «todas son de prueba».
- La UAT de la Fase 2 de patients-history se ejecutó contra esta base. La excepción decidida por el propietario está en `docs/evidence/patients-history-uat.md`.

### Borrado de los cinco pacientes de prueba

CE PRUEBA0001 a PRUEBA0005, borrados. La salida del script mostró los cinco como «no está» y «Cambios confirmados.» Fecha y hora de ejecución: sin dato.

## Carga única del Excel en producción (registro: 31/12/2026)

- Ejecutada por el usuario con `scripts/patients-import/load.mjs --apply`, después de la UAT de la Fase 2. Hora: sin dato; la fecha del título es la de registro.
- Salida:

```text
Pacientes creados: 27. Paquetes: 56. Sesiones: 957.
Paquetes omitidos por ya existir: 0
Pacientes con fallo (sin cambios): 0
```

- Revisión previa, con un asistente temporal fuera del repositorio y sobre una copia de los datos: 0 errores, 67 de 67 avisos validados por el usuario, 82 celdas corregidas en la copia y 1 paciente excluido.
- Son 27 pacientes y no 28: el usuario indicó que uno no está activo. Regla que fijó: quien no tiene información, o la tiene errónea, se considera inactivo.
- Las citas se prepararon con el nombre del psicólogo y sin vincular cuentas (`professional_id` nulo). 236 no tienen psicólogo escrito en el Excel.
- Diferencia con la spec: preveía 28 pacientes y la copia después de las fases 2B a 2D. El usuario ordenó adelantarla. Conciliación con la spec: PENDIENTE, en su próxima revisión; responsable: sin dato.
- Fuente: lo dicho y la salida pegada por el usuario en el chat. No verificado en la base por un agente.

## Pendientes del entorno (31/12/2026)

Actualizado tras «Rama `pruebas` y estado de producción» y «Anotación vigente (31/12/2026)»:

| Pendiente | Estado |
|---|---|
| Creación de la rama de Neon `pruebas`, y si contenía la carga del Excel | La rama existe y antes de migrarla no contenía la carga (error 42P01 en `patient_packages`), según el usuario |
| Paso de los `.env.local` de los worktrees a esa rama | Este worktree: ya no menciona `ep-noisy-pond`; host nuevo sin dato. Demás worktrees: PENDIENTE · Ronald |
| Declaración de aislamiento para la próxima ronda | Este worktree: HECHO, declarada por Ronald el 31/12/2026 (no verificada en los paneles). Demás worktrees: PENDIENTE (no verificado) · Ronald. Antes: PENDIENTE |
| Confirmación de la instancia Development de Clerk | Este worktree: HECHO, `grep -c pk_test_` devolvió 1 y declaración de Ronald (no verificada en el panel). Demás worktrees: PENDIENTE (no verificado) · Ronald. Antes: PENDIENTE |
| Borrado de los demás pacientes inventados | HECHO: 6 pacientes de muestra y sus registros de admisión, según el usuario. Antes: PENDIENTE |
| Retiro del acceso de las cuentas de prueba | PENDIENTE · Ronald |
| Instancia de Clerk de producción | PENDIENTE · Ronald |
| Limpieza de horarios y plantillas inventados | PENDIENTE · horarios |

Hay anotación de entorno vigente solo para el worktree `patients-history`. En los demás worktrees, una ronda sigue exigiendo los puntos pendientes de aislamiento.

## Rama `pruebas` y estado de producción (registro: 31/12/2026)

Fuente: lo dicho y la salida pegada por el usuario en el chat. No verificado en el panel de Neon por un agente. Esta sección no es una anotación de entorno válida.

### Rama `pruebas`

- El `.env.local` de este worktree ya no menciona `ep-noisy-pond`: `grep -c` devolvió 0, ejecutado por el usuario.
- Antes de migrar, `patient_packages` no existía en la rama `pruebas` (error 42P01), por lo que no contenía la carga del Excel.
- Salida de `npm run db:migrate`, ejecutado por el usuario: `SKIP` de `0001` a `0010`, `OK` en `0011_availability.sql` y `OK` en `0014_patient_packages.sql`.
- Host: sin dato.
- La migración 0012 no está entre las de esta rama de código.

### Producción

- Según el usuario, ahora solo tiene pacientes reales: 27 pacientes, 56 paquetes y 957 citas.
- 6 pacientes de muestra y sus registros de admisión se borraron con SQL por orden del usuario.
- La migración 0012 está aplicada en producción y `admission_patients` referencia a `patients`.
