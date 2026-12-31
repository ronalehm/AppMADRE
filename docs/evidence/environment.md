# Validación del entorno

Anotación del entorno según `docs/SETUP.md`, «UAT y cambios solicitados», párrafo «Entorno».

Declaración de Oztacen: «Clerk y Neon validados al montar el proyecto».

| Campo | Valor |
|---|---|
| Quién | Oztacen |
| Cuándo (fecha de montaje) | sin dato |
| Servicios validados | Clerk y Neon |
| Resultado | «validados», según la declaración |
| Aislamiento declarado | Cuentas y base de prueba aisladas de producción y de DEV Beta, sin datos reales |

## Declaración de aislamiento

Confirmada en el chat el 29/12/2026. Texto textual:

> «Confirmo que las cuentas y la base de prueba de Clerk y Neon están aisladas de producción y de DEV Beta, sin datos reales. Oztacen, [29/12].»

Respondió «sí» a:

1. Clerk usa instancia Development (claves `pk_test_`).
2. Neon usa un host distinto de producción y de DEV Beta.
3. Los datos son inventados, de ninguna persona real.

## Base de prueba de Neon (29/12/2026)

- Host: `ep-noisy-pond-b6hasb2o.c-2.sa-east-1.aws.neon.tech`, indicado y autorizado por el usuario en el chat como base de prueba.
- No verificado en el panel de Neon por un agente.
- Migración `0007_persons_patients.sql` aplicada por el usuario. Salida: `SKIP` de `0001` a `0006`, `OK` en `0007`.

## Migración 0011 en la base de prueba de Neon (29/12/2026)

- Migración `0011_availability.sql` aplicada por el usuario el 29/12/2026.
- Host `ep-noisy-pond-b6hasb2o.c-2.sa-east-1.aws.neon.tech`, base `neondb`. Las dos cadenas de `.env.local`, directa y `-pooler`, apuntan a él, según salida que pegó el usuario.
- Salida de `npm run db:migrate`: `SKIP` de `0001_app_users.sql` a `0010_catalog_codes.sql`, `OK` en `0011_availability.sql`.
- Fuente: salida pegada en el chat. No verificado en el panel de Neon por un agente.

## Migración 0015 en la base de prueba de Neon (30/12/2026)

- Autorizó el usuario en el chat, respondiendo «si» a «¿Autorizás aplicar la migración 0015 en la base de prueba de MADRE? No toca producción.» (texto transmitido por el orquestador).
- Aplicó el agente developer con `npm run db:migrate`, migración `0015_availability_templates.sql`.
- Host `ep-noisy-pond-b6hasb2o.c-2.sa-east-1.aws.neon.tech`, base `neondb`, comprobado antes de aplicar.
- Antes de aplicar, la única pendiente era la 0015. Salida: `SKIP` en las demás, `OK 0015_availability_templates.sql`.
- Verificación de solo lectura: existen `availability_template_sets`, `availability_week_choices` y `availability_day_changes` (6 columnas cada una) y la migración figura en `schema_migrations`.
- `schema_migrations` también registra `0012_admissions.sql` y `0014_patient_packages.sql`, que no están en `db/migrations` de esta rama.
- No verificado en el panel de Neon.
