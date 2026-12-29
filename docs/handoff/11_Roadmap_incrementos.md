# APP MADRE — Roadmap de implementación

**Versión:** v0.3 · 13/12/2026
**Estado:** fuente única del Roadmap de implementación de APP MADRE; propuesta, no autoriza implementación. Cada incremento entra al flujo del template (`claude --agent orchestrator`) como un pedido; el agente `spec` redacta la spec en borrador y el responsable la aprueba conforme a `docs/SETUP.md`.
**Fuentes:** `01` a `09` (`09`: `APP_MADRE_Handoff_Precios_v0.3/09_Tarifario_y_condiciones_comerciales_APP_MADRE_v0.3.md`), `APP_MADRE_Handoff_Discovery_v0.1.md` y `10_Decisiones_13-12-2026.md` (DEC-01 a DEC-44).

## 1. Fuente única y sustituciones

- Este documento es la **fuente única** del orden y la agrupación de los incrementos de APP MADRE. Sustituye cualquier otra agrupación u orden de incrementos:
  - «Fases / incrementos propuestos» A, B y C del Discovery (`APP_MADRE_Handoff_Discovery_v0.1.md` l.48–56 y l.390).
  - «Orden de trabajo para Product Roadmap» del `05` §7.
  - La ruta 0–9 del `11` v0.2.
- Ante cualquier discrepancia entre esas planificaciones y este documento, **prevalece el `11`**.
- **Trazabilidad histórica.** Las planificaciones anteriores no se borran y se conservan como referencia histórica: el Discovery y el `05` §7 permanecen en su lugar; la v0.1 y la v0.2 del `11` siguen accesibles en el historial de git (commits `7e4899e` y `1e0ef79`).
- Las **decisiones** viven solo en el `10`; este documento las cita por ID sin reescribir su contenido.
- Los **pendientes** viven solo en el `10` §10; este documento los cita por `#`.

### Equivalencias: planificación anterior → INC-xx

| Origen | Referencia | Planificación anterior | Equivalente en v0.3 |
|---|---|---|---|
| Discovery | `APP_MADRE_Handoff_Discovery_v0.1.md:52` | A — Admisión y contratación | INC-02, INC-03, INC-04A, INC-04B, INC-05, INC-06 e INC-07 |
| Discovery | `APP_MADRE_Handoff_Discovery_v0.1.md:53` | B — Operación de citas | INC-08 |
| Discovery | `APP_MADRE_Handoff_Discovery_v0.1.md:54` | C — Pago de cuotas posteriores y liquidación de honorarios | Cuotas: INC-06 (configuración) e INC-08 (cobro), según el `10` §8. Honorarios: fuera del roadmap (P02, #10) |
| Discovery | `APP_MADRE_Handoff_Discovery_v0.1.md:390` | Proponer los incrementos mínimos para revisión | Este documento (INC-00 a INC-09) |
| `05` §7 | `05_Modulos_pantallas_y_diseno.md:184` | 1. Revisar AppMADRE local y reconciliar con lo existente | Sección 6 «Capacidades existentes del Template V2 PRO» e INC-01/INC-02 (#18) |
| `05` §7 | `05_Modulos_pantallas_y_diseno.md:185` | 2. Validar navegación y design system | INC-00 |
| `05` §7 | `05_Modulos_pantallas_y_diseno.md:186` | 3. Incremento vertical de recepción | INC-02, INC-05, INC-06 e INC-07 (flujo continuo UI-02 a UI-08), con INC-03 e INC-04B como base |
| `05` §7 | `05_Modulos_pantallas_y_diseno.md:187` | 4. Operación de citas, excepciones y solicitudes documentarias | INC-08 e INC-09 |
| `05` §7 | `05_Modulos_pantallas_y_diseno.md:188` | 5. P02 pendiente; P01 definido | P02 fuera del roadmap; P01 en INC-06 e INC-08 |
| `11` v0.2 | `1e0ef79:docs/handoff/11_Roadmap_incrementos.md:19` | 0 — Base visual | INC-00 |
| `11` v0.2 | `1e0ef79:docs/handoff/11_Roadmap_incrementos.md:20` | 1 — Roles y permisos | INC-01 |
| `11` v0.2 | `1e0ef79:docs/handoff/11_Roadmap_incrementos.md:21` | 2 — Pacientes | INC-02 |
| `11` v0.2 | `1e0ef79:docs/handoff/11_Roadmap_incrementos.md:22` | 3 — Catálogo y ofertas | INC-03 |
| `11` v0.2 | `1e0ef79:docs/handoff/11_Roadmap_incrementos.md:23` | 4a — Profesionales y disponibilidad | INC-04A |
| `11` v0.2 | `1e0ef79:docs/handoff/11_Roadmap_incrementos.md:24` | 4b — Agenda tipo Teams | INC-04B |
| `11` v0.2 | `1e0ef79:docs/handoff/11_Roadmap_incrementos.md:25` | 5 — Admisión | INC-05 |
| `11` v0.2 | `1e0ef79:docs/handoff/11_Roadmap_incrementos.md:26` | 6 — Condiciones, cronograma y plan de cuotas | INC-06 |
| `11` v0.2 | `1e0ef79:docs/handoff/11_Roadmap_incrementos.md:27` | 7 — Cierre de la contratación | INC-07 |
| `11` v0.2 | `1e0ef79:docs/handoff/11_Roadmap_incrementos.md:28` | 8 — Operación de citas y cobro de cuotas | INC-08 |
| `11` v0.2 | `1e0ef79:docs/handoff/11_Roadmap_incrementos.md:29` | 9 — Visibilidad | INC-09 |
| `11` v0.2 | `1e0ef79:docs/handoff/11_Roadmap_incrementos.md:35` | §3 Orden y paralelismo | Sección 7 «Orden y paralelismo» |
| `11` v0.1 | `7e4899e:docs/handoff/11_Roadmap_incrementos.md:18` | 1 — Base visual y catálogo | INC-00 e INC-03 |
| `11` v0.1 | `7e4899e:docs/handoff/11_Roadmap_incrementos.md:19` | 2 — Pacientes | INC-02 |
| `11` v0.1 | `7e4899e:docs/handoff/11_Roadmap_incrementos.md:20` | 3 — Admisión | INC-05 |
| `11` v0.1 | `7e4899e:docs/handoff/11_Roadmap_incrementos.md:21` | 4 — Agenda base y profesionales | INC-04A e INC-04B |
| `11` v0.1 | `7e4899e:docs/handoff/11_Roadmap_incrementos.md:22` | 5 — Condiciones y cronogramas | INC-06 |
| `11` v0.1 | `7e4899e:docs/handoff/11_Roadmap_incrementos.md:23` | 6 — Cierre de la contratación | INC-07 (la consulta de pagos UI-16 pasa a INC-08) |
| `11` v0.1 | `7e4899e:docs/handoff/11_Roadmap_incrementos.md:24` | 7 — Operación de citas | INC-08 |
| `11` v0.1 | `7e4899e:docs/handoff/11_Roadmap_incrementos.md:25` | 8 — Visibilidad | INC-09 |

## 2. Principios

- Cada incremento deja algo **utilizable y verificable** con datos reales del incremento anterior; no se construyen pantallas aisladas con datos ficticios (`05` §7).
- Recepción es **un único proceso continuo** (UI-02 a UI-08), construido por etapas en INC-02, INC-05, INC-06 e INC-07.
- Los incrementos parciales de recepción (INC-02, INC-05, INC-06 e INC-07) son **entregables de desarrollo** validados en UAT con datos de prueba, no procesos independientes que obliguen a recepción a repetir datos. «Nueva atención» se habilita a usuarios reales solo cuando el flujo continuo de UI-02 a UI-08 está completo, conforme al «Gate de liberación a DEV Beta» de `docs/SETUP.md`.
- Orden del proceso (DEC-08): paciente → servicio y admisión → condiciones → programación → Cliente/Tutor → consentimiento → pago y confirmación.
- El cobro de cuotas por sesión entra al alcance (DEC-28, 29, 35 y 38 a 44); sin bandeja de mora (#27 pendiente).
- Ningún incremento inicia su implementación **sin spec aprobada** y sin resolver sus pendientes bloqueantes.
- P02 (liquidación de honorarios) queda fuera hasta su definición (#10).
- **Identidad visual propia de MADRE**, Desktop First y estilo Apple de la base. De Lab Lansier se reutilizan solo convenciones de estructura y componentes (`06` §3), nunca su identidad, colores ni datos.
- Fuera de alcance: ver sección 8.

## 3. Escala y estados

Estimación **preliminar, sin compromiso de plazo**. No fija plazos, fechas ni responsables.

| Talla | Significado |
|---|---|
| S | Cabe en una fase SDD (≤ 5 tareas, ~15 archivos; `docs/SETUP.md` «Planes alcanzables») |
| M | 2–3 fases SDD |
| L | 4 o más fases SDD |

Esta escala sustituye la frase del `05` l.190 solo en lo relativo a estimaciones; no fija responsables, fechas ni prioridades contractuales.

Estados permitidos: `no iniciado`, `en spec`, `en curso`, `en UAT`, `cerrado`.

## 4. Ruta de incrementos

La ruta SDD es la prevista; la confirma el orquestador al recibir cada pedido. Los `#` remiten al `10` §10.

| ID | Incremento | Pantallas | Ruta SDD prevista | Estimación (preliminar, sin compromiso de plazo) | Estado | Depende de | Pendientes bloqueantes |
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

**Dependencias nuevas frente a v0.2:**

- INC-02, INC-03 e INC-04A dependen de INC-01: el #25 incluye quién edita el catálogo y la disponibilidad, y el `05` §3 exige filtrar la navegación por permisos.
- INC-05 depende de INC-03: UI-03 selecciona categoría y servicio del catálogo (`05` l.18).

**Otros cambios frente a v0.2:**

- El #12 deja de ser bloqueante de INC-06: resuelto al aprobarse la spec docs-madre-roadmap (DEC-38, 39, 40, 43, 44).
- El #6 (modalidad grupal) y el #7 (duraciones) afectan a INC-06 sin bloquear su spec, siempre que esta excluya `grupal`/`taller` y las duraciones no confirmadas.

## 5. Detalle por incremento

Las referencias se citan por ID; las reglas viven en su documento de origen. En las tablas de trazabilidad, «transversal» se usa solo en los flujos de INC-00 e INC-01; una celda sin referencia existente dice «sin correspondencia» y figura como hallazgo en la sección 9.

### INC-00 — Sistema visual Desktop First

#### 1. Objetivo y resultado funcional

Validar la paleta MADRE y aplicarla a los tokens, al shell y al sidebar de la base, con una pantalla de referencia aprobada antes de extender el sistema visual al resto de pantallas.

#### 2. Módulos, pantallas y funcionalidades

| Funcionalidad | Módulo (`05`) | Pantalla (`05`) | Flujo de negocio (`01`) | Flujo detallado (`02`) | Flujo técnico (`03`) | Datos (`04`) |
|---|---|---|---|---|---|---|
| Paleta y tokens MADRE (`05` §5.2) | sin correspondencia | sin correspondencia | transversal | transversal | transversal | sin correspondencia |
| Shell y sidebar Desktop First (`05` §3, §5.4) | sin correspondencia | sin correspondencia | transversal | transversal | transversal | sin correspondencia |
| Pantalla de referencia (`05` §7 punto 2) | sin correspondencia | sin correspondencia | transversal | transversal | transversal | sin correspondencia |

#### 3. Flujos de negocio, detallados y técnicos

Transversal; base en el `05` §5 (sistema visual).

#### 4. Diccionario de datos aplicable

No aplica.

#### 5. Dependencias y pendientes bloqueantes

- Depende de: —.
- Bloqueante: #1 (paleta oficial).
- Decisiones: no hay DEC específicas.

#### 6. Capacidades existentes que se reutilizan

«Shell y tokens visuales», «Navegación por permisos», «Cuenta, perfil y preferencias», «Primitivas shadcn instaladas», «Autenticación Clerk + Neon y protección de rutas», «Proceso UAT» (sección 6).

#### 7. Criterios de aceptación y UAT

- `05` §5.2–5.4: paleta MADRE validada, contraste 4.5:1, pantalla de referencia aprobada a 1440×900, 1366×768 y 1920×1080; sin colores ni marca de Lab Lansier.
- UAT visual: aprobación de la pantalla de referencia; no sustituye la aceptación funcional (`05` l.190).
- La UAT sigue `docs/SETUP.md` «UAT y cambios solicitados» y `docs/forms/uat.md`, con datos de prueba.

#### 8. Estimación y estado

S (preliminar, sin compromiso de plazo) · en curso (worktree `visual-identity`, rama `feat/visual-identity`).

### INC-01 — Roles y permisos

#### 1. Objetivo y resultado funcional

Roles de MADRE con permisos por acción, navegación filtrada por permisos y verificación de la autorización en el servidor, extendiendo la base de usuarios existente.

#### 2. Módulos, pantallas y funcionalidades

| Funcionalidad | Módulo (`05`) | Pantalla (`05`) | Flujo de negocio (`01`) | Flujo detallado (`02`) | Flujo técnico (`03`) | Datos (`04`) |
|---|---|---|---|---|---|---|
| Roles de MADRE con permisos por acción | Administración | UI-20 | transversal | transversal | `03` §7 | D12 (`autoriza_id`), D13 (`autorizacion`) |
| Navegación filtrada por permisos y verificación en servidor | sin correspondencia | sin correspondencia | transversal | transversal | `03` §7 | sin correspondencia |
| Gestión de usuarios del centro | Administración | UI-20 | transversal | transversal | `03` §7 | sin correspondencia |

#### 3. Flujos de negocio, detallados y técnicos

Transversal; `03` §7 (autorización real en servidor por operación).

#### 4. Diccionario de datos aplicable

Roles de `app_users` (`06` §2); `autoriza_id` en D12 y autorización en D13.

#### 5. Dependencias y pendientes bloqueantes

- Depende de: —.
- Bloqueantes: #25 (roles y permisos), #19 (Clerk y Neon propios de MADRE), #18 (matriz de esquema).
- Decisiones: DEC-17.

#### 6. Capacidades existentes que se reutilizan

«Roles y permisos» (extender), «Navegación por permisos», «Gestión de usuarios», «Cuenta, perfil y preferencias», «Sincronización Clerk–Neon y webhooks», «Migraciones y scripts», «Autenticación Clerk + Neon y protección de rutas», «Primitivas shadcn instaladas», «Endurecimiento de seguridad», «CI de PR», «Proceso UAT» (sección 6).

#### 7. Criterios de aceptación y UAT

- Navegación filtrada por permisos y verificación en servidor (`05` §3); roles de MADRE según #25.
- La UAT sigue `docs/SETUP.md` «UAT y cambios solicitados» y `docs/forms/uat.md`, con datos de prueba.

#### 8. Estimación y estado

M (preliminar, sin compromiso de plazo) · no iniciado.

### INC-02 — Pacientes

#### 1. Objetivo y resultado funcional

Recepción busca por documento de identidad y recupera o registra un único paciente, con clasificación automática y sin datos de contacto; listado y ficha de pacientes. Es la primera etapa del flujo continuo de recepción.

#### 2. Módulos, pantallas y funcionalidades

| Funcionalidad | Módulo (`05`) | Pantalla (`05`) | Flujo de negocio (`01`) | Flujo detallado (`02`) | Flujo técnico (`03`) | Datos (`04`) |
|---|---|---|---|---|---|---|
| Búsqueda e identificación del paciente por documento | Recepción | UI-02 | B01 | `02` B01 | `03` §3 (B01) | D01 |
| Registro del paciente con clasificación automática y sin contacto | Recepción | UI-02 | B01 | `02` B01 | `03` §3 (B01) | D01 |
| Listado de pacientes | Pacientes | UI-09 | B01 | `02` B01 | `03` §3 (B01) | D01 |
| Ficha de paciente (identificación) | Pacientes | UI-10 | B01 | `02` B01 | `03` §3 (B01) | D01 |

#### 3. Flujos de negocio, detallados y técnicos

B01 (`01` §4); `02` B01; `03` §3 (B01) y §8.

#### 4. Diccionario de datos aplicable

D01; identidad de PERSONA (`04` §2).

#### 5. Dependencias y pendientes bloqueantes

- Depende de: INC-01 (permisos).
- Bloqueantes: #19, #18.
- Decisiones: DEC-02, 03, 04, 07, 09, 10; reglas RN-PAC (`10` §2).
- La validación diferenciada por tipo de documento (DNI/CE) se define en la spec de este incremento.

#### 6. Capacidades existentes que se reutilizan

«Patrón de listado y detalle», «Roles y permisos» (consumir), «Dependencias instaladas sin cablear», «Migraciones y scripts», «Autenticación Clerk + Neon y protección de rutas», «Primitivas shadcn instaladas», «Endurecimiento de seguridad», «CI de PR», «Proceso UAT» (sección 6).

#### 7. Criterios de aceptación y UAT

- CA-01, CA-02.
- Entregable de desarrollo dentro del flujo continuo de recepción (sección 2).
- La UAT sigue `docs/SETUP.md` «UAT y cambios solicitados» y `docs/forms/uat.md`, con datos de prueba.

#### 8. Estimación y estado

M (preliminar, sin compromiso de plazo) · no iniciado.

### INC-03 — Catálogo y ofertas

#### 1. Objetivo y resultado funcional

Administración consulta el catálogo de 32 opciones y configura ofertas con servicios aplicables, combinación de servicios, vigencia y estado, sin listas fijas en el código.

#### 2. Módulos, pantallas y funcionalidades

| Funcionalidad | Módulo (`05`) | Pantalla (`05`) | Flujo de negocio (`01`) | Flujo detallado (`02`) | Flujo técnico (`03`) | Datos (`04`) |
|---|---|---|---|---|---|---|
| Catálogo de categorías, servicios y tarifas | Configuración | UI-18 | B02 (selección), B03 | `02` B02, B03 | `03` §3 (B02, B03) | D04 |
| Ofertas configurables (servicios aplicables, combinación, vigencia, estado) | Configuración | UI-18 | B03 | `02` B03 | `03` §3 (B03) | D05 |

#### 3. Flujos de negocio, detallados y técnicos

B02 (selección) y B03 (`01` §4); `02` B02, B03; `03` §3 (B02, B03).

#### 4. Diccionario de datos aplicable

D04, D05.

#### 5. Dependencias y pendientes bloqueantes

- Depende de: INC-01.
- Bloqueante: #13 (nombres de terapia).
- Afecta sin bloquear (`10` §10): #28.
- Decisiones: DEC-11, 18, 19, 20, 24, 25, 36.

#### 6. Capacidades existentes que se reutilizan

«Roles y permisos» (consumir), «Dependencias instaladas sin cablear», «Autenticación Clerk + Neon y protección de rutas», «Primitivas shadcn instaladas», «Endurecimiento de seguridad», «CI de PR», «Proceso UAT» (sección 6).

#### 7. Criterios de aceptación y UAT

- CA-08; CA-COM-01 a 23, 30 a 35, 39.
- La UAT sigue `docs/SETUP.md` «UAT y cambios solicitados» y `docs/forms/uat.md`, con datos de prueba.

#### 8. Estimación y estado

M (preliminar, sin compromiso de plazo) · no iniciado.

### INC-04A — Profesionales y disponibilidad

#### 1. Objetivo y resultado funcional

Registrar el horario semanal y los servicios habilitados de cada profesional, como base de la agenda, sin ficha de RRHH.

#### 2. Módulos, pantallas y funcionalidades

| Funcionalidad | Módulo (`05`) | Pantalla (`05`) | Flujo de negocio (`01`) | Flujo detallado (`02`) | Flujo técnico (`03`) | Datos (`04`) |
|---|---|---|---|---|---|---|
| Servicios habilitados por profesional | Configuración | UI-19 | B04 | `02` B04 | `03` §3 (B04) | D07 |
| Horario semanal (disponibilidad) | Configuración | UI-19 | B04 | `02` B04 | `03` §3 (B04) | D07 |

#### 3. Flujos de negocio, detallados y técnicos

B04, disponibilidad (`01` §4); `02` B04; `03` §3 (B04).

#### 4. Diccionario de datos aplicable

D07.

#### 5. Dependencias y pendientes bloqueantes

- Depende de: INC-01.
- Bloqueante: #7 (duraciones).
- Decisiones: DEC-34.

#### 6. Capacidades existentes que se reutilizan

«Roles y permisos» (consumir), «Dependencias instaladas sin cablear», «Autenticación Clerk + Neon y protección de rutas», «Primitivas shadcn instaladas», «Endurecimiento de seguridad», «CI de PR», «Proceso UAT» (sección 6).

#### 7. Criterios de aceptación y UAT

- Horario semanal y servicios habilitados por profesional; sin ficha de RRHH (`04` l.171).
- La UAT sigue `docs/SETUP.md` «UAT y cambios solicitados» y `docs/forms/uat.md`, con datos de prueba.

#### 8. Estimación y estado

M (preliminar, sin compromiso de plazo) · no iniciado.

### INC-04B — Agenda y programación tipo Teams

#### 1. Objetivo y resultado funcional

Agenda operativa con libre/ocupado por profesional y la base de la programación de UI-05: cita individual y serie recurrente con ocurrencia editable, sin superposición de citas del paciente ni del profesional.

#### 2. Módulos, pantallas y funcionalidades

| Funcionalidad | Módulo (`05`) | Pantalla (`05`) | Flujo de negocio (`01`) | Flujo detallado (`02`) | Flujo técnico (`03`) | Datos (`04`) |
|---|---|---|---|---|---|---|
| Agenda día/semana/mes con libre/ocupado por profesional | Agenda | UI-11 | B04, B08 | `02` B04 | `03` §5 | D07, D08 |
| Programación de una cita individual | Recepción / Agenda | UI-05 (base) | B04 | `02` B04.1 | `03` §5 | D08 |
| Serie recurrente con ocurrencia editable | Recepción / Agenda | UI-05 (base) | B04 | `02` B04.2 | `03` §5 | D08 |
| Control de superposición de paciente y profesional | Agenda | UI-11, UI-05 (base) | B04 | `02` B04 | `03` §3 (B04) | D08 |

#### 3. Flujos de negocio, detallados y técnicos

B04.1 y B04.2 (`02`); B04 (`01` §4); `03` §5.

#### 4. Diccionario de datos aplicable

D08 (con D07 como fuente de disponibilidad).

#### 5. Dependencias y pendientes bloqueantes

- Depende de: INC-04A.
- Bloqueantes: —.
- Decisiones: DEC-26, 30, 31, 32, 33, 34.

#### 6. Capacidades existentes que se reutilizan

«Roles y permisos» (consumir), «Dependencias instaladas sin cablear», «Autenticación Clerk + Neon y protección de rutas», «Primitivas shadcn instaladas», «Endurecimiento de seguridad», «CI de PR», «Proceso UAT» (sección 6).

#### 7. Criterios de aceptación y UAT

- CA-09, CA-10 (generación de la serie), CA-11.
- La UAT sigue `docs/SETUP.md` «UAT y cambios solicitados» y `docs/forms/uat.md`, con datos de prueba.

#### 8. Estimación y estado

L (preliminar, sin compromiso de plazo) · no iniciado.

### INC-05 — Admisión

#### 1. Objetivo y resultado funcional

La atención queda con el servicio habilitado o derivada a consulta previa según las ramas de 02.1, con validación conjunta en pareja y familia. Segunda etapa del flujo continuo de recepción.

#### 2. Módulos, pantallas y funcionalidades

| Funcionalidad | Módulo (`05`) | Pantalla (`05`) | Flujo de negocio (`01`) | Flujo detallado (`02`) | Flujo técnico (`03`) | Datos (`04`) |
|---|---|---|---|---|---|---|
| Selección de categoría y servicio | Recepción | UI-03 | B02 | `02` B02 | `03` §3 (B02) | D03, D04 |
| Validación terapéutica 02.1 y oferta de consulta previa | Recepción | UI-03 | B02 | `02` B02.1, B02.2 | `03` §4 | D03 |
| Admisión conjunta en pareja y familia | Recepción | UI-03 | B02 | `02` B02.2 | `03` §4 | D03 |

#### 3. Flujos de negocio, detallados y técnicos

B02, B02.1, B02.2 (`02`); B02 (`01` §4); `03` §4.

#### 4. Diccionario de datos aplicable

D03.

#### 5. Dependencias y pendientes bloqueantes

- Depende de: INC-02, INC-03.
- Bloqueante: #2 («tratamiento vigente»).
- Decisiones: DEC-09, 10, 23, 37.

#### 6. Capacidades existentes que se reutilizan

«Roles y permisos» (consumir), «Dependencias instaladas sin cablear», «Autenticación Clerk + Neon y protección de rutas», «Primitivas shadcn instaladas», «Endurecimiento de seguridad», «CI de PR», «Proceso UAT» (sección 6).

#### 7. Criterios de aceptación y UAT

- CA-03 a CA-07.
- Entregable de desarrollo dentro del flujo continuo de recepción (sección 2).
- La UAT sigue `docs/SETUP.md` «UAT y cambios solicitados» y `docs/forms/uat.md`, con datos de prueba.

#### 8. Estimación y estado

M (preliminar, sin compromiso de plazo) · no iniciado.

### INC-06 — Contratación, cronograma y condiciones de pago

#### 1. Objetivo y resultado funcional

Condiciones comerciales con importe correcto, cronograma completo con fecha límite y plan de cuotas configurado por el administrador y aplicado por recepción. Tercera y cuarta etapas del flujo continuo de recepción.

#### 2. Módulos, pantallas y funcionalidades

| Funcionalidad | Módulo (`05`) | Pantalla (`05`) | Flujo de negocio (`01`) | Flujo detallado (`02`) | Flujo técnico (`03`) | Datos (`04`) |
|---|---|---|---|---|---|---|
| Condiciones comerciales: oferta, importe, descuento y forma de pago | Recepción | UI-04 | B03 | `02` B03 | `03` §3 (B03), §5 | D05, D06 |
| Cronograma completo con fecha límite | Recepción / Agenda | UI-05 | B04 | `02` B04, B04.2 | `03` §5 | D08 |
| Confirmación de condiciones y programación | Recepción | UI-04, UI-05 | B04 | `02` B04.3 | `03` §5 | D06 |
| Configuración de planes de cuotas | Configuración | UI-18 | B03 | `02` B03 | `03` §3 (B03) | D05, D10 |
| Aplicación del plan de cuotas a la contratación | Recepción | UI-04 | B03 | `02` B03 | `03` §5 | D06, D10 |

#### 3. Flujos de negocio, detallados y técnicos

B03, B04, B04.3 (`02`); B03 y B04 (`01` §4); `03` §5.

#### 4. Diccionario de datos aplicable

D05, D06, D08, D10 (plan de cuotas).

#### 5. Dependencias y pendientes bloqueantes

- Depende de: INC-03, INC-04B, INC-05.
- Bloqueantes: #11, #15, #28.
- El #6 (modalidad grupal) y el #7 (duraciones) afectan a este incremento sin bloquear su spec, siempre que esta excluya `grupal`/`taller` y las duraciones no confirmadas.
- Afecta sin bloquear (`10` §10): #13. El #12 ya no bloquea: resuelto al aprobarse la spec docs-madre-roadmap.
- Decisiones: DEC-18, 21, 25, 26, 28, 32, 38, 39, 40, 43, 44.

#### 6. Capacidades existentes que se reutilizan

«Patrón de listado y detalle», «Roles y permisos» (consumir), «Dependencias instaladas sin cablear», «Autenticación Clerk + Neon y protección de rutas», «Primitivas shadcn instaladas», «Endurecimiento de seguridad», «CI de PR», «Proceso UAT» (sección 6).

#### 7. Criterios de aceptación y UAT

- CA-10; CA-COM-14 a 19, 24 a 28, 31 a 33, 36, 40.
- Entregable de desarrollo dentro del flujo continuo de recepción (sección 2).
- La UAT sigue `docs/SETUP.md` «UAT y cambios solicitados» y `docs/forms/uat.md`, con datos de prueba.

#### 8. Estimación y estado

L (preliminar, sin compromiso de plazo) · no iniciado.

### INC-07 — Cliente/Tutor, consentimiento, pago inicial y confirmación

#### 1. Objetivo y resultado funcional

Cierre de la contratación: Cliente/Tutor registrado al final, consentimiento aplicable, pago inicial verificado y confirmación de citas, cronograma o solicitud documentaria. Completa el flujo continuo de recepción de UI-02 a UI-08.

#### 2. Módulos, pantallas y funcionalidades

| Funcionalidad | Módulo (`05`) | Pantalla (`05`) | Flujo de negocio (`01`) | Flujo detallado (`02`) | Flujo técnico (`03`) | Datos (`04`) |
|---|---|---|---|---|---|---|
| Registro del Cliente/Tutor al final, con herencia de identidad | Recepción | UI-06 | B05 | `02` B05 | `03` §3 (B05) | D02 |
| Consentimiento aplicable y canales autorizados | Recepción | UI-06 | B06 | `02` B06 | `03` §3 (B06) | D09 |
| Pago inicial y confirmación | Recepción / Pagos | UI-07 | B07 | `02` B07 | `03` §3 (B07), §5 | D06, D10 |
| Resultado de la atención y comunicación | Recepción | UI-08 | B07 | `02` B07 | `03` §5 | D06, D08, D10, D15 |
| Solicitud documentaria al confirmar | Recepción | UI-08 | B07, B11 | `02` B07 | `03` §3 (B07) | D14 |

#### 3. Flujos de negocio, detallados y técnicos

B05, B06, B07 (`01` §4 y `02`); `03` §5.

#### 4. Diccionario de datos aplicable

D02, D06, D09, D10, D15.

#### 5. Dependencias y pendientes bloqueantes

- Depende de: INC-06.
- Bloqueantes: #3, #4, #5, #17; #8 para activar.
- Afecta sin bloquear (`10` §10): #7.
- Decisiones: DEC-04, 05, 06, 07, 08, 12, 13, 14, 15, 16, 21.
- La validación diferenciada por tipo de documento (DNI/CE) se define en la spec de este incremento.

#### 6. Capacidades existentes que se reutilizan

«Roles y permisos» (consumir), «Dependencias instaladas sin cablear», «Autenticación Clerk + Neon y protección de rutas», «Primitivas shadcn instaladas», «Endurecimiento de seguridad», «CI de PR», «Proceso UAT» (sección 6).

#### 7. Criterios de aceptación y UAT

- CA-12 (solicitud documentaria), CA-13 a CA-16; CA-COM-29.
- Al cerrarse este incremento, el flujo continuo de UI-02 a UI-08 queda completo; su habilitación a usuarios reales sigue el «Gate de liberación a DEV Beta» (sección 2).
- La UAT sigue `docs/SETUP.md` «UAT y cambios solicitados» y `docs/forms/uat.md`, con datos de prueba.

#### 8. Estimación y estado

L (preliminar, sin compromiso de plazo) · no iniciado.

### INC-08 — Operación de citas, recuperaciones, suspensiones y cuotas posteriores

#### 1. Objetivo y resultado funcional

Gestión de cada cita con asistencia por participante y consumo por cita, cobro de la cuota asociada antes de registrar «Asistió», cancelación y reprogramación, recuperaciones, suspensiones y reactivaciones, recordatorios y consulta de pagos.

#### 2. Módulos, pantallas y funcionalidades

| Funcionalidad | Módulo (`05`) | Pantalla (`05`) | Flujo de negocio (`01`) | Flujo detallado (`02`) | Flujo técnico (`03`) | Datos (`04`) |
|---|---|---|---|---|---|---|
| Detalle de cita: asistencia por participante y consumo por cita | Agenda | UI-12 | B08 | `02` B08 | `03` §6 | D08, D11 |
| Cobro de la cuota asociada antes de registrar «Asistió» | Agenda / Pagos | UI-12, UI-16 | B08 | `02` B08 | `03` §6 | D10 |
| Cancelación y reprogramación con 24 h | Agenda | UI-12 | B08 | `02` B08 | `03` §6 | D08, D11 |
| Recordatorios de cita y de pago | sin correspondencia | sin correspondencia | B08 | `02` B08 | `03` §7 | D15 |
| Listado y detalle de contrataciones | Contrataciones | UI-13 | B03, B07, B08, B09, B10 | `02` B08 | `03` §6 | D06 |
| Recuperación | Contrataciones | UI-14 | B09 | `02` B09 | `03` §6 | D12 |
| Suspensión y reactivación | Contrataciones | UI-15 | B10 | `02` B10 | `03` §6 | D13 |
| Pagos y cuotas: consulta y cobro | Pagos | UI-16 | B07, B08 | `02` B07, B08 | `03` §3 (B07) | D10 |

#### 3. Flujos de negocio, detallados y técnicos

B08, B09, B10 (`01` §4 y `02`); `03` §6–7.

#### 4. Diccionario de datos aplicable

D08, D10, D11, D12, D13, D15.

#### 5. Dependencias y pendientes bloqueantes

- Depende de: INC-07.
- Bloqueantes: #14, #16 (proveedor de correo; el plazo del recordatorio de pago quedó resuelto al aprobarse la spec docs-madre-roadmap), #26, #27.
- Afectan sin bloquear (`10` §10): #6, #11.
- Decisiones: DEC-22, 27, 28, 29, 31, 32, 33, 35, 41, 42.

#### 6. Capacidades existentes que se reutilizan

«Patrón de listado y detalle», «Roles y permisos» (consumir), «Dependencias instaladas sin cablear», «Autenticación Clerk + Neon y protección de rutas», «Primitivas shadcn instaladas», «Endurecimiento de seguridad», «CI de PR», «Proceso UAT» (sección 6).

#### 7. Criterios de aceptación y UAT

- CA-17 a CA-20; CA-COM-37, 38.
- La UAT sigue `docs/SETUP.md` «UAT y cambios solicitados» y `docs/forms/uat.md`, con datos de prueba.

#### 8. Estimación y estado

L (preliminar, sin compromiso de plazo) · no iniciado.

### INC-09 — Dashboard, historial y servicios documentarios

#### 1. Objetivo y resultado funcional

Recepción ve las citas de hoy, las cuotas a cobrar hoy y las entregas documentarias pendientes; la ficha del paciente muestra contrataciones, citas y saldos según permisos.

#### 2. Módulos, pantallas y funcionalidades

| Funcionalidad | Módulo (`05`) | Pantalla (`05`) | Flujo de negocio (`01`) | Flujo detallado (`02`) | Flujo técnico (`03`) | Datos (`04`) |
|---|---|---|---|---|---|---|
| Inicio operativo: citas de hoy y cuotas a cobrar hoy | Inicio | UI-01 | B01, B08 | `02` B08 | `03` §3 (B08) | D01, D08, D10 |
| Solicitudes y entregas documentarias | Servicios documentarios | UI-17 | B11 | `02` B11 | `03` §3 (B11) | D14 |
| Historial en la ficha del paciente | Pacientes | UI-10 | B01, B08, B09, B10 | `02` B01, B08 | `03` §6 | D01, D08 |

#### 3. Flujos de negocio, detallados y técnicos

B11 y consultas de B01/B08 (`01` §4 y `02`); `03` §8.

#### 4. Diccionario de datos aplicable

D01 (historial), D08, D10, D14.

#### 5. Dependencias y pendientes bloqueantes

- Depende de: INC-08.
- Bloqueantes: —.
- Decisiones: DEC-37.

#### 6. Capacidades existentes que se reutilizan

«Patrón de listado y detalle», «Roles y permisos» (consumir), «Dependencias instaladas sin cablear», «Autenticación Clerk + Neon y protección de rutas», «Primitivas shadcn instaladas», «Endurecimiento de seguridad», «CI de PR», «Proceso UAT» (sección 6).

#### 7. Criterios de aceptación y UAT

- UI-01 (citas de hoy, cuotas a cobrar hoy), UI-17 (entregas con plazo y sin cita), historial en UI-10; CA-12 (entrega).
- La UAT sigue `docs/SETUP.md` «UAT y cambios solicitados» y `docs/forms/uat.md`, con datos de prueba.

#### 8. Estimación y estado

M (preliminar, sin compromiso de plazo) · no iniciado.

## 6. Capacidades existentes del Template V2 PRO

Capacidades verificadas en el repositorio. La sección 6 de cada incremento cita sus filas.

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

- Las specs citadas están en `docs/specs/<nombre>.md`.
- **Componentes shadcn por instalar** (calendario, pestañas, etc.): cada spec de incremento los decide con `npx shadcn@latest search`.
- **Lab Lansier:** solo convenciones de estructura y componentes (`06` §3); nunca su identidad, colores ni datos.
- **`docs/handoff/codigo-inicial/`:** insumo pendiente de evaluar (#18); no es capacidad del template.

## 7. Orden y paralelismo

Según las dependencias de la sección 4:

- INC-00 en curso; no bloquea ni depende de los incrementos funcionales.
- INC-01 primero entre los funcionales, al resolver #25, #19 y #18.
- INC-02, INC-03 e INC-04A en paralelo tras INC-01, cada uno al resolver sus bloqueantes.
- INC-04B tras INC-04A.
- INC-05 tras INC-02 e INC-03.
- INC-06 tras INC-03, INC-04B e INC-05.
- INC-07 tras INC-06. INC-08 tras INC-07. INC-09 al final.
- Decisiones que más destraban, en orden (sugerencia del orquestador, no prioridad aprobada): #25, #11, #7, #2.

## 8. Fuera de alcance

- P02 (liquidación de honorarios, #10), hasta su definición.
- Historia clínica completa.
- Portal de autoservicio.
- Integración con Teams: Teams es solo referencia de experiencia de uso para la agenda (DEC-30 y 34); no se integra.
- Pasarela de pagos.

## 9. Observaciones del paquete de handoff

- El `07` (l.3) pide leer un README del paquete v0.2 que no existe en `docs/handoff/` (el `09` tiene su propio README).
- El Excel del catálogo está en `APP_MADRE_Handoff_Precios_v0.3/fuentes/`.
- El `06` cita el commit `a6b6df4` de `ronalehm/AppMADRE`; es el commit base de este repositorio.
- La migración `0010_madre_reception_catalog.sql` citada en el `06` no está en el código rastreado del repositorio; existe una copia sin commit en `docs/handoff/codigo-inicial/MADRE_CODIGOS COMPLETOS CLERK-NEON/MADRE/db/migrations/` (#18).
- Excel duplicado sin commit en `APP_MADRE_Handoff_Precios_v0.3/` (DEC-36).
- `flujos/` y `cronogramas ejemplo/` no son fuente vigente (`10` §9).
- Contradicciones de `01`, `02`, `03`, `04`, `05`, `07` y `09` con el `10`: alineadas por la spec docs-madre-roadmap.

### Hallazgos «sin correspondencia»

Funcionalidades de las tablas de trazabilidad (sección 5) sin referencia en alguno de los documentos de origen:

- **INC-00 — Paleta y tokens, shell y sidebar, pantalla de referencia:** el `05` las trata en §3, §5 y §7 como sistema visual y navegación, sin módulo ni pantalla UI-xx; el `04` no tiene entidad D-xx asociada.
- **INC-01 — Navegación filtrada por permisos:** el `05` §3 la describe de forma transversal, sin módulo ni pantalla UI-xx; el `04` no tiene entidad D-xx asociada.
- **INC-01 — Roles y gestión de usuarios:** el `04` no define una entidad D-xx para roles ni usuarios operadores; la base es `app_users` (`06` §2, `04` §1). Para los roles solo hay campos de autorización en D12 y D13.
- **INC-08 — Recordatorios de cita y de pago:** el `05` no asigna módulo ni pantalla UI-xx al envío de recordatorios; se describen en B08 (`02`), `03` §7 y D15.
