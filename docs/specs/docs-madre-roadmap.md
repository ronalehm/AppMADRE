# Roadmap de implementación de APP MADRE: fuente única y alineación documental

- Módulo: docs
- Estado: aprobado
- Fase actual: 1
- Ruta: SDD-LITE (solo documentación de `docs/handoff/`; sin código, esquema ni configuración)

## Objetivo

Consolidar `docs/handoff/11_Roadmap_incrementos.md` como **fuente única del Roadmap de implementación de APP MADRE** (incrementos INC-00 a INC-09, con INC-04A e INC-04B), registrar en `docs/handoff/10_Decisiones_13-12-2026.md` la propuesta mínima del responsable para P01 (plan de cuotas) y alinear los documentos del handoff que contradicen las decisiones vigentes. Destinatarios: el responsable de producto (aprobación de cada incremento), `orchestrator` y `spec` (entrada de cada spec de incremento) y el equipo de desarrollo.

## Alcance

- Incluye:
  - Registrar en el `10` las reglas de P01 propuestas por el responsable como DEC-38 a DEC-44 (una regla por decisión), marcar el pendiente #12 y el plazo del recordatorio de pago del #16 como resueltos al aprobarse esta spec, y registrar la mora (#27) y el momento de la segunda cuota de los integrales (#28) como pendientes identificados.
  - Reescribir el `11` como v0.3 con las 8 secciones por incremento, la escala S/M/L preliminar, el estado de cada incremento, el mapeo de capacidades reutilizables del Template V2 PRO y la declaración de que sustituye otras agrupaciones de incrementos.
  - Alinear `01`, `02`, `03`, `04`, `05`, `07` y `09` con DEC-01 a DEC-44, solo en los puntos con contradicción demostrada (evidencia archivo:línea en «Requisitos», R14 a R20).
- No incluye:
  - Código, esquema de base de datos, migraciones, configuraciones, hooks, agentes ni `docs/SETUP.md`.
  - Un segundo roadmap, un documento nuevo de decisiones ni la copia de decisiones fuera del `10` (los demás documentos las citan por ID).
  - La liquidación de honorarios (P02, pendiente #10): queda fuera del roadmap hasta su definición.
  - Cerrar pendientes distintos de los indicados en R4. Ningún pendiente se declara cerrado sin aprobación expresa.
  - Modificar `APP_MADRE_Handoff_Discovery_v0.1.md`, `06_Revision_repositorios.md`, `08_Consentimiento_informado_APP_MADRE.md` ni el `README.md` del paquete de precios. Son insumos de origen; el `11` declara qué partes del Discovery quedan sustituidas.
  - Leer, transcribir o commitear contenido de `docs/handoff/cronogramas ejemplo/` o de `docs/handoff/flujos/`, ni resolver el pendiente #21.
  - Eliminar el Excel duplicado (DEC-36) ni tocar `docs/handoff/codigo-inicial/`.
  - Fijar plazos, fechas, responsables o compromisos. Las estimaciones son preliminares.

## Requisitos

### Lote 1: decisiones y roadmap

**`10_Decisiones_13-12-2026.md` (T1)**

1. **R1. DEC-38 a DEC-44.** Añadir en §8 «Pagos por sesión (P01)» una tabla con estas decisiones, en este orden y con la columna «Estado» = `vigente al aprobarse la spec docs-madre-roadmap`:

   | ID | Decisión |
   |---|---|
   | DEC-38 | El administrador configura los servicios y ofertas que permiten pago en cuotas. |
   | DEC-39 | El plan de cuotas establece la cantidad, el importe y el momento de pago de cada cuota. |
   | DEC-40 | Recepción aplica las condiciones comerciales configuradas; no define planes de cuotas durante la atención. |
   | DEC-41 | El recordatorio de pago se envía 24 horas antes de la cita asociada a la cuota. El proveedor y la implementación técnica del envío no se fijan aquí: quedan en el #16 y en la spec del incremento correspondiente (INC-08). |
   | DEC-42 | El correo es el canal formal del recordatorio de pago; WhatsApp es opcional (solo si está autorizado). |
   | DEC-43 | Sin un plan de cuotas autorizado, corresponde pago único. |
   | DEC-44 | Se conservan los planes de cuotas documentados en las fuentes comerciales originales (`09` §4 OF-02 y OF-03, §5 integrales; CA-COM-14 a 17 y 19). |

   El texto de DEC-01 a DEC-37 no cambia.
2. **R2. Nota de §8.** Sustituir la nota de `10` línea 96 («No hay gestión de mora porque no se genera deuda. Lo que sigue abierto es el pendiente #12») por una nota sin contradicciones: P01 queda definido para el proceso ordinario de pago de cuotas por DEC-28, 29, 35 y 38 a 44 al aprobarse esta spec. DEC-35 impide registrar «Asistió» con la cuota de esa sesión pendiente cuando sea exigible. Siguen pendientes el tratamiento de la cuota impaga (mora, #27) y el momento de la segunda cuota de los integrales (#28).
3. **R3. Nuevos pendientes en §10.**
   - **#27 «Mora / cuota impaga».** Falta definir qué ocurre con la sesión asociada y con las siguientes cuando la cuota no se paga (reprogramar, consumir o suspender), vencimientos y recargos. Nota: DEC-35 ya impide atender con la cuota impaga. Incremento: INC-08.
   - **#28 «Momento de la segunda cuota de los integrales».** El `09` (líneas 305 y 385, CA-COM-19) no fija la sesión o fecha. Falta confirmar si la fija el administrador al configurar el plan (DEC-39). Hasta su resolución, ningún documento fija esa sesión o fecha ni la completa por analogía (DEC-44). Incrementos: INC-03 e INC-06.
4. **R4. Pendientes resueltos.**
   - **#12:** la columna «Qué falta definir» pasa a «Resuelto al aprobarse la spec docs-madre-roadmap (DEC-38, 39, 40, 43, 44)».
   - **#16:** pasa a «Proveedor de correo: abierto. Plazo del recordatorio de pago: resuelto al aprobarse la spec docs-madre-roadmap (DEC-41)».
   - **Línea «Cerrados el 13/12/2026» (`10` l.140):** añadir el cierre de #12 y del plazo de #16 con la misma condición.
   - Ningún otro pendiente cambia de estado.
5. **R5. Nomenclatura de incrementos.** La columna «Incremento» de §10 usa los ID del `11` v0.3: INC-00…INC-09, INC-04A e INC-04B. Ejemplos: «0» → «INC-00», «4a, 6 y 7» → «INC-04A, INC-06 e INC-07». «Fuera del roadmap», «—» y «Antes de commit» se conservan. La línea 5 del encabezado cita DEC-01 a DEC-44.

**`11_Roadmap_incrementos.md` v0.3 (T2)**

6. **R6. Encabezado.** Versión v0.3 con la fecha de edición. Estado: «fuente única del Roadmap de implementación de APP MADRE; propuesta, no autoriza implementación». Fuentes: `01` a `09`, el Discovery y el `10` (DEC-01 a DEC-44).
7. **R7. Declaración de fuente única.** Una sección inicial que declara:
   - El `11` sustituye cualquier otra agrupación u orden de incrementos: «Fases / incrementos propuestos» A, B y C del Discovery (`APP_MADRE_Handoff_Discovery_v0.1.md` l.48–56 y l.390), el «Orden de trabajo para Product Roadmap» del `05` §7 y la ruta 0–9 del `11` v0.2. Ante cualquier discrepancia, prevalece el `11`.
   - Trazabilidad histórica: esas planificaciones anteriores no se borran. Se conservan como referencia histórica (el Discovery y el `05` §7 en su lugar, con la nota de R15; la v0.2 en el historial de git). El `11` incluye una tabla de equivalencias «planificación anterior → INC-xx» (A, B, C del Discovery; puntos del `05` §7; ruta 0–9 de v0.2), con la referencia archivo:línea de cada origen.
   - Las decisiones viven solo en el `10`; el `11` las cita por ID sin reescribir su contenido.
   - Los pendientes viven solo en el `10` §10; el `11` los cita por `#`.
8. **R8. Principios.** Conservar los de v0.2 §1 y añadir:
   - Recepción es un proceso continuo de UI-02 a UI-08. Los incrementos parciales (INC-02, 05, 06 y 07) son entregables de desarrollo validados en UAT con datos de prueba, no procesos independientes que obliguen a recepción a repetir datos. «Nueva atención» se habilita a usuarios reales solo cuando el flujo continuo está completo, conforme al «Gate de liberación a DEV Beta» de `docs/SETUP.md`.
   - Ningún incremento inicia su implementación sin spec aprobada y sin resolver sus pendientes bloqueantes.
   - P02 queda fuera hasta su definición (#10).
   - Identidad visual propia de MADRE, Desktop First y estilo Apple de la base. De Lab Lansier se reutilizan convenciones de estructura y componentes (`06` §3), nunca su identidad, colores ni datos.
9. **R9. Escala S/M/L y estados.**
   - **S:** cabe en una fase SDD (≤ 5 tareas, ~15 archivos, `docs/SETUP.md` «Planes alcanzables»). **M:** 2–3 fases. **L:** 4 o más fases.
   - Son estimaciones **preliminares**, sin plazos, fechas ni responsables. El `11` las marca con la leyenda literal «preliminar, sin compromiso de plazo» en la escala, en la tabla resumen y en la sección 8 de cada incremento. Sustituyen la frase del `05` l.190 solo en lo relativo a estimaciones.
   - Estados permitidos: `no iniciado`, `en spec`, `en curso`, `en UAT`, `cerrado`.
10. **R10. Tabla resumen.** Columnas: ID · incremento · pantallas · ruta SDD prevista (la confirma el orquestador) · estimación (preliminar, sin compromiso de plazo) · estado · depende de · pendientes bloqueantes. Valores mínimos:

    | ID | Incremento | Pantallas | Ruta prevista | Est. | Estado | Depende de | Bloqueantes |
    |---|---|---|---|---|---|---|---|
    | INC-00 | Sistema visual Desktop First | Shell, sidebar, pantalla de referencia | SDD-LITE | S | en curso (worktree `visual-identity`, rama `feat/visual-identity`) | — | #1 |
    | INC-01 | Roles y permisos | UI-20 y navegación por permisos | SDD-ADVANCED | M | no iniciado | — | #25, #19, #18 |
    | INC-02 | Pacientes | UI-02, UI-09, UI-10 | SDD-ADVANCED | M | no iniciado | INC-01 (permisos) | #19, #18 |
    | INC-03 | Catálogo y ofertas | UI-18 | SDD-ADVANCED | M | no iniciado | INC-01 | #13 |
    | INC-04A | Profesionales y disponibilidad | UI-19 | SDD-ADVANCED | M | no iniciado | INC-01 | #7 |
    | INC-04B | Agenda y programación tipo Teams | UI-11, base de UI-05 | SDD-ADVANCED | L | no iniciado | INC-04A | — |
    | INC-05 | Admisión | UI-03 | SDD-ADVANCED | M | no iniciado | INC-02, INC-03 | #2 |
    | INC-06 | Contratación, cronograma y condiciones de pago | UI-04, UI-05, configuración de planes de cuotas en UI-18 | SDD-ADVANCED | L | no iniciado | INC-03, INC-04B, INC-05 | #11, #15, #28 |
    | INC-07 | Cliente/Tutor, consentimiento, pago inicial y confirmación | UI-06, UI-07, UI-08 | SDD-ADVANCED | L | no iniciado | INC-06 | #3, #4, #5, #17 (#8 para activar) |
    | INC-08 | Operación de citas, recuperaciones, suspensiones y cuotas posteriores | UI-12, UI-13, UI-14, UI-15, UI-16 | SDD-ADVANCED | L | no iniciado | INC-07 | #14, #16, #26, #27 |
    | INC-09 | Dashboard, historial y servicios documentarios | UI-01, UI-17, historial en UI-10 | SDD-ADVANCED | M | no iniciado | INC-08 | — |

    - **Dependencias nuevas frente a v0.2**, con su justificación en el `11`:
      - INC-02, INC-03 e INC-04A dependen de INC-01: el #25 incluye quién edita el catálogo y la disponibilidad, y el `05` §3 exige filtrar por permisos.
      - INC-05 depende de INC-03: UI-03 selecciona categoría y servicio del catálogo (`05` l.18).
    - **#12** deja de ser bloqueante de INC-06 al aprobarse esta spec.
    - **#6 y #7** afectan a INC-06 (modalidad grupal y duraciones) sin bloquear su spec si esta excluye `grupal`/`taller` y las duraciones no confirmadas; el `11` lo declara.
11. **R11. Ocho secciones por incremento.** Cada incremento (11 en total) tiene una subsección `### INC-xx — <nombre>` con exactamente estos 8 encabezados `####`, en este orden:
    1. Objetivo y resultado funcional
    2. Módulos, pantallas y funcionalidades
    3. Flujos de negocio, detallados y técnicos
    4. Diccionario de datos aplicable
    5. Dependencias y pendientes bloqueantes
    6. Capacidades existentes que se reutilizan
    7. Criterios de aceptación y UAT
    8. Estimación y estado

    Contenido mínimo (referencias por ID, sin copiar reglas):

    | INC | Flujos (`01`/`02`/`03`) | Datos (`04`) | Decisiones (`10`) | Criterios de aceptación |
    |---|---|---|---|---|
    | INC-00 | — (transversal; `05` §5) | — | — (#1) | `05` §5.2–5.4: paleta MADRE validada, contraste 4.5:1, pantalla de referencia aprobada a 1440×900, 1366×768 y 1920×1080; sin colores ni marca de Lab Lansier |
    | INC-01 | Transversal; `03` §7 (autorización en servidor) | Roles de `app_users` (`06` §2); `autoriza_id` en D12/D13 | DEC-17 | Navegación filtrada por permisos y verificación en servidor (`05` §3); roles de MADRE según #25 |
    | INC-02 | B01; `03` §3 (B01) | D01; identidad de PERSONA (`04` §2) | DEC-02, 03, 04, 07, 09, 10; RN-PAC | CA-01, CA-02 |
    | INC-03 | B02 (selección), B03 | D04, D05 | DEC-11, 18, 19, 20, 24, 25, 36 | CA-08; CA-COM-01 a 23, 30 a 35, 39 |
    | INC-04A | B04 (disponibilidad) | D07 | DEC-34 | Horario semanal y servicios habilitados por profesional; sin ficha de RRHH (`04` l.171) |
    | INC-04B | B04.1, B04.2; `03` §5 | D08 | DEC-26, 30, 31, 32, 33, 34 | CA-09, CA-10 (generación de la serie), CA-11 |
    | INC-05 | B02, B02.1, B02.2; `03` §4 | D03 | DEC-09, 10, 23, 37 | CA-03 a CA-07 |
    | INC-06 | B03, B04, B04.3; `03` §5 | D05, D06, D08, D10 (plan de cuotas) | DEC-18, 21, 25, 26, 28, 32, 38, 39, 40, 43, 44 | CA-10; CA-COM-14 a 19, 24 a 28, 31 a 33, 36, 40 |
    | INC-07 | B05, B06, B07; `03` §5 | D02, D06, D09, D10, D15 | DEC-04, 05, 06, 07, 08, 12, 13, 14, 15, 16, 21 | CA-12 (solicitud documentaria), CA-13 a CA-16; CA-COM-29 |
    | INC-08 | B08, B09, B10; `03` §6–7 | D08, D10, D11, D12, D13, D15 | DEC-22, 27, 28, 29, 31, 32, 33, 35, 41, 42 | CA-17 a CA-20; CA-COM-37, 38 |
    | INC-09 | B11 y consultas de B01/B08; `03` §8 | D01 (historial), D08, D10, D14 | DEC-37 | UI-01 (citas de hoy, cuotas a cobrar hoy), UI-17 (entregas con plazo y sin cita), historial en UI-10; CA-12 (entrega) |

    - **«Criterios de aceptación y UAT»:** indica que la UAT sigue `docs/SETUP.md` «UAT y cambios solicitados» y `docs/forms/uat.md`, con datos de prueba.
    - **INC-02 e INC-07, sección 5 (Dependencias y pendientes bloqueantes):** nota «La validación diferenciada por tipo de documento (DNI/CE) se define en la spec de este incremento». Es una nota de alcance: no es una decisión nueva, no crea ni cierra pendientes en el `10` §10 y no fija reglas de validación.
    - **INC-00:** declara «UAT visual: aprobación de la pantalla de referencia; no sustituye la aceptación funcional» (`05` l.190).
    - **Trazabilidad por funcionalidad (sección 2):** cada funcionalidad del incremento figura en una tabla con estas columnas: funcionalidad · módulo (`05`) · pantalla UI-xx (`05`) · flujo de negocio (`01`, B-xx) · flujo detallado (`02`) · flujo técnico (`03`) · datos (`04`, D-xx). Cada celda cita la referencia existente. Si una funcionalidad no tiene correspondencia en alguno de esos documentos, la celda dice «sin correspondencia» y el caso se lista como hallazgo en «Observaciones del paquete» (R13), sin inventar la referencia. En incrementos transversales (INC-00, INC-01) se admite «transversal» solo donde la tabla de contenido mínimo de R11 ya lo indica.
12. **R12. Capacidades reutilizables.** Una sección «Capacidades existentes del Template V2 PRO» con la tabla de «Reutilización» de esta spec (capacidad · evidencia · incrementos). La sección 6 de cada incremento cita sus filas.
    - Lab Lansier: solo convenciones (`06` §3).
    - `docs/handoff/codigo-inicial/`: insumo pendiente de evaluar (#18), no es capacidad del template.
13. **R13. Secciones finales.**
    - **Orden y paralelismo:** según las dependencias de R10, conservando de v0.2 §3 la nota de que el orden de destrabe es una sugerencia y no una prioridad aprobada.
    - **Fuera de alcance:** el `11` v0.2 §1 más P02.
    - **Observaciones del paquete:** incluye los hallazgos «sin correspondencia» de R11. Se conservan solo las observaciones no resueltas por esta spec (README faltante citado por el `07` l.5, ubicación del Excel, commit `a6b6df4`, migración `0010`, Excel duplicado, `flujos/` y `cronogramas ejemplo/` no vigentes). Las contradicciones del lote 2 se sustituyen por una línea: «Alineadas por la spec docs-madre-roadmap».

### Lote 2: alineación de documentos (T3, T4, T5)

**Regla común:**
- Cada documento alineado añade a su encabezado una línea «**Alineación:** conforme a `10_Decisiones_13-12-2026.md` (DEC-01 a DEC-44); roadmap en `11_Roadmap_incrementos.md` v0.3».
- Solo se editan las líneas citadas abajo; las decisiones se citan por ID, sin copiar su texto.
- Toda mención de P01 como «pendiente» pasa a «definido para el proceso ordinario de pago de cuotas por DEC-28, 29, 35 y 38 a 44 (`10` §8); siguen pendientes la mora (#27) y el momento de la segunda cuota de los integrales (#28)».
- «DNI» → «DNI o CE» (DEC-07, RN-PAC-02) solo en las 14 líneas citadas en R15, R17, R18 y R19, que describen la identificación de personas (paciente o Cliente/Tutor), aplicado igual en flujos de negocio, detallados y técnicos, diccionario de datos y pantallas. Inventario verificado con Grep de `DNI` en `01`, `02`, `03`, `04`, `05`, `07` y `09`:
  - Incluidas: `02` l.15, 27, 36, 247, 249, 263; `03` l.59, 63, 75, 177; `04` l.53; `05` l.17, 24, 67.
  - Excluidas (no cambian):
    - `04` l.307: cita literal del encabezado del Excel histórico `matriz.xlsx` (fuente original).
    - `03` l.171: regla de privacidad de logs («no imprimir nombres, DNI, diagnósticos o credenciales»); enumera datos sensibles, no describe la identificación de personas, y no figura entre las nueve referencias adicionales autorizadas.
    - `08` l.77, 80, 88: ya contemplan ambos documentos («DNI/CE»); además el `08` está fuera de alcance.
  - `01`, `07` y `09` no mencionan «DNI».
- La validación diferenciada por tipo de documento (DNI/CE) no se define en esta spec: queda para las futuras specs de INC-02 e INC-07 (R11).

14. **R14. `01_Flujo_de_negocio.md` (T3):**
    - l.5: «dos procesos financieros pendientes» → P01 definido y P02 pendiente.
    - l.47: nodo «P01 Cuotas posteriores: pendiente» → «P01 Cuotas por sesión (DEC-28, 29, 35, 38–44)».
    - l.80: estado de P01 → «Definido (`10` §8); mora pendiente #27».
    - l.116: «P01 y P02 no se implementan sin definición» → solo P02.
15. **R15. `05_Modulos_pantallas_y_diseno.md` (T3):**
    - l.17, l.24 y l.67: «DNI» → «DNI o CE» (DEC-07). En l.24, «Buscar por DNI/nombre» → «Buscar por DNI o CE/nombre».
    - §7 (l.182): nota inicial de que el orden de trabajo lo rige el `11` v0.3, que lo sustituye y prevalece; el contenido de §7 no se borra y queda como referencia histórica.
    - l.188: añadir DEC-38 a 44 a la definición de P01.
    - l.190: «No se fijan responsables, fechas, estimaciones ni prioridades contractuales» → «No se fijan responsables, fechas ni prioridades contractuales; las estimaciones preliminares S/M/L están en el `11`».
16. **R16. `07_Prompt_Claude.md` (T3):**
    - l.14: «P01 — cuotas posteriores y P02 — liquidación de honorarios permanecen pendientes» → P01 definido (`10` §8) y P02 pendiente.
    - Añadir que el roadmap vigente es el `11`.
17. **R17. `02_Flujos_detallados.md` (T4):**
    - l.5: `00_Handoff_Discovery_v0.1.md` → `APP_MADRE_Handoff_Discovery_v0.1.md`.
    - l.15, 27, 36, 247, 249 y 263: «DNI» → «DNI o CE» (DEC-07). l.15, 27 y 36: búsqueda e identificación del paciente (B01); l.247, 249 y 263: identificación del Cliente/Tutor (B05). En los nodos Mermaid (l.15, 247, 249) solo cambia el texto de la etiqueta.
    - l.331: la frase «P01 sigue pendiente; tener cuotas pactadas no autoriza la cobranza posterior automatizada» → las cuotas posteriores se rigen por DEC-28, 29, 35 y 38 a 44, y la mora sigue pendiente (#27).
    - **B08 (l.337–375):**
      - Antes de registrar «Atendida/Asistió», se cobra en recepción la cuota asociada a esa sesión cuando sea exigible (DEC-28, 29, 35); no se exige el saldo total de la contratación.
      - El estado de pago y el registro de asistencia son datos distintos (DEC-22, DEC-35): el bloqueo impide registrar la atención, sin alterar el historial clínico ni confundir el saldo económico con el saldo de sesiones.
      - Recordatorio de pago 24 h antes de la cita asociada (DEC-41, 42); el proveedor y el envío técnico remiten al #16 y a la spec de INC-08.
    - **B09 (l.393):** remitir la autorización de recuperación al #26 y la fecha límite a DEC-32 y 33.
    - **§P01 y P02 (l.439–446) y matriz (l.463):** P01 deja de figurar como «fuera de la implementación». El título de la sección pasa a «P01 definido y P02 pendiente», con una tabla que remite a DEC-28, 29, 35 y 38 a 44 y a #27; P02 se mantiene. CA-21 queda limitado a P02 y a la mora.
18. **R18. `03_Flujos_tecnicos_referencia.md` (T4):**
    - l.59, 63, 75 y 177: «DNI» → «DNI o CE» (DEC-07). l.59, 75 y 177: búsqueda e identificación del paciente (B01); l.63: identificación del Cliente/Tutor (B05). En el nodo Mermaid (l.75) solo cambia el texto de la etiqueta. l.171 no cambia (regla común).
    - l.65: «no crear deuda o política de mora» → «no crear política de mora (#27)», manteniendo que el pago inicial no genera deuda.
    - l.190: «no implementar cobranza posterior, abonos, bloqueo por deuda…» → el cobro de cuotas por sesión y el bloqueo de «Asistió» con la cuota de esa sesión pendiente cuando sea exigible forman parte del alcance (DEC-28, 29, 35); siguen fuera los abonos no pactados, la mora (#27) y P02.
19. **R19. `04_Diccionario_de_datos.md` (T5):**
    - l.5: añadir que la hoja «Guía de registro» solo vale para catálogo y precios (DEC-36).
    - l.53: «dni» → documento DNI o CE (DEC-07), sin inventar campos distintos de tipo y número de documento.
    - l.112: `00_Handoff_Discovery_v0.1.md` → `APP_MADRE_Handoff_Discovery_v0.1.md`.
    - l.126 (D05 `cuotas_previstas`): plan configurado por el administrador con cantidad, importe y momento de cada cuota (DEC-38, 39); sin plan autorizado, pago único (DEC-43).
    - l.131: «La gestión de cuotas posteriores sigue P01» → remitir a DEC-28, 29, 35, 38 a 44.
    - l.216: título D10 «(B07; P01 pendiente)» → «(B07, B08; P01 definido en `10` §8)».
    - l.234: conservar «no inventar … regla de mora» citando #27 y eliminar «Las cuotas previstas no constituyen un nuevo flujo de cobranza implementado».
    - l.318: P01 deja de ser pendiente; la mora (#27) y P02 siguen pendientes.
20. **R20. `09_Tarifario_y_condiciones_comerciales_APP_MADRE_v0.3.md` (T5):**
    - l.17 y l.427: «P01 … quedan pendientes» → P01 definido por DEC-28, 29, 35 y 38 a 44; P02 pendiente.
    - l.184: «P01 determinará cómo se gestiona posteriormente la cuota» → remitir a DEC-28, 29, 35 y 41.
    - l.278: mantener «sin reservas provisionales» y precisar que la espera de pago se refiere a la contratación: la primera cuota o el pago único se paga en el mismo acto, y las cuotas posteriores se pagan antes de la sesión asociada (DEC-26, 28, 29).
    - l.305 y l.385 (integrales): citar #28 sin fijar fecha.
    - l.418: «P01 sigue pendiente para operación posterior y mora» → «operación ordinaria definida por DEC-28, 29, 35 y 38 a 44; mora (#27) y segunda cuota de los integrales (#28) pendientes». Conservar «No completar cuota, porcentaje o fecha por analogía» (DEC-44).

## Criterios de aceptación

Lote 1 (T1, T2):

- [x] AC1 — Dado el `10`, cuando se busca `DEC-3[89]|DEC-4[0-4]`, entonces existen DEC-38 a DEC-44, una regla por ID, con el texto de R1 y el estado «vigente al aprobarse la spec docs-madre-roadmap». No hay ID duplicados y las filas de DEC-01 a DEC-37 no cambian en el diff.
- [x] AC2 — Dado el §10 del `10`, cuando se revisan los pendientes, entonces:
  - #12 figura como resuelto al aprobarse la spec y #16 conserva abierto el proveedor de correo.
  - Existen #27 (mora) y #28 (segunda cuota de integrales).
  - Ningún otro pendiente cambia de estado.
  - La columna «Incremento» usa los ID INC-xx.
- [x] AC3 — Dado el `10` §8, cuando se lee su nota, entonces no afirma que «no hay gestión de mora porque no se genera deuda», declara P01 definido para el proceso ordinario de pago de cuotas y mantiene pendientes la mora (#27) y la segunda cuota de los integrales (#28).
- [x] AC4 — Dado el `11` v0.3, cuando se cuentan los encabezados `### INC-`, entonces hay 11 (INC-00, 01, 02, 03, 04A, 04B, 05, 06, 07, 08, 09) y cada uno tiene los 8 encabezados `####` de R11 en orden (11 ocurrencias de cada encabezado).
- [x] AC5 — Dado el `11`, cuando se extrae cada `DEC-nn` citado, entonces todos existen en el `10`, y el `11` no contiene tablas que definan decisiones.
- [x] AC6 — Dado el `11`, cuando se extrae cada pendiente `#nn` citado, entonces todos existen en el `10` §10, y ninguno aparece como cerrado salvo #12 y el plazo del #16 con la condición de aprobación.
- [x] AC7 — Dado el `11`, cuando se revisa la tabla resumen, entonces cada incremento tiene una estimación S, M o L marcada «preliminar, sin compromiso de plazo» y un estado permitido (INC-00 «en curso», el resto «no iniciado»), sin fechas ni plazos.
- [x] AC8 — Dado el `11`, cuando se lee la sección de fuente única, entonces declara sustituidos los incrementos A, B y C del Discovery, el `05` §7 y la ruta de v0.2, que el `11` prevalece ante discrepancias, que esas planificaciones se conservan como históricas (con la tabla de equivalencias y sus referencias archivo:línea) y que las decisiones viven solo en el `10`.
- [x] AC9 — Dado el `11`, cuando se leen los principios, entonces:
  - Recepción UI-02 a UI-08 es un proceso continuo y los incrementos parciales son entregables de desarrollo.
  - Ningún incremento inicia sin aprobación ni con bloqueantes abiertos.
  - P02 queda fuera.
  - Se mantienen la identidad MADRE, Desktop First y el estilo Apple, sin identidad, colores ni datos de Lab Lansier.
- [x] AC10 — Dado el `11`, cuando se revisa «Capacidades existentes del Template V2 PRO», entonces cada fila cita una ruta que existe en el repositorio.
- [x] AC21 — Dado el `11`, cuando se revisa la tabla de trazabilidad de la sección 2 de cada incremento, entonces cada funcionalidad tiene las 6 correspondencias de R11 (módulo, pantalla UI-xx, flujo de negocio B-xx, flujo detallado `02`, flujo técnico `03`, datos D-xx), cada referencia citada existe en su documento, y las que faltan figuran como «sin correspondencia» y como hallazgo en «Observaciones del paquete», sin referencias inventadas.
- [x] AC23 — Dado el `11`, cuando se lee la sección 5 de INC-02 e INC-07, entonces contiene la nota de R11 sobre la validación diferenciada por tipo de documento (DNI/CE), y el diff del `10` no añade decisiones ni cambia pendientes por ese motivo.

Lote 2 (T3, T4, T5):

- [x] AC11 — Dado `docs/handoff/` sin `codigo-inicial/`, cuando se busca `00_Handoff_Discovery`, entonces hay 0 coincidencias.
- [x] AC12 — Dados `01`, `02`, `03`, `04`, `05`, `07` y `09`, cuando se busca `P01`, entonces ninguna coincidencia lo presenta como pendiente o fuera del alcance, y todas remiten a DEC del `10` §8 o al #27.
- [x] AC13 — Dado el `09` l.278 (o su línea equivalente tras la edición), cuando se lee, entonces mantiene «sin reservas provisionales» y es coherente con el cobro de cuotas antes de la sesión asociada (DEC-28, 29).
- [x] AC14 — Dado el `02` B08, cuando se lee, entonces exige cobrar la cuota asociada a esa sesión cuando sea exigible antes de registrar «Asistió» (DEC-35), no el saldo total de la contratación; distingue el estado de pago del registro de asistencia (DEC-22, DEC-35) sin alterar el historial clínico ni confundir saldo económico con saldo de sesiones; e incluye el recordatorio de pago 24 h antes de la cita asociada (DEC-41), remitiendo el envío técnico al #16 / spec de INC-08.
- [x] AC15 — Dadas las 14 líneas incluidas por la regla común (`02` l.15, 27, 36, 247, 249, 263; `03` l.59, 63, 75, 177; `04` l.53; `05` l.17, 24, 67, o sus equivalentes tras la edición), cuando se leen, entonces la identificación de personas usa «DNI o CE» (DEC-07) y no se añaden reglas de validación por tipo de documento. Cuando se busca `DNI` en `01`, `02`, `03`, `04`, `05`, `07` y `09`, entonces toda coincidencia que no dice «DNI o CE» es una exclusión listada en la regla común: `04` l.307 (literal del Excel histórico) y `03` l.171 (regla de logs) no cambian en el diff, y el `08` («DNI/CE») no cambia.
- [x] AC16 — Dado el `05`, cuando se leen §7 y l.190, entonces remiten al `11` para el orden de trabajo y las estimaciones preliminares.
- [x] AC17 — Dado cada documento alineado, cuando se lee su encabezado, entonces contiene la línea «Alineación» de la regla común.

Globales:

- [x] AC18 — Dado el cierre de cada lote, cuando se ejecutan `git status --short` y `git diff --stat`, entonces:
  - Solo cambian los archivos del plan de ese lote (y las casillas de esta spec).
  - Siguen sin seguimiento y sin modificar `.atl/`, el Excel duplicado, `codigo-inicial/`, `cronogramas ejemplo/` y `flujos/`.
  - No hay cambios en código, `db/`, configuraciones ni gobierno.
- [x] AC19 — Dado el diff completo, cuando se revisa, entonces no contiene nombres, documentos ni otros datos personales transcritos de `docs/handoff/cronogramas ejemplo/`; los cronogramas solo se citan como «ejemplo A, B y C» (`10` §9).
- [x] AC20 — Dado el diff completo, cuando se revisa, entonces ningún documento contiene reglas de liquidación de honorarios (P02) ni reglas de mora nuevas, ni fija la sesión o fecha de la segunda cuota de los servicios integrales (#28).
- [x] AC22 — Dado el diff completo, cuando se revisan el Discovery, el `05` §7 y el historial del `11`, entonces ninguna planificación anterior se ha borrado: el Discovery no cambia, el contenido de `05` §7 se conserva con la nota de R15 y la v0.2 sigue accesible en git.

## Diseño técnico

- Rutas (app/): no aplica.
- Componentes: no aplica.
- Hooks, services, schemas, stores: no aplica.
- Contrato de API: no aplica.
- Estructura del `11` v0.3: secciones en este orden:
  1. Fuente única y sustituciones (R7).
  2. Principios (R8).
  3. Escala y estados (R9).
  4. Ruta de incrementos (R10).
  5. Detalle por incremento (R11).
  6. Capacidades existentes del Template V2 PRO (R12).
  7. Orden y paralelismo.
  8. Fuera de alcance.
  9. Observaciones del paquete (R13).
- Archivos por tarea: ver «Plan de tareas». Todos están en `docs/handoff/` y ninguno es ruta sensible ni de gobierno.

## Reutilización

Capacidades del Template V2 PRO verificadas en el repositorio (base para R12):

| Capacidad | Evidencia | Incrementos |
|---|---|---|
| Autenticación Clerk + Neon y protección de rutas | `lib/auth.ts`, `proxy.ts`, `lib/db.ts`, `app/sign-in/`, `app/sign-up/`; specs `auth-clerk-neon`, `auth-home-redirect` | Todos (base) |
| Sincronización Clerk–Neon y webhooks | `app/api/webhooks/clerk/route.ts`; specs `sync-clerk-neon`, `sync-2-detection`, `sync-3-webhooks` | INC-01 |
| Roles y permisos | `lib/roles.ts` (`ROLES` user/admin/superadmin, `PERMISSIONS`, `can`, `canManageRole`); spec `users-admin-edit-role` | INC-01 (extender), resto (consumir) |
| Navegación por permisos | `lib/navigation.ts` (`NAV_ITEMS`, `visibleNavItems`), `components/shared/AppSidebar.tsx` | INC-00, INC-01 |
| Gestión de usuarios | `modules/users/` (`UsersView`, `UserDetailSheet`, `InviteUserDialog`, `EditUserDialog`, `DeleteUserDialog`, `RecoverUserDialog`, `utils/userPermissions.ts`); specs `users-admin-edit`, `users-hard-delete`, `users-logs-hardening` | INC-01 (UI-20) |
| Patrón de listado y detalle | `modules/users/components/UsersView.tsx` y `UserDetailSheet.tsx` (`05` §4) | INC-02, 06, 08, 09 |
| Cuenta, perfil y preferencias | `modules/account/` (`ProfileView`, `SettingsView`, `CustomFieldForm`, `hooks/useUiPreferences.ts`); specs `account-profile-contact`, `account-profile-custom-fields` | INC-00, INC-01 (UI-20) |
| Shell y tokens visuales | `app/dashboard/layout.tsx`, `app/globals.css`, `components/shared/` (`AppSidebar`, `NavUser`, `UserAvatar`, `UiPreferencesRoot`) | INC-00 |
| Primitivas shadcn instaladas | `components/ui/` (alert-dialog, avatar, badge, button, card, dialog, dropdown-menu, input, label, select, separator, sheet, sidebar, skeleton, switch, table, toggle, toggle-group, tooltip) | Todos |
| Dependencias instaladas sin cablear | `package.json`: `@tanstack/react-query`, `@tanstack/react-table` v9, `zod` v4, `zustand` v5, `axios` | INC-02 en adelante |
| Migraciones y scripts | `db/migrations/0001`–`0005`, `scripts/db-migrate.mjs` | INC-01, 02 (#18) |
| Endurecimiento de seguridad | spec `security-sec-1` | Todos |
| CI de PR | `.github/workflows/ci.yml`; spec `ci-pr-checks` | Todos |
| Proceso UAT | `docs/forms/uat.md`, `docs/uat/product-agent.md` | Todos |

- **Componentes shadcn por instalar:** calendario, pestañas, etc. Cada spec de incremento los decide con `npx shadcn@latest search`; esta spec no instala nada.
- **No se reutiliza:**
  - la identidad, los colores ni los datos de Lab Lansier;
  - el código de `docs/handoff/codigo-inicial/`, que es un insumo a evaluar en el #18.

## Archivos sensibles

Ninguno.

## Cambios de gobierno

Ninguno.

## Tests

- No aplica código: no hay unit tests (`docs/SETUP.md` «Unit testing»).
- La verificación la hace el reviewer al cierre de cada lote:
  - Relectura de las secciones editadas contra R1–R20 y AC1–AC23.
  - Grep de referencias:
    - `DEC-\d+` en el `11` y en los documentos alineados frente a las DEC del `10` (AC5).
    - `#\d+` del `11` frente al `10` §10 (AC6).
    - `^### INC-` y cada encabezado `####` de R11 (AC4).
    - `00_Handoff_Discovery` (AC11).
    - `P01` (AC12).
    - `DNI` en `01`, `02`, `03`, `04`, `05`, `07` y `09`, contrastado con el inventario de la regla común (AC15); `DNI/CE` en INC-02 e INC-07 del `11` (AC23).
    - `sin correspondencia` y las referencias `UI-\d+`, `B\d+`, `D\d+` de las tablas de trazabilidad del `11` frente a `01`–`05` (AC21).
    - `preliminar, sin compromiso de plazo` en el `11` (AC7).
  - `git status --short` y `git diff --stat` (AC18).
- El grep sobre `docs/specs` se hace con Grep/Read, no con Bash (`docs/SETUP.md` «Riesgos residuales»).

## Plan de tareas

### Fase 1

**Lote 1 (secuencial). Revisión del reviewer al cerrar el lote.**

- [x] T1 — Registrar DEC-38 a DEC-44, la nota de §8, los pendientes #27 y #28, #12 y #16 resueltos al aprobarse, y la nomenclatura INC-xx (R1–R5) · archivos: `docs/handoff/10_Decisiones_13-12-2026.md` · depende de: — · secuencial (base)
- [x] T2 — Reescribir el `11` como v0.3, fuente única con 8 secciones por incremento, S/M/L, estados y capacidades reutilizables (R6–R13) · archivos: `docs/handoff/11_Roadmap_incrementos.md` · depende de: T1 · secuencial

**Lote 2 (tras el APROBADO del reviewer sobre el lote 1). T3, T4 y T5 son paralelizables: archivos disjuntos y sin dependencia entre ellas. Revisión del reviewer al cerrar el lote.**

- [x] T3 — Alinear el flujo de negocio, las pantallas y el prompt (R14–R16) · archivos: `docs/handoff/01_Flujo_de_negocio.md`, `docs/handoff/05_Modulos_pantallas_y_diseno.md`, `docs/handoff/07_Prompt_Claude.md` · depende de: T2 · paralelo
- [x] T4 — Alinear los flujos detallados y técnicos (R17–R18) · archivos: `docs/handoff/02_Flujos_detallados.md`, `docs/handoff/03_Flujos_tecnicos_referencia.md` · depende de: T2 · paralelo
- [x] T5 — Alinear el diccionario de datos y el tarifario (R19–R20) · archivos: `docs/handoff/04_Diccionario_de_datos.md`, `docs/handoff/APP_MADRE_Handoff_Precios_v0.3/09_Tarifario_y_condiciones_comerciales_APP_MADRE_v0.3.md` · depende de: T2 · paralelo

Total de la fase: 5 tareas y 9 archivos.

**Nota de ejecución:** `05`, `10` y `11` ya tienen cambios sin commit en el árbol de trabajo. El developer parte de ese estado y lo conserva. El reviewer mide el diff de cada lote contra ese estado de partida, no contra `HEAD`.

## Preguntas abiertas

Ninguna.
