# APP MADRE — Roadmap de incrementos (propuesta)

**Versión:** v0.2 · 13/12/2026
**Estado:** propuesta para Product Roadmap. No es una SPEC ni autoriza implementación. Cada incremento entra al flujo del template (`claude --agent orchestrator`) como un pedido; el agente `spec` redacta la spec en borrador y el responsable la aprueba conforme a `docs/SETUP.md`.
**Fuentes:** `01`–`08`, `APP_MADRE_Handoff_Precios_v0.3/09_…`, `10_Decisiones_13-12-2026.md` (DEC-01 a DEC-37).

## 1. Principios

- Cada incremento deja algo **utilizable y verificable** con datos reales del incremento anterior; no se construyen pantallas aisladas con datos ficticios (`05` §7).
- Recepción es **un único proceso continuo** (UI-02 a UI-08), construido por etapas en los incrementos 2, 5, 6 y 7.
- Orden del proceso (DEC-08): paciente → servicio y admisión → condiciones → programación → Cliente/Tutor → consentimiento → pago y confirmación.
- El cobro de cuotas por sesión entra al alcance (DEC-28, 29, 35); sin bandeja de mora.
- Fuera de alcance: P02 (liquidación de honorarios), historia clínica completa, portal de autoservicio, integración con Teams (Teams es solo referencia de experiencia de uso para la agenda, DEC-30 y 34; no se integra), pasarela de pagos.

## 2. Ruta de incrementos

| # | Incremento | Pantallas | Resultado verificable | Necesita antes |
|---|---|---|---|---|
| 0 | **Base visual** | Sidebar, pantalla de referencia | Paleta MADRE validada | #1 (en curso) |
| 1 | **Roles y permisos** | UI-20 | Roles de MADRE con permisos por acción | #25, #19 |
| 2 | **Pacientes** | UI-09, UI-10, UI-02 | Búsqueda/alta por DNI/CE, clasificación automática, sin contacto (CA-01, CA-02) | #19 |
| 3 | **Catálogo y ofertas** | UI-18 (sin cuotas ni grupal) | 32 opciones; ofertas configurables (CA-08, CA-COM-01 a 23, 34, 35, 39) | #13 |
| 4a | **Profesionales y disponibilidad** | UI-19 | Horario semanal y servicios habilitados por psicólogo | #7 |
| 4b | **Agenda tipo Teams** | UI-11 | Serie recurrente, ocurrencia editable, libre/ocupado, sin superposición (DEC-30, 31, 34; CA-09, CA-11) | 4a |
| 5 | **Admisión** | UI-03 | Ramas 02.1, conjunta en pareja/familia (CA-03 a 07, DEC-23) | 2, #2 |
| 6 | **Condiciones, cronograma y plan de cuotas** | UI-04, UI-05 | Importe correcto; cronograma con fecha límite (DEC-32); cuotas atadas a sesión (CA-10, CA-COM-24 a 33, 36, 40) | 3, 4b, #11, #12, #15 |
| 7 | **Cierre de la contratación** | UI-06, UI-07, UI-08 | Tutor al final con herencia (DEC-05, 06); consentimiento adjunto (DEC-12); primer pago (CA-12 a 16) | 6, #3, #4, #5, #17 |
| 8 | **Operación de citas y cobro de cuotas** | UI-12, UI-13 a UI-16 | Asistencia por participante; cobro antes de «Asistió» (DEC-35); reprogramación 24 h; recuperación dentro de fecha límite (DEC-33); recordatorios (CA-17 a 20, CA-COM-37, 38) | 7, #14, #26, #16 |
| 9 | **Visibilidad** | UI-01, UI-17, historial UI-10 | Citas de hoy, cuotas a cobrar hoy, entregas pendientes | 8 |

Los `#` de la columna «Necesita antes» remiten a la tabla de pendientes del `10`.

La columna «Necesita antes» lista solo los bloqueos para iniciar la spec; la tabla de pendientes del `10` §10 indica todos los incrementos afectados.

## 3. Orden y paralelismo

- 0 en curso.
- 1 y 2 en paralelo al resolver #19 y #25.
- 3 al resolver #13.
- 4a → 4b.
- 5 depende de 2. 6 depende de 3 y 4b. 7 depende de 6. 8 depende de 7. 9 al final.
- Decisiones que más destraban, en orden (sugerencia del orquestador, no prioridad aprobada): #25, #12, #11, #7, #2.

## 4. Pendientes que afectan el roadmap

La tabla de pendientes, con el incremento afectado por cada uno, está en `10_Decisiones_13-12-2026.md` §10 «Pendientes que siguen abiertos». No se duplica aquí.

## 5. Observaciones del paquete de handoff

- El `04` §4 remite a `00_Handoff_Discovery_v0.1.md`; el archivo real es `APP_MADRE_Handoff_Discovery_v0.1.md`. Corregir el `04` en un cambio aparte.
- El `07` pide leer un README del paquete v0.2 que no existe en `docs/handoff/` (el `09` tiene su propio README).
- El Excel del catálogo está en `APP_MADRE_Handoff_Precios_v0.3/fuentes/`.
- `06` cita el commit `a6b6df4` de `ronalehm/AppMADRE`; es el commit base de este repositorio.
- La migración `0010_madre_reception_catalog.sql` citada en el `06` no está en el código rastreado del repositorio; existe una copia sin commit en `docs/handoff/codigo-inicial/MADRE_CODIGOS COMPLETOS CLERK-NEON/MADRE/db/migrations/`.
- El `09` (líneas 17, 278 y 418) sigue diciendo que P01 está pendiente y que el flujo no tiene espera de pago; prevalecen DEC-28, 29 y 35 del `10` (DEC-01). Actualizar el `09` en un cambio aparte.
- Excel duplicado sin commit en `APP_MADRE_Handoff_Precios_v0.3/` (ver DEC-36).
- `flujos/` y `cronogramas ejemplo/` no son fuente vigente (ver `10` §9).
