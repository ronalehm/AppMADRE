# INC-02 Fase 1: identificación de pacientes, evidencia

Spec: `docs/specs/patients-identification.md`. Fecha: 29/12/2026.

Base usada: la base de prueba de Neon anotada en `docs/evidence/environment.md`, con `0007_persons_patients.sql` aplicada.

## Verificación de la migración

| Caso | Resultado | Alcance y notas |
|---|---|---|
| M1: aplicar `0001`–`0007` desde cero | NO EJECUTADO | Requiere una base descartable |
| M2: documento duplicado y mismo número con otro tipo | PASS 3/3 | |
| M3: documentos y tipo inválidos | PASS 5/5 | El tipo desconocido lo rechaza `persons_doc_number_check`; `persons_doc_type_check` no quedó probado aparte |
| M4: nombres inválidos y `search_name` | PASS 13/13 | |
| M5: dos altas simultáneas | PASS 6/6 | Dos conexiones WebSocket, `created_by` nulo. Ejecutó las dos sentencias SQL del servicio, no `registerPatient` ni el driver HTTP |
| M6: columnas de contacto | PASS 2/2 | `persons` y `patients` no tienen columnas de contacto |
| M7: `created_by` nulo, reversión y reaplicación | PASS parcial | `created_by` nulo comprobado; reversión y reaplicación NO EJECUTADO |

## Limpieza

- Filas inventadas restantes: 0.
- Script temporal borrado.

## Estado de la entrega

- UAT: NO EJECUTADA.
- El PR #14 se integró a `main` antes de la UAT.
