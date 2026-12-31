# Validación del entorno

Anotación del entorno según `docs/SETUP.md`, «UAT y cambios solicitados», párrafo «Entorno».

> **Sin anotación vigente (corrección registrada el 31/12/2026).** `ep-noisy-pond-b6hasb2o.c-2.sa-east-1.aws.neon.tech` es la base de **producción**, y desde la carga del Excel contiene datos personales y de salud reales de menores. No se usa para desarrollo, pruebas ni UAT. La próxima ronda exige un entorno aislado y una anotación nueva. Ver «Corrección: el host es producción (registro: 31/12/2026)». Las declaraciones previas se conservan como historia, marcadas donde quedó sustituido.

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

Sin confirmar:

| Pendiente | Estado |
|---|---|
| Creación de la rama de Neon `pruebas`, y si fue anterior a la carga | PENDIENTE · Ronald |
| Paso de los `.env.local` de los worktrees a esa rama | PENDIENTE · Ronald |
| Borrado de los demás pacientes inventados | PENDIENTE · Ronald |
| Retiro del acceso de las cuentas de prueba | PENDIENTE · Ronald |
| Instancia de Clerk de producción | PENDIENTE · Ronald |
| Limpieza de horarios y plantillas inventados | PENDIENTE · horarios |

Si la rama `pruebas` se creó después de la carga, puede contener una copia de los datos reales: hay que comprobarlo antes de anotarla como entorno aislado.
