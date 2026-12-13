# APP MADRE — Roadmap de incrementos (propuesta)

**Versión:** v0.1 · 13/12/2026
**Estado:** propuesta para Product Roadmap. No es una SPEC ni autoriza implementación. Cada incremento entra al flujo del template (`claude --agent orchestrator`) como un pedido; el agente `spec` redacta la spec en borrador y el responsable la aprueba conforme a `docs/SETUP.md`.
**Fuentes:** `01`–`08`, `APP_MADRE_Handoff_Precios_v0.3/09_…`, `10_Decisiones_13-12-2026.md` (DEC-01 a DEC-25).

## 1. Principios

- Cada incremento deja algo **utilizable y verificable** con datos reales del incremento anterior; no se construyen pantallas aisladas con datos ficticios (`05` §7).
- Recepción es **un único proceso continuo** (UI-02 a UI-08), construido por etapas en los incrementos 3, 5 y 6.
- Orden del proceso (DEC-08): paciente → servicio y admisión → condiciones → programación → Cliente/Tutor → consentimiento → pago y confirmación.
- Fuera de alcance: P01 (cuotas posteriores), P02 (liquidación de honorarios), historia clínica completa, portal de autoservicio, integración con Teams, pasarela de pagos.

## 2. Incrementos

| # | Incremento | Módulos y pantallas | Resultado verificable | Criterios | Bloqueos o dependencias |
|---|---|---|---|---|---|
| 1 | **Base visual y catálogo** | Sidebar con los módulos · pantalla de referencia visual · Configuración: catálogo y condiciones (UI-18) | Administración consulta las 32 opciones y configura ofertas con servicios aplicables, «permite combinar», vigencia y estado. La pantalla de referencia valida la paleta MADRE antes de extenderla | CA-08, CA-COM-01 a 23, CA-COM-34, 35, 39 | Extraer los HEX del `logo.jpeg` y validarlos (`05` §5.2) |
| 2 | **Pacientes** | Pacientes: listado (UI-09) y ficha (UI-10) · búsqueda y alta por DNI/CE | Recepción busca por DNI/CE y recupera o crea un único paciente; clasificación automática (adulto desde 18 años); **sin datos de contacto** | CA-01, CA-02 | — |
| 3 | **Admisión** | Recepción, etapa 2 (UI-03) | La atención queda con terapia habilitada o derivada a consulta previa según las ramas de 02.1; en pareja y familia, validación sobre la atención en conjunto (DEC-23) | CA-03 a CA-07 | Definir en la SPEC la fuente del dato «tratamiento vigente» (`04` D03) |
| 4 | **Agenda base y profesionales** | Agenda (UI-11, UI-12 parcial) · Configuración: profesionales y disponibilidad (UI-19) | Se agenda una cita individual o una visita de 60 min; el sistema bloquea superposiciones de cada paciente y del profesional, incluidas las citas compartidas | CA-09, CA-11, CA-COM-23 | — |
| 5 | **Condiciones y cronogramas** | Recepción, etapas 3 y 4 (UI-04, UI-05) | Paquete regular, paquete mixto (DEC-18), ofertas (DEC-19 a 20, 24 a 25) e integrales calculan el importe correcto; un paquete genera exactamente sus sesiones con recurrencia y ajuste individual | CA-10, CA-COM-24 a 33, CA-COM-36, CA-COM-40 | Incrementos 1 y 4 |
| 6 | **Cierre de la contratación** | Recepción, etapas 5 y 6 (UI-06, UI-07, UI-08) · Pagos (UI-16, consulta) | Cliente/Tutor registrado al final, con herencia de identidad si es el paciente (DEC-05 a 06); consentimiento imprimible y adjunto firmado (DEC-12); pago inicial verificado; confirmación de citas o de la solicitud documentaria | CA-12 a CA-16, CA-COM-29 | Almacenamiento privado de documentos (riesgo de seguridad: SPEC propia). Revisión jurídica de los formatos (`08` §5) |
| 7 | **Operación de citas** | Agenda (UI-12) · Contrataciones (UI-13 a UI-15) | Asistencia por participante y consumo por cita (DEC-22); reprogramación y cancelación con regla de 24 h; recuperación; suspensión y reactivación; recordatorio 24 h; el saldo cuadra en cualquier secuencia | CA-17 a CA-20, CA-COM-37, 38 | Envío de correo (proveedor a definir en la SPEC) |
| 8 | **Visibilidad** | Inicio (UI-01) · Servicios documentarios (UI-17) · historial en la ficha del paciente | Recepción ve las citas del día y las entregas pendientes; la ficha muestra contrataciones, citas y saldos según permisos | Cierre de los incrementos A y B del handoff | — |

## 3. Orden y paralelismo

- 1 y 2 pueden especificarse de inmediato.
- 3 depende de 2. 4 puede avanzar en paralelo con 3.
- 5 depende de 1 y 4. 6 depende de 5. 7 depende de 6. 8 cierra al final.

## 4. Pendientes que afectan el roadmap

| Pendiente | Incremento afectado |
|---|---|
| Paleta oficial (HEX del logo) | 1 |
| Fuente del dato «tratamiento vigente» | 3 |
| Consentimiento en orientación para padres y talleres | 6 |
| Modalidad grupal (`grupal`, `taller`): participantes y cobro | 5 y 7 |
| Revisión jurídica de los consentimientos | 6 (activación) |
| Duración de servicios distintos de 40 min | 4 y 5 |

## 5. Observaciones del paquete de handoff

- `04` §4 remite a `00_Handoff_Discovery_v0.1.md`; el archivo real es `APP_MADRE_Handoff_Discovery_v0.1.md`.
- `07` pide leer un README del paquete que no existe en `docs/handoff/`.
- El Excel del catálogo está en `APP_MADRE_Handoff_Precios_v0.3/fuentes/`.
- `06` cita el commit `a6b6df4` de `ronalehm/AppMADRE`; es el commit base de este repositorio.
