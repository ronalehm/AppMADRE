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
