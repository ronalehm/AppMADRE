# APP MADRE | Nivel 2 — Flujos detallados

**Versión:** v0.2 · 13/12/2026  
**Estado:** reglas de negocio consolidadas para revisión de Product Roadmap.  
**Referencia:** `01_Flujo_de_negocio.md` y `APP_MADRE_Handoff_Discovery_v0.1.md` (incluye catálogo de 32 opciones y CA-01 a CA-21).  
**Alineación:** conforme a `10_Decisiones_13-12-2026.md` (DEC-01 a DEC-44); roadmap en `11_Roadmap_incrementos.md` v0.3.

Este nivel explica cómo se realiza cada proceso, quién interviene, qué datos se necesitan, qué decisiones se toman y qué resultado queda registrado. Los diagramas son Mermaid de lógica funcional, no XML BPMN 2.0 ejecutable. Se preservan los nombres históricos BPMN-01 (principal), BPMN-02/02.1 (admisión), BPMN-03/03.1 (contratación/programación) y BPMN-04 (Cliente/Tutor y pago). B01–B11 son identificadores transversales del nuevo paquete, no un cambio de numeración de los BPMN.

## B01 — Identificación del paciente (BPMN-01)

**Inicio:** cliente solicita atención. **Actor operativo:** recepcionista. **Salida:** paciente identificado y estado de registro previo conocido.

```mermaid
flowchart TD
    A((Solicitud de atención)) --> B[Buscar paciente por DNI o CE]
    B --> C{¿Existía antes de esta solicitud?}
    C -->|Sí| D[Recuperar datos del paciente]
    C -->|No| E[Registrar paciente]
    D --> F[Obtener clasificación por fecha de nacimiento]
    E --> F
    F --> G((B02 Selección del servicio))
```

| Paso | Actor | Acción y resultado |
|---|---|---|
| 1 | Cliente | Proporciona identificación de la persona que será atendida. |
| 2 | Recepción | Busca por DNI o CE (DEC-07); recupera si existe. |
| 3 | Recepción | Si no existe, registra los cuatro datos de identificación. |
| 4 | Sistema | Determina clasificación a partir de la fecha de nacimiento. |
| 5 | Recepción | Continúa a selección de servicio sin registrar Cliente/Tutor ni solicitar contacto. |

| Datos de paciente | Condición |
|---|---|
| Nombres | Obligatorio |
| Apellidos | Obligatorio |
| DNI o CE (DEC-07) | Obligatorio; identificar sin duplicar |
| Fecha de nacimiento | Obligatoria |
| Clasificación | Automática: niño o adolescente / adulto |

**Reglas:** la categoría pareja/familia corresponde a una opción comercial, no a la clasificación de la persona. El paciente no tiene campos propios de celular ni correo. Si una persona también es cliente, sus contactos corresponden al rol Cliente/Tutor. Conservar si el paciente existía antes de esta solicitud, aun cuando se cree su ficha en el paso 3. Edad adulta desde 18 años; la referencia infantil de mayor de 8 meses fue indicada anteriormente, sin una decisión adicional sobre el límite exacto: no inventar una nueva exclusión. Para menores, la autorización del representante se gestiona cuando corresponda en B06, sin confundirla con la identidad del pagador.

**Aceptación:** CA-01, CA-02.

## B02 — Selección y admisión del servicio (BPMN-02 y 02.1 integrados)

**Inicio:** paciente identificado. **Actor:** recepcionista. **Salida:** servicio elegido y habilitado, o consulta previa ofrecida. Se despliegan las categorías/opciones del catálogo confirmado; solo se solicita información correspondiente al servicio elegido.

```mermaid
flowchart TD
    A((Paciente identificado)) --> B{Seleccionar servicio}
    B --> C[Consulta psicológica]
    B --> D[Evaluación psicológica]
    B --> E[Orientación y consejería]
    B --> F[Estimulación]
    B --> G[Talleres]
    B --> H[Visita a colegio]
    B --> I[Informe evolutivo]
    B --> J[Constancia de asistencia]
    B --> K[Psicoterapia y terapias]
    B --> L[Atención online]
    C --> M[Registrar motivo]
    D --> M
    E --> M
    F --> M
    G --> M
    H --> M
    I --> M
    J --> M
    L -->|Si corresponde a terapia| N
    L -->|Si no corresponde a terapia| M
    K --> N
    subgraph SP[02.1 Validación terapéutica]
        N{¿Paciente registrado previamente?}
        N -->|Sí| O{¿Tiene tratamiento vigente?}
        O -->|Sí| P[Verificar terapia indicada]
        O -->|No| Q{¿Última atención dentro de 12 meses?}
        Q -->|Sí| R[Verificar antecedente pertinente]
        Q -->|No| S[Consulta psicológica previa]
        N -->|No| T{¿Cuenta con referencia documento informe o diagnóstico preliminar?}
        T -->|Sí| U[Verificar vigencia y pertinencia]
        T -->|No| S
        P --> V{¿Indicación clínica válida?}
        R --> V
        U --> V
        V -->|Sí| W[Terapia habilitada]
        V -->|No| S
    end
    S --> Y{¿Cliente acepta consulta previa?}
    Y -->|Sí| C
    Y -->|No| Z((Fin sin contratación))
    M --> X((B03 Contratación))
    W --> X
```

La agrupación visual anterior representa rutas operativas; las categorías y códigos exactos son los de la tabla de catálogo en el handoff base y el Excel. Orientación vocacional mencionada en Discovery no se da de alta con código o tarifa inventados. La rama de atención online identifica la naturaleza del servicio elegido, no exige una nueva pregunta genérica al cliente.

### B02.1 — Campos/decisiones según la opción

| Servicio elegido | Datos o comprobación | Siguiente acción |
|---|---|---|
| Consulta psicológica | Motivo | Contratación |
| Psicoterapia (todas sus variantes) | Flujo 02.1 | Terapia habilitada o consulta previa |
| Terapias especializadas / cognitivo conductual | Flujo 02.1 | Terapia habilitada o consulta previa |
| Evaluación integral | Motivo; seleccionar opción del catálogo | Contratación integral |
| Orientación para padres | Motivo | Contratación |
| Estimulación | Motivo | Contratación |
| Talleres | Motivo | Contratación |
| Visita a colegio | Motivo | Contratación y programación de visita |
| Informe evolutivo / constancia | Motivo | Contratación documentaria |
| Atención online | Motivo o flujo 02.1 según naturaleza de la atención | Ruta correspondiente; no asumir que toda atención online es terapia |

### B02.2 — Pasos de la validación terapéutica

| Paso | Condición | Acción |
|---|---|---|
| 1 | Paciente existente antes de la solicitud | Consultar si tiene tratamiento vigente. |
| 2a | Tratamiento vigente | Verificar terapia indicada. |
| 2b | No tiene tratamiento vigente | Consultar si la última atención clínica real está dentro de 12 meses. |
| 3a | Última atención dentro de 12 meses | Verificar antecedente pertinente. |
| 3b | Última atención fuera de 12 meses o inexistente | Ofrecer consulta psicológica previa. |
| 4 | Paciente nuevo | Consultar si cuenta con referencia, documento, informe o diagnóstico preliminar. |
| 5a | Cuenta con documentación | Verificar vigencia y pertinencia. |
| 5b | Sin documentación | Ofrecer consulta psicológica previa. |
| 6 | Verificación realizada | Si la indicación clínica es válida, habilitar terapia; si no, ofrecer consulta previa. |
| 7 | Terapia habilitada | Pasar directamente a B03. No volver a pedir motivo. |
| 8 | Consulta previa aceptada | Seleccionar consulta y registrar motivo; pasar a B03. Si no acepta, finalizar sin contratar. |

**Reglas:** recepción no diagnostica. Los antecedentes son información existente o aportada, verificable según indicación clínica. La inasistencia contabilizada administrativamente no actualiza la última atención clínica. No agregar preguntas «¿Cumple requisitos generales?» ni «¿Cumple condiciones específicas?», ni convertir el motivo en una evaluación clínica adicional. No registrar Cliente/Tutor ni solicitar pago aquí. No contratar una terapia no habilitada.

**Pareja y familia (decisión 13/12/2026):** en `psicopareja` y `psicofamilia` la validación terapéutica se realiza **una sola vez sobre la atención en conjunto** (tratamiento vigente, última atención o documentación de la atención de pareja o familia). No se exige validar por separado a cada miembro.

**Aceptación:** CA-03 a CA-07.

## B03 — Condiciones comerciales (BPMN-03)

**Inicio:** servicio habilitado. **Actor:** recepción con cliente. **Salida:** modalidad, alcance, precio y condiciones de pago para programar.

```mermaid
flowchart TD
    A((Servicio habilitado)) --> B[Consultar catálogo y ofertas aplicables]
    B --> C{Tipo de contratación}
    C -->|Consulta o sesión individual| D[Precio de una cita]
    C -->|Paquete| E[Seleccionar sesiones y terapias indicadas]
    E --> F[Aplicar condiciones del paquete elegido]
    C -->|Evaluación integral| G[Precio fijo y sesiones incluidas]
    C -->|Visita| H[Precio fijo y duración de visita]
    C -->|Documento| I[Precio fijo y plazo de entrega]
    D --> J[Determinar importe y condición de pago]
    F --> J
    G --> J
    H --> J
    I --> J
    J --> K((B04 Programación o plazo))
```

| Modalidad | Alcance | Precio y condiciones | Salida a B04 |
|---|---|---|---|
| Consulta/sesión individual | Una sesión | Tarifa de la opción seleccionada | Cita |
| Paquete | Cantidad y terapias según oferta | Precio/descuento y cuotas de esa oferta; no regla universal | Cronograma completo |
| Paquete mixto regular (RN-COM-15) | Varias terapias por sesión, total de 4, 8, 12 o 24 sesiones | Suma de sesiones × tarifa individual de cada servicio; descuento general según el total (5/10/15/18%). Si el total no es 4, 8, 12 o 24, tarifa individual sin descuento | Cronograma completo |
| Pareja o familia (RN-COM-17) | Varios pacientes en una misma cita compartida | Un único cobro por sesión del servicio, no por persona; un único Cliente/Tutor | Cita o cronograma compartido |
| Evaluación integral | Niños/adolescentes 6 sesiones; adultos 5; por un área 3 | S/500, S/500 y S/250 respectivamente; las dos primeras en 50% + 50% | Cronograma completo |
| Visita a colegio | Una visita, 60 min | S/70 | Fecha y hora |
| Informe evolutivo | Documento | S/350; 3 días hábiles después del pago | Plazo de entrega |
| Constancia | Documento | S/50; siguiente día útil | Plazo de entrega |

El catálogo y las condiciones comerciales enviados están definidos y confirmados. Usar los 32 servicios, sus códigos y las ofertas respectivas del Excel, cuadro y volantes ya consolidados en el handoff base. Se permite administrar parámetros comerciales sin cambiar contrataciones anteriores. No sumar descuentos, no convertir las evaluaciones integrales en paquetes, no crear tarifas/financiación faltantes y no deducir un precio mixto fuera de RN-COM-15. Cuando se contraten diferentes terapias, deben estar clínicamente indicadas y tener condiciones comerciales aplicables. No reabrir la conciliación aprobada.

**Reglas comerciales cerradas el 13/12/2026** (detalle en `APP_MADRE_Handoff_Precios_v0.3/09_…` §8 y `10_Decisiones_13-12-2026.md`):

- RN-COM-15: paquete mixto regular según la tabla anterior. Una oferta especial combina servicios solo si tiene «permite combinar servicios» activo.
- RN-COM-16: una oferta solo se ofrece para los servicios que el administrador le asignó; sin servicios asignados no está disponible.
- RN-COM-18: una oferta se ofrece solo si está activa y la fecha de contratación está dentro de su vigencia configurada.
- RN-COM-19: si hay varias condiciones aplicables, recepción selecciona una según lo acordado con el cliente; no se acumulan descuentos.

**Aceptación:** CA-08, CA-09, CA-10, CA-12, CA-COM-31 a CA-COM-40.

## B04 — Programación de citas y cronogramas (BPMN-03.1)

**Inicio:** modalidad y alcance determinados. **Actor:** recepción en coordinación con cliente. **Salida:** cita/cronograma completo acordado, o plazo de entrega conocido, antes de solicitar datos del Cliente/Tutor y cobrar.

```mermaid
flowchart TD
    A((Condiciones comerciales)) --> B{¿Requiere atención programada?}
    B -->|Una cita o visita| C[Seleccionar fecha hora y profesional]
    B -->|Múltiples sesiones| D[Definir cantidad de sesiones]
    B -->|Documento| E[Informar plazo de entrega]
    D --> F{Modalidad de programación}
    F -->|Recurrente| G[Configurar inicio frecuencia intervalo y días]
    F -->|Fechas específicas| H[Seleccionar fechas]
    G --> I[Definir horario duración terapia y profesional por día o sesión]
    H --> I
    I --> J[Generar cronograma completo]
    C --> K[Consultar disponibilidad de agenda]
    J --> K
    K --> L{¿Conflicto o cantidad incompleta?}
    L -->|Sí| M[Ajustar fecha serie o sesión específica]
    M --> K
    L -->|No| N[Presentar cita o cronograma y condiciones económicas]
    E --> N
    N --> O{¿Cliente acepta?}
    O -->|Solicita cambios de programación| B
    O -->|Solicita cambios comerciales| P((B03 Condiciones))
    O -->|No| Q((Fin sin contratación))
    O -->|Sí| R((B05 Registro Cliente/Tutor))
```

### B04.1 — Programar una consulta, sesión individual o visita

1. Seleccionar profesional que corresponda y fecha/hora disponibles.
2. Determinar duración según servicio (40/80 min en la operación referida; visita 60 min). No elegir arbitrariamente si la duración se encuentra configurada.
3. Verificar agenda del profesional y del paciente. Si hay conflicto, ajustar.
4. Presentar cita y condiciones comerciales. No generar cronograma de una sola sesión ni pedir recurrencia.

### B04.2 — Programar una serie como Teams

| Configuración | Comportamiento esperado |
|---|---|
| Cantidad de sesiones | Viene del paquete/integral; la serie termina cuando se alcanza esa cantidad. |
| Inicio | Fecha acordada con cliente. |
| Recurrencia | Diaria, semanal, quincenal o cada cierto número de semanas; o fechas específicas. |
| Días | Elegir uno o varios días de la semana. |
| Horario | General para la serie o distinto por día. |
| Duración | Según servicio de cada sesión. |
| Terapia | Una o varias terapias clínicamente autorizadas dentro de las condiciones contratadas. |
| Profesional | Uno o varios, según la sesión. |
| Ajuste individual | Cambiar fecha/hora/profesional correspondiente a una sesión sin alterar las restantes. |
| Ajuste de serie | Regenerar y revisar la serie durante la configuración, manteniendo cantidad y verificaciones. |
| Vista previa | Calendario y listado de fechas, horarios, duración, terapia y psicólogo; total de sesiones. |
| Verificación | Sin superposición de citas del paciente ni del profesional; exactamente la cantidad contratada. |

**Ejemplo ilustrativo:** paquete de acompañamiento de 12 sesiones; lunes, miércoles y viernes de cada semana. Distribución de ejemplo: lunes terapia emocional con profesional A, miércoles y viernes atención/concentración con profesional B (4 y 8 sesiones respectivamente, si están indicadas). Cuatro semanas si no hay cambios. Las fechas y profesionales son ficticios, no disponibilidad real. La tarifa y las cuotas se toman de la oferta aplicable; no se infieren a partir de la combinación. Si el cliente modifica una cita, la cantidad se conserva y se verifica el nuevo horario.

### B04.3 — Confirmación de condiciones

Antes de cobrar, el cliente conoce toda la programación y el importe/condiciones pactadas. Si solicita cambios se ajusta y vuelve a presentar; si desiste se termina sin confirmar contratación. No se crea reserva provisional, tiempo de espera, expiración o liberación automática por impago. La agenda se confirma al verificar el pago en B07, verificando que no existan conflictos.

**Aceptación:** CA-09 a CA-12, CA-14, CA-15.

## B05 — Registro del Cliente/Tutor (inicio de BPMN-04)

**Inicio:** aceptación de condiciones y programación. **Actor:** recepción. **Salida:** Cliente/Tutor identificado y vinculado a la contratación.

```mermaid
flowchart TD
    A((Cliente acepta programación y condiciones)) --> B{¿Cliente es el paciente?}
    B -->|Sí| C[Reutilizar nombres apellidos y DNI o CE del paciente]
    C --> D[Recuperar o completar celular y correo del rol Cliente]
    B -->|No| E[Buscar Cliente/Tutor por DNI o CE]
    E --> F{¿Cliente existente?}
    F -->|Sí| G[Recuperar ficha y completar datos faltantes]
    F -->|No| H[Registrar Cliente/Tutor]
    D --> I[Vincular Cliente con paciente y contratación]
    G --> I
    H --> I
    I --> J((B06 Consentimiento aplicable))
```

| Datos del Cliente/Tutor | Condición |
|---|---|
| Nombres | Obligatorio |
| Apellidos | Obligatorio |
| DNI o CE (DEC-07) | Obligatorio |
| Celular | Obligatorio |
| Correo electrónico | Obligatorio |

Los datos de contacto pertenecen al rol comercial y no se replican en la ficha clínica del menor. No duplicar persona por rol. El registro comercial se realiza solo al final del proceso, para el pago; no incorporar una etapa comercial previa al registro del paciente. No presumir que pagador distinto es representante legal. No agregar campos obligatorios no acordados.

**Aceptación:** CA-13, CA-16.

## B06 — Consentimiento informado y comunicaciones (parte de BPMN-04)

**Inicio:** Cliente/Tutor registrado; consentimiento aplicable al servicio. **Actores:** recepción y firmante autorizado. **Salida:** evidencia de consentimiento válido cuando corresponde, y preferencias de comunicación.

```mermaid
flowchart TD
    A((Cliente/Tutor identificado)) --> B{¿Aplica consentimiento?}
    B -->|No| H((B07 Pago inicial))
    B -->|Sí| C[Verificar consentimiento y firmante correspondiente]
    C --> D{¿Consentimiento aplicable vigente?}
    D -->|Sí| G[Conservar evidencia y canales autorizados]
    D -->|No| E[Gestionar consentimiento de adulto o menor]
    E --> F[Obtener autorización del firmante correspondiente]
    F --> G
    G --> H
```

- Adulto: consentimiento de la persona autorizada. Menor: verificar representación y firma correspondiente; el pago por un tercero no basta.
- Vigencia anual o durante el paquete/terapia contratado, según documento aplicable. No iniciar atención clínica sin consentimiento válido cuando corresponde.
- Correo electrónico es el canal formal. Llamadas telefónicas y WhatsApp son complementarios de autorización opcional, sin impedir contratación si no se autorizan.
- Recordatorios 24 horas antes por correo y por WhatsApp cuando esté autorizado. Datos de contacto obligatorios no equivalen a autorización de todos los canales.
- Usar documentos de consentimiento existentes, preservar sus condiciones y añadir la cláusula de comunicaciones acordada en el handoff base. No se modificaron los formularios originales ni se completó una revisión jurídica.

**Aceptación:** CA-16; consentimiento válido antes de atención según corresponda.

## B07 — Pago inicial, confirmación y entrega de programación (BPMN-04)

**Inicio:** programación aceptada, Cliente/Tutor identificado y consentimiento gestionado cuando corresponde. **Actores:** cliente y recepción. **Salida:** contratación confirmada y pago/saldo registrados, o fin sin confirmar.

```mermaid
flowchart TD
    A((Condiciones aceptadas)) --> B[Recuperar importe pactado y forma de pago]
    B --> C{Modalidad pactada}
    C -->|Pago único| D[Importe total]
    C -->|Cuotas| E[Importe de primera cuota]
    D --> F[Seleccionar medio de pago autorizado]
    E --> F
    F --> G[Cliente realiza pago]
    G --> H{¿Pago verificado?}
    H -->|No| I{¿Se concreta otro intento en la misma atención?}
    I -->|Sí| F
    I -->|No| J((Fin sin contratación confirmada))
    H -->|Sí| K[Registrar pago y saldo]
    K --> L[Confirmar contratación y verificar agenda sin conflictos]
    L --> M[Confirmar cita cronograma o solicitud documentaria]
    M --> N[Enviar confirmación por canales autorizados]
    N --> O((Fin del proceso de contratación))
```

| Dato de pago | Contenido |
|---|---|
| Identificador | Referencia única del registro |
| Contratación y Cliente/Tutor | Vínculos con el servicio y pagador |
| Fecha y hora | Momento de pago |
| Importe recibido | Total o primera cuota pactada |
| Medio | Medio autorizado usado |
| Referencia | Número de operación cuando corresponde |
| Saldo económico | Importe pactado menos pagos reconocidos |
| Registro | Usuario que verifica/registra |

**Reglas:** utilizar precio pactado, sin recalcular descuentos. Primer pago y agenda confirmada forman parte de la misma atención. No dejar reservas pendientes ni programar temporizadores. La confirmación notifica cita/cronograma o solicitud y plazo; no enviar datos clínicos confidenciales. Si se detecta un conflicto antes de confirmar, recepción debe resolver la inconsistencia; no duplicar el cobro ni confirmar horarios en conflicto. No imponer nuevas pasarelas, medios de pago, abonos o políticas de mora. Las cuotas posteriores se rigen por DEC-28, 29, 35 y 38 a 44 (`10` §8; véase B08); la mora sigue pendiente (#27).

**Ejemplo de referencia:** paquete de acompañamiento de S/1,020, 24 sesiones, según oferta aportada: S/340 al inicio y saldo S/680; las cuotas previstas en 7.ª y 14.ª sesión son condiciones de la oferta, no un nuevo proceso de cobro ya definido. No aplicar este ejemplo a todos los servicios.

**Aceptación:** CA-13 a CA-16, CA-21.

## B08 — Recordatorio, atención, cancelación y reprogramación

**Inicio:** cita confirmada. **Actores:** recepción, paciente/Cliente/Tutor y psicólogo según intervención. **Salida:** estado de cita, historial y saldo coherentes.

```mermaid
flowchart TD
    A((Cita confirmada)) --> B[Enviar recordatorio 24 h antes por canales autorizados, incluido el de pago si hay cuota asociada]
    B --> C{Resultado de cita o solicitud de cambio}
    C -->|Atendida| P{¿Cuota de esa sesión exigible y pendiente?}
    P -->|No| D[Registrar atención y consumir sesión]
    P -->|Sí| Q[Cobrar en recepción la cuota de esa sesión]
    Q --> R{¿Pago verificado?}
    R -->|Sí| D
    R -->|No| S((No registrar la atención))
    C -->|Reprogramación o cancelación| E{¿Aviso mínimo de 24 h?}
    C -->|No asistió| F[Consumir sesión administrativamente]
    E -->|No| F
    E -->|Sí| G{Tipo de cambio}
    G -->|Reprogramar| H[Verificar nueva disponibilidad y conservar sesión]
    G -->|Cancelar| I[Liberar horario sin consumo]
    H --> J[Actualizar agenda e historial]
    I --> J
    D --> K[Actualizar última atención clínica]
    K --> J
    F --> L[No actualizar última atención clínica]
    L --> J
    J --> M[Actualizar saldo de sesiones]
    M --> N((Fin del evento))
```

El recordatorio se programa para citas vigentes; una solicitud puede producirse antes de dicho recordatorio. El diagrama resume rutas de operación, no impide procesar una cancelación anticipada. Cuando cambie el horario, las comunicaciones futuras corresponden a la cita actualizada.

**Cobro de la cuota asociada a la sesión (DEC-28, 29, 35):** si la sesión tiene una cuota pactada asociada y esa cuota es exigible, se paga antes de la sesión; si no se pagó antes, recepción la cobra en ese momento, antes de registrar «Atendida/Asistió». Solo se exige la cuota asociada a esa sesión, no el saldo total de la contratación. Si la cuota sigue impaga, no se registra la atención; qué ocurre después con esa sesión y con las siguientes es el pendiente #27 y no se infiere aquí.

**Estado de pago y asistencia (DEC-22, DEC-35):** son datos distintos. El bloqueo solo impide registrar la atención: no altera el historial clínico ni los resultados ya registrados, y no se confunde el saldo económico (importe pactado menos pagos reconocidos, B07) con el saldo de sesiones (sesiones contratadas pendientes de consumo).

**Recordatorio de pago (DEC-41, 42):** cuando la cita tiene una cuota asociada, el recordatorio de pago se envía 24 horas antes de esa cita, por los canales de DEC-42. El proveedor y el envío técnico remiten al #16 y a la spec de INC-08.

| Resultado | Consume | Agenda | Última atención clínica |
|---|---|---|---|
| Atendida | 1 sesión | Cita concluida | Actualizar |
| Reprogramación con aviso de al menos 24 h | No | Cambiar fecha conservando sesión/identidad; verificar disponibilidad | No actualizar |
| Cancelación con aviso de al menos 24 h | No | Liberar horario | No actualizar |
| No asistió / aviso tardío | 1 sesión administrativa | Registrar resultado | No actualizar |

El saldo no se descuenta dos veces por una misma sesión. Una cita de visita u otro servicio de una sola atención mantiene su propio alcance. La regla de consumo no define remuneración del psicólogo, ni una devolución automática. No se añaden sanciones, ni reglas específicas de cancelación por el centro no acordadas; los casos que no encajen se gestionan según autorización del centro sin inferir cargo al paciente.

**Citas compartidas de pareja o familia (decisión 13/12/2026):** el consumo se registra **por cita** (una sola sesión de la contratación, aunque haya varios participantes) y la asistencia **por participante**. Solo el participante que asistió actualiza su última atención clínica. Si nadie asiste, aplica la regla de inasistencia de la tabla anterior. La verificación de superposición se aplica a cada participante y al profesional.

**Aceptación:** CA-17, CA-18, CA-COM-37 y CA-COM-38.

## B09 — Recuperación excepcional

**Inicio:** solicitud de recuperación de una sesión según política de excepción. **Salida:** recuperación autorizada y nueva fecha, o situación original conservada.

```mermaid
flowchart TD
    A((Solicitud de recuperación)) --> B[Identificar sesión original]
    B --> C[Registrar motivo y sustento]
    C --> D{¿Recuperación excepcional autorizada?}
    D -->|No| E((Conservar situación original))
    D -->|Sí| F[Consultar disponibilidad de nueva fecha]
    F --> G[Programar recuperación vinculada a sesión original]
    G --> H[Conservar historial y controlar consumo único]
    H --> I((Recuperación programada))
```

Motivos referidos: enfermedad, viaje programado u otra fuerza mayor justificada. No es una reprogramación ordinaria ni una sesión adicional vendida. Mantener trazabilidad del resultado original, motivo, sustento y autorización. La fecha recuperada no aumenta por sí sola el total contratado. La autorización de la recuperación sigue pendiente (#26): no inventar un aprobador específico. La fecha límite y la forma de recuperar se rigen por DEC-32 y DEC-33; no inventar otros plazos ni límites. Si se autoriza, ajustar el control de saldo sin borrar la incidencia histórica ni consumir dos veces la misma sesión.

**Aceptación:** CA-19.

## B10 — Suspensión y reactivación

**Inicio:** solicitud de suspensión por motivo justificado. **Salida:** contratación suspendida con saldo conservado o reactivada con sesiones pendientes reprogramadas.

```mermaid
flowchart TD
    A((Solicitud de suspensión)) --> B[Registrar motivo y situación actual]
    B --> C{¿Suspensión excepcional autorizada?}
    C -->|No| D((Conservar situación anterior))
    C -->|Sí| E[Registrar suspensión]
    E --> F[Conservar sesiones pendientes pagos e historial]
    F --> G((Servicio suspendido))
    G --> H[Solicitud de reactivación]
    H --> I[Revisar saldo de sesiones y disponibilidad]
    I --> J[Reprogramar sesiones pendientes acordadas]
    J --> K[Registrar reactivación]
    K --> L((Continuar atención))
```

No confundir suspensión con finalización clínica o devolución. No duplicar contrataciones, cobros ni consumos. Gestionar las citas pendientes de manera coherente con la suspensión; no mantener atención activa mientras está suspendida. No emitir una devolución ordinaria automática; conservar la política indicada, respetando derechos aplicables. No inventar plazos de suspensión, penalidades ni obligación de continuar tratamiento.

**Aceptación:** CA-20.

## B11 — Solicitud documentaria (ruta sin cita)

**Inicio:** informe evolutivo o constancia seleccionados y pagados. **Salida:** solicitud con plazo informado y entrega del documento. **Alcance mínimo derivado del catálogo:** no añade un flujo de aprobación clínica ni automatiza generación de documentos.

```mermaid
flowchart TD
    A((Solicitud pagada)) --> B{Servicio documentario}
    B -->|Informe evolutivo| C[Plazo de 3 días hábiles posteriores al pago]
    B -->|Constancia de asistencia| D[Plazo al siguiente día útil]
    C --> E[Gestionar solicitud según documento]
    D --> E
    E --> F[Registrar entrega]
    F --> G((Solicitud concluida))
```

Seleccionar servicio y motivo en B02; precio/plazo en B03/B04; Cliente/Tutor y pago en B05/B07. No crear cita, consumir sesión o exigir consulta psicológica para estas solicitudes. La emisión y entrega corresponden al personal autorizado; no introducir requisitos de admisión genéricos. El plazo se informa conforme a las condiciones del catálogo; el calendario de días útiles se debe usar según las prácticas del centro, no inventar feriados o reglas de cómputo nuevas.

**Aceptación:** CA-12; la trazabilidad mínima de entrega se propone para revisión, no una nueva fase de elaboración documentaria.

## P01 definido y P02 pendiente

| Proceso | Estado y referencia | No inferir |
|---|---|---|
| P01 Pago de cuotas por sesión | Definido para el proceso ordinario de pago de cuotas por DEC-28, 29, 35 y 38 a 44 (`10` §8); se aplica en B07 (primera cuota) y B08 (cuota asociada a la sesión). Siguen pendientes la mora (#27) y el momento de la segunda cuota de los integrales (#28) | Reglas de mora, vencimientos o recargos (#27); abonos/anticipos no pactados; sesión o fecha de la segunda cuota de los integrales (#28) |
| P02 Liquidación de honorarios | Profesional asignado, resultado administrativo/clínico de cita e historial | Tarifa del psicólogo, sesiones remunerables, cálculo, periodo, forma de liquidación |

Se conserva el pendiente expreso P02 del responsable: no producir flujos ejecutables hasta que se defina. Tampoco se completan por analogía la mora (#27) ni la segunda cuota de los integrales (#28). El seguimiento de saldo económico y de sesiones pertenece al alcance confirmado y no equivale a implementar P02.

## Matriz de trazabilidad con el handoff anterior

| Proceso | BPMN / sección de referencia | CA del handoff base |
|---|---|---|
| B01 | 01 / datos de paciente | CA-01–02 |
| B02 | 02 + 02.1 | CA-03–07 |
| B03 | 03 / catálogo | CA-08–10, 12 |
| B04 | 03.1 | CA-09–12, 14–15 |
| B05 | 04 / Cliente/Tutor | CA-13, 16 |
| B06 | 04 / consentimiento | CA-16 |
| B07 | 04 / pago inicial | CA-13–16, 21 |
| B08 | Operación de citas | CA-17–18 |
| B09 | Excepciones | CA-19 |
| B10 | Suspensión y reactivación | CA-20 |
| B11 | Servicios documentarios | CA-12 |
| P01 | Definido: DEC-28, 29, 35 y 38 a 44 (`10` §8); mora pendiente (#27) | CA-21 solo para la mora (#27) |
| P02 | Pendiente | CA-21 |

Los casos de aceptación se mantienen sujetos a revisión de la versión exacta del alcance en Product Roadmap. No se han ejecutado pruebas ni auditado el repositorio.
