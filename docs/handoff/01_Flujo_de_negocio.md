# APP MADRE | Nivel 1 — Flujo de negocio

**Versión:** v0.2 · 13/12/2026  
**Base:** Handoff Discovery v0.1 y decisiones expresas del responsable.  
**Estado:** alcance operativo mínimo definido; P01 definido para el proceso ordinario de pago de cuotas por DEC-28, 29, 35 y 38 a 44 (`10` §8); siguen pendientes la mora (#27) y el momento de la segunda cuota de los integrales (#28); P02 (liquidación de honorarios) pendiente. Documento para revisión de Product Roadmap, no aprobación de ejecución.  
**Alineación:** conforme a `10_Decisiones_13-12-2026.md` (DEC-01 a DEC-44); roadmap en `11_Roadmap_incrementos.md` v0.3.

## 1. Propósito y límites

El Centro Psicológico MADRE necesita gestionar en un proceso continuo la solicitud, admisión, contratación, programación y cobro inicial, y posteriormente la operación de citas. El objetivo es que recepción pueda atender sin duplicar datos, sin superponer horarios y sin perder el control de sesiones o pagos. El catálogo comercial aportado está confirmado; no se reabre su conciliación.

El proceso comienza con una solicitud y la identificación del paciente. Termina inicialmente con una contratación confirmada, o sin contratación si no se concreta. En la operación posterior, las citas se atienden, reprograman, cancelan o registran como inasistencia; se permiten recuperación excepcional y suspensión/reactivación conforme a las reglas mínimas. Los servicios documentarios tienen un plazo de entrega, no una cita.

## 2. Mapa de negocio

```mermaid
flowchart TD
    A((Solicitud de atención)) --> B[B01 Identificar paciente]
    B --> C[B02 Seleccionar servicio y validar admisión]
    C --> D{Resultado de admisión}
    D -->|Servicio habilitado| E[B03 Definir contratación y condiciones]
    D -->|Terapia no habilitada| F[Ofrecer consulta psicológica]
    F -->|Acepta consulta y registra motivo| E
    F -->|No acepta| Z((Sin contratación))
    E --> G[B04 Programar cita o cronograma o definir plazo]
    G --> H{¿Acepta condiciones y programación?}
    H -->|Solicita cambios| E
    H -->|No| Z
    H -->|Sí| I[B05 Registrar Cliente o Tutor]
    I --> J[B06 Gestionar consentimiento aplicable]
    J --> K[B07 Pago inicial y confirmación]
    K --> L{¿Pago confirmado?}
    L -->|No se concreta| Z
    L -->|Sí| M{Tipo de servicio}
    M -->|Cita o visita| N[B08 Recordatorio y gestión de cita]
    M -->|Paquete o integral con sesiones| N
    M -->|Documento| O[B11 Solicitud y entrega documentaria]
    N --> P{¿Situación excepcional?}
    P -->|Recuperación| Q[B09 Recuperación excepcional]
    P -->|Suspensión o reactivación| R[B10 Suspensión y reactivación]
    P -->|No| S[Consultar saldo de sesiones]
    Q --> S
    R --> S
    S --> T{¿Quedan sesiones activas?}
    T -->|Sí| N
    T -->|No| U((Fin de las sesiones))
    O --> V((Entrega del documento))
    K -.-> W["P01 Cuotas por sesión (DEC-28, 29, 35, 38–44)"]
    N -.-> X[P02 Honorarios: pendiente]
```

Las flechas discontinuas representan dependencias futuras, no pasos habilitados para ejecutar. Una contratación suspendida no avanza a la siguiente cita hasta reactivarse. El fin de sesiones no equivale por sí solo a un cierre financiero o clínico.

## 3. Actores

| Actor | Participación |
|---|---|
| Cliente | Solicita el servicio, acepta precio y programación, aporta sus datos al pagar y realiza el pago. Puede ser el paciente. |
| Paciente | Persona que recibe la atención; se identifica al inicio. Puede ser menor de edad. |
| Cliente/Tutor | Responsable comercial registrado al final; aporta los cinco campos obligatorios y recibe comunicaciones administrativas autorizadas. |
| Representante legal o firmante autorizado | Autoriza el consentimiento cuando corresponde; no se presume que cualquier pagador puede consentir por el menor. |
| Recepcionista | Conduce el flujo administrativo, consulta antecedentes existentes, programa, verifica y registra pagos y resultados administrativos. No diagnostica ni prescribe. |
| Psicólogo | Profesional que brinda la atención y aporta la indicación/resultado clínico pertinente. |
| Administración | Consulta contratación, pagos y saldos; gestiona excepciones según autorización del centro. La responsabilidad específica de excepciones no se ha asignado en este documento. |

## 4. Procesos y resultado esperado

| ID | Proceso de negocio | Resultado | Estado |
|---|---|---|---|
| B01 | Identificar paciente | Paciente único identificado y clasificación automática | Definido |
| B02 | Seleccionar servicio y validar admisión | Servicio habilitado o consulta previa ofrecida | Definido |
| B03 | Contratar servicio | Precio, oferta y condiciones de pago acordables | Definido |
| B04 | Programar atención | Cita, cronograma completo o plazo acordado | Definido |
| B05 | Registrar Cliente/Tutor | Responsable comercial vinculado, contacto completo | Definido |
| B06 | Consentimiento | Consentimiento aplicable y canales autorizados | Definido mínimo |
| B07 | Cobrar y confirmar | Pago inicial verificado; contratación y reservas confirmadas | Definido |
| B08 | Gestionar citas | Recordatorio, resultado y saldo coherente | Definido mínimo |
| B09 | Recuperar excepcionalmente | Recuperación autorizada sin doble consumo | Definido mínimo |
| B10 | Suspender/reactivar | Continuidad preservando saldo e historial | Definido mínimo |
| B11 | Servicios documentarios | Solicitud pagada, plazo conocido y documento entregado | Definido mínimo; no nuevo circuito clínico |
| P01 | Cuotas posteriores | Seguimiento y registro de cobros posteriores | Definido (`10` §8); mora pendiente #27 |
| P02 | Liquidación de honorarios | Cálculo y liquidación de remuneración | Pendiente de definición |

## 5. Secuencia entre actores (vista transversal)

```mermaid
sequenceDiagram
    participant C as Cliente
    participant R as Recepción
    participant S as APP MADRE
    participant F as Firmante autorizado
    C->>R: Solicita atención y datos del paciente
    R->>S: Buscar o registrar paciente
    S-->>R: Paciente y clasificación
    R->>S: Seleccionar servicio y validar admisión
    S-->>R: Servicio habilitado o consulta previa
    R->>C: Presentar condiciones y programación
    C-->>R: Acepta
    R->>S: Registrar Cliente/Tutor al pagar
    R->>F: Gestionar consentimiento cuando corresponde
    F-->>R: Consentimiento aplicable
    C->>R: Pago total o primera cuota
    R->>S: Registrar pago verificado y confirmar
    S-->>C: Confirmación por canal autorizado
```

El consentimiento se obtiene del firmante correspondiente, aunque pueda ser la misma persona que el cliente. Si el servicio no requiere cita, se informa el plazo del documento; no se generan sesiones.

## 6. Reglas transversales y exclusiones

- Paciente primero; cliente únicamente en el paso comercial final. No pedir celular/correo al paciente. No crear otra persona cuando coinciden.
- Admisión simple: selección y motivo, excepto psicoterapia/terapias, que siguen su lógica propia sin motivo adicional. Sin compuertas de requisitos generales.
- Precio y descuento según oferta y catálogo aprobados, no descuento universal ni descuento adicional para servicios integrales.
- Una cita para consulta o sesión individual; cronograma completo para paquetes e integrales de varias sesiones; visita de una hora; sin citas para documentos. Programar antes de cobrar. Confirmación con pago verificado en el mismo proceso, sin reservas provisionales ni temporizadores.
- Correo formal, WhatsApp y llamadas opcionales; recordatorio 24 h. Respetar confidencialidad y firma autorizada.
- Controlar saldo de sesiones aparte del saldo de dinero. Una inasistencia puede consumir sesión administrativamente sin convertirse en atención clínica.
- Se conservan las reglas mínimas de excepciones acordadas, sin crear políticas nuevas. P02 no se implementa sin definición.

No se incluye historia clínica completa, integración con Teams, diagnóstico automático, portal de autoservicio ni una nueva pasarela de cobros. El uso de Teams es referencia de comportamiento de agenda. No se imponen nuevos roles ni responsabilidades no acordadas.

## 7. Trazabilidad y valor esperado

Los identificadores B01–B11 son referencias de este paquete, no sustituyen los BPMN históricos. Su desarrollo detallado está en `02_Flujos_detallados.md`; la correspondencia de comportamiento de sistema está en `03_Flujos_tecnicos_referencia.md`.

Indicadores propuestos (sin línea base ni metas aprobadas): cero superposiciones confirmadas, cero diferencias de saldo, porcentaje de consentimientos aplicables vigentes, recordatorios elegibles a tiempo y tiempo de admisión/contratación. Medición, fases, esfuerzo y costo se acuerdan en Roadmap/PMO. Dictamen global: REQUIERE INVESTIGACIÓN para cierre completo, sin reabrir los procesos mínimos definidos.
