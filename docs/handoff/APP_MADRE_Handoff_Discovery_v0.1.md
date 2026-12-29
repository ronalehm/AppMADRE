# APP MADRE — Handoff de negocio para Claude / Product Roadmap

**Versión:** v0.1 — consolidación de Discovery (11/12/2026)  
**Proyecto:** Centro Psicológico MADRE  
**Estado:** procesos de admisión y operación mínima definidos; dos procesos operativos pendientes.  
**Dictamen global de Discovery:** REQUIERE INVESTIGACIÓN para el cierre completo. Este handoff permite revisar y planificar el alcance definido, no acredita aprobación de una especificación técnica ni autoriza una implementación integral.  
**Destinatario:** Claude / Product Roadmap, para continuar hacia Orchestrator con revisión humana.

## 0. Instrucciones de uso para Claude

> Usa este handoff y el catálogo Excel adjunto como referencia funcional. Revisa primero el aplicativo y sus documentos vigentes, identifica qué existe, qué debe corregirse y qué falta. Conserva los códigos del catálogo, las convenciones y los componentes existentes que sean compatibles. Las decisiones expresas de este documento prevalecen sobre la guía de registro del Excel y los diagramas históricos cuando contradigan el flujo acordado. No conviertas los dos procesos pendientes en reglas inventadas. Presenta el alcance y los criterios de aceptación de cada incremento para aprobación humana antes de pasar a ejecución. No declares aprobaciones, pruebas realizadas ni migraciones sin evidencia. No introduzcas complejidad ni nuevas funcionalidades que no aporten al flujo mínimo.

### Fuentes y autoridad

1. Decisiones confirmadas por el usuario en Discovery de APP MADRE: fuente principal de reglas operativas.
2. `MADRE - ORDEN DE LAS CATEGORIAS Y PRECIOSs.xlsx`: catálogo de 32 opciones, 8 categorías, códigos, tarifas y alcance. El usuario confirmó la información comercial aportada; no se reabre la conciliación. Se revisaron las hojas `Servicios`, `Guia de registro` y `Consulta`. El Excel describe archivos locales al 10/12/2026, no acredita el estado de Neon ni de producción.
3. `Cuadro_Servicios_Centro_Psicologico_MADRE (1).docx`: referencia de tarifas, descuentos y servicios integrales.
4. Volantes comerciales, consentimientos y diagramas aportados durante Discovery: referencia de las condiciones ya discutidas. No se adjuntan registros de pacientes, documentos con datos personales ni imágenes clínicas al paquete.

Las versiones anteriores de BPMN son históricas. Los diagramas Mermaid de este handoff son la representación funcional actual; no son archivos BPMN 2.0 ejecutables. No se presume que los XML históricos estén actualizados.

## 1. Caso de negocio

### Problema

El proceso de atención requiere integrar la identificación del paciente, admisión por servicio, contratación, programación de citas, consentimiento, pago y control de sesiones. La dispersión de registros y la gestión manual de condiciones comerciales, agenda y asistencias pueden producir duplicidades, conflictos de horarios y diferencias entre sesiones contratadas y consumidas. La magnitud y frecuencia de estas incidencias no se han medido.

### Objetivo

Centralizar el proceso administrativo de atención con un flujo sencillo para recepción, manteniendo trazabilidad de servicios, pagos, consentimientos y agenda. La programación se acuerda antes del pago y se confirma en el mismo proceso continuo.

### Solución y alternativas

- Mantener el proceso actual: evita cambios inmediatos, pero no resuelve la dispersión ni los controles de agenda y saldo.
- Mejorar únicamente procedimientos manuales: puede normalizar criterios, pero no integra automáticamente la agenda, el catálogo y los registros.
- Adaptar APP MADRE a las decisiones acordadas: alternativa de trabajo seleccionada; aprovechar el aplicativo existente y evitar reconstrucciones innecesarias. La factibilidad técnica queda sujeta a revisión del repositorio.

### Beneficiarios

| Actor | Necesidad / beneficio |
|---|---|
| Recepcionista | Registrar y contratar sin duplicar datos ni aplicar validaciones innecesarias; programar series y verificar pagos. |
| Paciente | Atención correctamente identificada y programada; continuidad del servicio. |
| Cliente/Tutor | Conocer condiciones, fechas y pagos; recibir comunicaciones formales. |
| Psicólogo | Agenda consistente y trazabilidad de citas atendidas, canceladas y recuperadas. |
| Administración | Visibilidad de contratación, saldos, cambios y pagos; honorarios cuando se defina su liquidación. |

### Fases / incrementos propuestos para validación en Roadmap

| Incremento | Alcance general | Valor esperado |
|---|---|---|
| A — Admisión y contratación | Paciente, catálogo, validación terapéutica, modalidad, agenda, cliente, consentimiento aplicable, pago inicial y confirmación. | Reserva formalizada con información consistente. |
| B — Operación de citas | Recordatorio, asistencia, cancelación, reprogramación, recuperación y suspensión/reactivación según reglas mínimas. | Control de agenda y saldo de sesiones. |
| C — Pendiente de definición | Pago de cuotas posteriores y liquidación de honorarios. | Completar seguimiento financiero y remuneración. |

A y B representan agrupaciones sugeridas, no fases de proyecto aprobadas ni cronogramas comprometidos. C no está autorizado para implementación funcional hasta definir sus reglas. Historia clínica completa, diagnóstico automatizado, portal de autoservicio, integración real con Teams y otras ampliaciones no forman parte del alcance mínimo definido aquí.

## 2. Actores y datos

### 2.1 Paciente — se registra primero

| Campo | Regla |
|---|---|
| Nombres | Obligatorio |
| Apellidos | Obligatorio |
| DNI | Obligatorio; buscar antes de crear |
| Fecha de nacimiento | Obligatoria |
| Clasificación | Automática: Niño o adolescente / Adulto |

No existen campos de celular ni correo electrónico en la ficha propia del paciente. No tratarlos como opcionales. La clasificación se calcula a partir de la fecha de nacimiento, no se vuelve a seleccionar. Pareja/familia son opciones de atención, no clasificaciones de persona. La edad mínima referida en Discovery para atención infantil es mayor de 8 meses; no añadir una política distinta o una restricción adicional sin sustento.

### 2.2 Cliente/Tutor — se registra al final, para el pago

Nombres, apellidos, DNI, celular y correo electrónico: **los cinco son obligatorios**. Si es el mismo paciente, reutilizar su identificación y completar únicamente los datos que falten del rol Cliente/Tutor. Si es otra persona, buscar/registrar su ficha y asociarla con la contratación y paciente correspondiente. No duplicar personas por rol. Para consentimiento de menores, distinguir a quien contrata/paga de quien está legalmente autorizado a consentir; no atribuir automáticamente representación legal por el pago.

No pedir los datos del Cliente/Tutor al inicio. No agregar campos obligatorios ni pasos de clasificación adicionales. Las comunicaciones administrativas utilizan los datos de contacto del Cliente/Tutor autorizado.

## 3. BPMN-01 — Flujo principal

```mermaid
flowchart TD
    A((Solicitud de atención)) --> B[Buscar paciente por DNI]
    B --> C{¿Existía antes de esta solicitud?}
    C -->|Sí| D[Recuperar paciente]
    C -->|No| E[Registrar paciente]
    D --> F[[02. Selección y admisión del servicio]]
    E --> F
    F --> G[[03. Contratación y programación]]
    G --> H{¿Cliente acepta?}
    H -->|Solicita cambios| G
    H -->|No| X((Fin sin contratación))
    H -->|Sí| I[[04. Registro Cliente y pago inicial]]
    I --> J{¿Pago confirmado?}
    J -->|Sí| K[Confirmar cita cronograma o solicitud]
    J -->|No| X
    K --> L[Enviar confirmación]
    L --> M((Fin))
```

El flujo mantiene dos participantes principales: Cliente y Recepcionista. El cliente solicita, acepta y paga; recepción identifica, guía, valida requisitos administrativos, programa, verifica y registra. El psicólogo realiza las actividades clínicas que le corresponden. Si el pago no se concreta, no se confirma la contratación; la ruta de reintento se mantiene dentro de la misma atención. No existen reservas provisionales, temporizadores ni periodos de espera para el primer pago.

## 4. BPMN-02 — Selección y admisión (incluye 02.1)

Mostrar las categorías y servicios del catálogo y únicamente los datos que correspondan a la opción elegida. En general, seleccionar servicio y registrar motivo. Psicoterapia y terapias tienen la validación propia del subproceso 02.1, sin motivo adicional. No añadir compuertas genéricas de requisitos generales o condiciones específicas. No pedir cliente/tutor, calcular descuentos ni reservar citas en esta etapa.

```mermaid
flowchart TD
    A((Paciente identificado)) --> B[Seleccionar categoría y servicio]
    B --> C{¿Es psicoterapia o terapia?}
    C -->|No| D[Registrar motivo]
    C -->|Sí| E{¿Paciente registrado previamente?}
    subgraph SP[02.1 Validación terapéutica]
        E -->|Sí| F{¿Tiene tratamiento vigente?}
        F -->|Sí| G[Verificar terapia indicada]
        F -->|No| H{¿Última atención dentro de 12 meses?}
        H -->|Sí| I[Verificar antecedente pertinente]
        H -->|No| J[Consulta psicológica previa]
        E -->|No| K{¿Cuenta con referencia documento informe o diagnóstico preliminar?}
        K -->|Sí| L[Verificar vigencia y pertinencia]
        K -->|No| J
        G --> M{¿Indicación clínica válida?}
        I --> M
        L --> M
        M -->|Sí| N[Terapia habilitada]
        M -->|No| J
    end
    J --> O[Seleccionar consulta psicológica previa]
    O --> D
    D --> P((Continuar a contratación))
    N --> P
```

**Interpretación obligatoria:** «registrado previamente» significa que el paciente existía antes de la solicitud actual; el alta inicial no cambia la rama a paciente antiguo. La última atención se refiere a atención clínica real, no a inasistencia contabilizada administrativamente. Recepción verifica antecedentes o indicaciones existentes, no diagnostica ni prescribe terapias. Las validaciones se aplican a psicoterapia y terapias según la naturaleza del servicio; no asumir que toda atención online es terapia ni inventar una condición genérica para otros servicios. Si falta indicación válida se ofrece consulta previa, no se contrata la terapia como si estuviera autorizada.

## 5. Catálogo comercial aprobado como referencia

Las tarifas se expresan en soles (PEN). La tabla siguiente se reproduce del Excel aportado, hoja `Servicios`, filas 7–38. Conservar la categoría, servicio y código existentes. La columna «alcance» reproduce el catálogo, no modifica las reglas de admisión.

| Categoría | Servicio | Tarifa S/ | Cobro | Alcance | Código existente |
|---|---|---:|---|---|---|
| Consulta psicológica | Niños y adolescentes | 50 | Por sesión | 1 sesión o paquete | consultamenor |
| Consulta psicológica | Adultos | 60 | Por sesión | 1 sesión o paquete | consultaadulto |
| Consulta psicológica | Pareja | 70 | Por sesión | 1 sesión o paquete | consultapareja |
| Psicoterapia | Infantil | 50 | Por sesión | 1 sesión o paquete | psicoinfantil |
| Psicoterapia | Adolescentes | 50 | Por sesión | 1 sesión o paquete | psicoadolescente |
| Psicoterapia | Adultos | 60 | Por sesión | 1 sesión o paquete | psicoadulto |
| Psicoterapia | Pareja | 70 | Por sesión | 1 sesión o paquete | psicopareja |
| Psicoterapia | Familia | 80 | Por sesión | 1 sesión o paquete | psicofamilia |
| Terapias especializadas | Conducta | 50 | Por sesión | 1 sesión o paquete | conducta |
| Terapias especializadas | Atención y concentración | 50 | Por sesión | 1 sesión o paquete | atencion |
| Terapias especializadas | Emocional | 50 | Por sesión | 1 sesión o paquete | emocional |
| Terapias especializadas | Habilidades sociales | 50 | Por sesión | 1 sesión o paquete | sociales |
| Terapias especializadas | Habilidades comunicativas | 50 | Por sesión | 1 sesión o paquete | comunicativas |
| Terapias especializadas | Psicomotriz | 50 | Por sesión | 1 sesión o paquete | psicomotriz |
| Terapias especializadas | Grupal | 50 | Por sesión | 1 sesión o paquete | grupal |
| Terapia cognitivo conductual | Niños y adolescentes | 50 | Por sesión | 1 sesión o paquete | cognitivomenor |
| Terapia cognitivo conductual | Adultos | 60 | Por sesión | 1 sesión o paquete | cognitivoadulto |
| Estimulación | Cognitiva | 40 | Por sesión | 1 sesión o paquete | estimulacioncognitiva |
| Estimulación | Psicomotriz | 40 | Por sesión | 1 sesión o paquete | estimulacionmotriz |
| Estimulación | De lenguaje | 40 | Por sesión | 1 sesión o paquete | estimulacionlenguaje |
| Estimulación | Socioemocional y afectiva | 40 | Por sesión | 1 sesión o paquete | estimulacionemocional |
| Atención online | Niños y adolescentes | 40 | Por sesión | 1 sesión o paquete | onlinemenor |
| Atención online | Adultos | 50 | Por sesión | 1 sesión o paquete | onlineadulto |
| Atención online | Pareja | 60 | Por sesión | 1 sesión o paquete | onlinepareja |
| Otros servicios | Orientación para padres | 60 | Por sesión | 1 sesión o paquete | orientapadres |
| Otros servicios | Talleres | 40 | Por sesión | 1 sesión o paquete | taller |
| Servicios integrales | Evaluación e informe psicológico para niños y adolescentes | 500 | Importe integral / documento | 6 sesiones incluidas | integralmenor |
| Servicios integrales | Evaluación e informe psicológico para adultos | 500 | Importe integral / documento | 5 sesiones incluidas | integraladulto |
| Servicios integrales | Evaluación e informe psicológico por un área | 250 | Importe integral / documento | 3 sesiones incluidas | integralarea |
| Servicios integrales | Informe evolutivo | 350 | Importe integral / documento | Documento, sin cita | informeevolutivo |
| Servicios integrales | Constancia de asistencia psicológica | 50 | Importe integral / documento | Documento, sin cita | constancia |
| Servicios integrales | Visita al colegio o institución educativa | 70 | Importe integral / documento | Visita de 1 hora | visitacolegio |

### Condiciones de paquetes y promociones

Escala del catálogo: 4 sesiones 5%; 8 sesiones 10%; 12 sesiones 15%; 24 sesiones 18%. Los descuentos son específicos de cada servicio/oferta y sus condiciones. No aplicar una escala universal por defecto a cualquier paquete ni combinar promociones sin autorización. Las tarifas integrales no reciben descuento por paquete.

Ejemplos comerciales previamente aportados (ofertas distintas, no reglas universales):

| Oferta | Sesiones | Precio regular | Precio ofrecido | Condiciones de pago conocidas |
|---|---:|---:|---:|---|
| Tarifa S/60 | 12 | 720 | 684 | 342 al inicio y 342 en la 5.ª sesión |
| Tarifa S/60 | 24 | 1,440 | 1,296 | 648 al inicio; 324 en la 9.ª y 324 en la 18.ª sesión |
| Acompañamiento S/50 | 12 | 600 | 540 | 270 al inicio y 270 en la 5.ª sesión |
| Acompañamiento S/50 | 24 | 1,200 | 1,020 | 340 al inicio; 340 en la 7.ª y 340 en la 14.ª sesión |
| Promoción navideña | 12 | — | 480 | No se especificó financiación en el volante |
| Promoción navideña | 24 | — | 792 | No se especificó financiación en el volante |

El usuario confirmó el catálogo y las condiciones proporcionadas. Usar únicamente la oferta aplicable al servicio, no reinterpretar ni sustituir los precios. Permitir administrar tarifas, cantidades, descuentos, vigencia de promoción y condiciones de pago por oferta. Mantener el importe y condiciones pactados en cada contratación. En paquetes con diferentes terapias, utilizar las condiciones comerciales que correspondan; no inventar una fórmula de precio mixto ni permitir cambios a una terapia no indicada. El servicio de orientación vocacional fue mencionado en Discovery previo, pero no aparece en las 32 opciones del Excel; no dar de alta un código o precio ficticio ni reabrir la conciliación del catálogo aprobado.

### Servicios integrales y documentarios

- Evaluación e informe niños/adolescentes: 6 sesiones, S/500, 2 pagos de S/250 (50% / 50%).
- Evaluación e informe adultos: 5 sesiones, S/500, 2 pagos de S/250 (50% / 50%).
- Evaluación e informe por un área: 3 sesiones, S/250; no se especificaron cuotas.
- Informe evolutivo: S/350, sin cita, entrega en 3 días hábiles posteriores al pago.
- Constancia de asistencia: S/50, sin cita, entrega al siguiente día útil.
- Visita a colegio/institución: S/70, una visita de 1 hora; incluye observación del menor y conversación con autoridades.

## 6. BPMN-03 — Contratación y programación

```mermaid
flowchart TD
    A((Servicio habilitado)) --> B[Recuperar tarifa y condiciones comerciales]
    B --> C{Modalidad de contratación}
    C -->|Consulta o sesión individual| D[Programar una cita]
    C -->|Paquete| E[Seleccionar cantidad y terapias indicadas]
    E --> F[Aplicar oferta correspondiente]
    F --> G[[03.1 Programar cronograma completo]]
    C -->|Integral con sesiones| H[Recuperar alcance y precio integral]
    H --> G
    C -->|Visita| I[Programar visita]
    C -->|Documento| J[Establecer plazo de entrega]
    D --> K[Presentar condiciones económicas y programación]
    G --> K
    I --> K
    J --> K
    K --> L{¿Cliente acepta?}
    L -->|Solicita cambios| C
    L -->|No| M((Fin))
    L -->|Sí| N((Registro del Cliente y pago))
```

La consulta psicológica y la sesión individual no necesitan cronograma; solo cita. Los paquetes y servicios integrales con múltiples sesiones requieren el cronograma completo antes del pago. Los documentos no generan citas; la visita tiene su propia programación. No cobrar antes de acordar las fechas. La aceptación y pago ocurren en el mismo proceso.

### 03.1 Programación tipo Teams (comportamiento de agenda, no integración externa)

```mermaid
flowchart TD
    A((Paquete o integral con sesiones)) --> B[Definir número de sesiones]
    B --> C[Elegir fechas específicas o recurrencia]
    C --> D[Definir días horarios terapias y profesionales]
    D --> E[Generar todas las fechas]
    E --> F[Verificar disponibilidad y superposiciones]
    F --> G{¿Hay conflicto o falta una sesión?}
    G -->|Sí| H[Ajustar serie o sesión específica]
    H --> F
    G -->|No| I[Presentar cronograma completo]
    I --> J((Cronograma listo para conformidad))
```

Capacidades mínimas acordadas para el negocio:

- Recurrencia configurable: diaria, semanal, cada cierto número de semanas o fechas específicas; seleccionar uno o varios días de la semana (p. ej., todos los lunes o lunes/miércoles/viernes).
- Inicio, hora, duración, terapia y psicólogo por sesión; horario común o personalizado por día, con posibilidad de distintos profesionales y terapias autorizadas.
- Generar exactamente el número de sesiones contratado. Verificar disponibilidad en agenda única, sin superponer ni al paciente ni al profesional.
- Permitir ajustar una fecha, hora o profesional de una sesión sin afectar las demás. Permitir cambiar la serie cuando se está configurando y revisar el resultado.
- Presentar el cronograma completo antes del pago (calendario y listado como formas de consulta acordadas). Las duraciones del flujo existente incluyen 40 y 80 minutos según servicio; visita de 60 minutos. No atribuir una duración distinta sin configuración del servicio.
- Un ejemplo de 12 sesiones a 3 por semana ocupa 4 semanas si no hay excepciones; los ejemplos de agenda previos no acreditan disponibilidad real. No cambiar el número de sesiones al reprogramar.

## 7. BPMN-04 — Cliente/Tutor, consentimiento y pago inicial

```mermaid
flowchart TD
    A((Programación y condiciones aceptadas)) --> B{¿Cliente es el paciente?}
    B -->|Sí| C[Reutilizar identificación y completar contacto]
    B -->|No| D[Buscar o registrar Cliente por DNI]
    C --> E[Vincular Cliente y contratación]
    D --> E
    E --> F[Gestionar consentimiento cuando corresponda]
    F --> G{Condición de pago pactada}
    G -->|Pago único| H[Cobrar total]
    G -->|Cuotas| I[Cobrar primera cuota]
    H --> J[Realizar y verificar pago]
    I --> J
    J --> K{¿Pago verificado?}
    K -->|No| L[Corregir o reintentar dentro de la atención]
    L --> J
    L -->|No se concreta| M((Fin sin confirmación))
    K -->|Sí| N[Registrar pago y saldo]
    N --> O((Confirmar contratación y programación))
```

Usar el importe acordado, no recalcular descuentos durante el cobro. Registrar fecha, importe, medio y referencia cuando corresponda, contratación, Cliente/Tutor y usuario que lo registra; conservar saldo económico. La primera cuota o pago único confirmado permite formalizar todas las citas pactadas. Si no hay pago verificado, no confirmar. Los medios específicos de cobro mostrados en simulaciones eran ejemplos; usar los medios ya autorizados del centro sin inventar integraciones. No ejecutar cobros reales desde un prototipo.

El flujo de cuotas posteriores queda explícitamente pendiente. La existencia de un plan de pagos inicial no implica que esté definida su gestión posterior ni un bloqueo de sesiones por deuda.

## 8. Consentimiento informado — alcance mínimo cerrado

- Para adultos y menores, gestionar el consentimiento aplicable antes del inicio clínico, con el firmante autorizado. En la secuencia de contratación se gestiona después del registro del Cliente/Tutor y antes del pago cuando corresponde.
- Vigencia anual o durante todo el paquete/terapia contratada. Conservar evidencia del consentimiento correspondiente; no inventar requisitos adicionales de renovación ni sustituir los documentos originales sin revisión.
- Correo electrónico como canal formal. Llamada telefónica y WhatsApp son canales complementarios de autorización opcional, no requisitos para contratar. Celular y correo continúan siendo campos obligatorios del Cliente/Tutor.
- Recordatorio 24 horas antes de la cita por correo; WhatsApp adicional si fue autorizado. Las notificaciones administrativas no autorizan marketing ni divulgación de datos clínicos.

**Texto propuesto para incorporar al documento de consentimiento (no constituye una revisión jurídica completa):**

> El Centro Psicológico MADRE utilizará el correo electrónico registrado por el Cliente/Tutor como medio formal para confirmaciones de citas, cronogramas, recordatorios y comunicaciones administrativas relacionadas con la atención contratada. El Cliente/Tutor podrá autorizar voluntariamente el uso complementario de llamadas telefónicas y/o mensajes por WhatsApp. Los recordatorios de citas se enviarán 24 horas antes de la atención programada por correo electrónico y, cuando corresponda, por los canales complementarios autorizados. El Cliente/Tutor podrá actualizar sus datos de contacto y modificar las autorizaciones de dichos canales.
>
> Autorización opcional: [ ] Llamadas telefónicas  [ ] WhatsApp.

No se adjunta una versión modificada de los consentimientos originales. Incorporar la cláusula preservando el contenido aprobado y la autorización del firmante correspondiente.

## 9. Operación mínima de citas y saldo de sesiones

```mermaid
flowchart TD
    A((Cita confirmada)) --> B[Recordatorio 24 h antes]
    B --> C{Resultado de la cita}
    C -->|Atendida| D[Consumir una sesión y registrar atención clínica]
    C -->|Reprogramada con aviso oportuno| E[Conservar sesión y cambiar fecha]
    C -->|Cancelada con aviso oportuno| F[Liberar horario sin consumir sesión]
    C -->|No asistió o aviso tardío| G[Consumir una sesión administrativamente]
    G --> H[No registrar atención clínica ni actualizar última atención]
    D --> I[Actualizar historial y saldo]
    E --> I
    F --> I
    H --> I
    I --> J((Fin del evento))
```

| Estado / caso | Regla mínima |
|---|---|
| Atendida | Consume una sesión y actualiza la última atención clínica. |
| Reprogramada | Con aviso mínimo de 24 horas. Conserva la identidad de la sesión y no la consume. |
| Cancelada con aviso oportuno | Libera el horario y no consume sesión. |
| No asistió o canceló con aviso menor de 24 h | Consume una sesión administrativamente; no equivale a atención clínica. |
| Recuperación excepcional | Motivo y sustento (enfermedad, viaje programado, fuerza mayor), autorización excepcional y nueva fecha; conservar historial y evitar doble consumo. |
| Suspensión excepcional | Motivo justificado; conservar historial, saldo de sesiones y pagos realizados. |
| Reactivación | Reprogramar sesiones pendientes sin volver a cobrar automáticamente ni duplicar consumo. |

No añadir políticas ordinarias de devolución; se mantiene la política de no devolución ordinaria definida, respetando los derechos aplicables y la posibilidad de cesar el tratamiento. No se inventan plazos, aprobadores específicos ni sanciones nuevas. El registro mínimo de honorarios por resultado y su liquidación quedan sujetos al proceso pendiente: no calcular remuneraciones a partir del saldo del paciente ni de importes ficticios.

## 10. Pendientes operativos: únicamente dos

| ID | Proceso | Qué está definido / qué no implementar sin cierre |
|---|---|---|
| P-01 | Pago de cuotas posteriores | Existe contratación con cuotas y saldo; falta acordar flujo de registro posterior, anticipos/abonos si aplican, vencimientos y tratamiento de mora. No crear bloqueos automáticos ni reglas de cobranza. |
| P-02 | Liquidación de honorarios de psicólogos | Existe agenda y registro de resultados. Falta definir honorarios aplicables, sesiones reconocidas, tratamiento de inasistencia/recuperación, periodo, cálculo y liquidación. No inferir porcentajes, importes ni periodicidad. |

Los procesos de consentimiento, asistencia/cancelación/reprogramación, recuperaciones y suspensión/reactivación quedan cerrados para el alcance mínimo por decisión del usuario. No reabrirlos ni ampliar requisitos salvo contradicción material. Cualquier dato no especificado se conserva como tal; no se transforma en una nueva regla. Las cuotas posteriores y honorarios no bloquean la revisión de los flujos ya definidos, pero sí el cierre del alcance financiero completo.

## 11. Criterios observables de aceptación para revisar con Product Roadmap

Los siguientes criterios se derivan de las decisiones operativas; no representan pruebas ejecutadas ni una especificación técnica firmada.

| ID | Escenario verificable | Resultado esperado |
|---|---|---|
| CA-01 | Buscar un DNI existente / uno nuevo | Recuperar o crear un único paciente; no solicitar datos del Cliente/Tutor al inicio. |
| CA-02 | Registrar un menor | Datos del paciente sin celular/correo; clasificación calculada; los datos del Cliente/Tutor se solicitan al pago. |
| CA-03 | Seleccionar servicio no terapéutico | Mostrar motivo y continuar, sin compuertas de requisitos genéricos. |
| CA-04 | Paciente previamente registrado con tratamiento vigente e indicación válida | Terapia habilitada sin motivo adicional. |
| CA-05 | Paciente previamente registrado sin tratamiento, atención dentro de 12 meses y antecedente pertinente | Terapia habilitada si la indicación es válida. |
| CA-06 | Paciente previamente registrado sin atención dentro de 12 meses | Ofrecer consulta psicológica previa; no contratar terapia como habilitada. |
| CA-07 | Paciente nuevo con documento válido / sin documento o inválido | Habilitar terapia en el primer caso; ofrecer consulta previa en el segundo. El alta inicial no cambia la ruta. |
| CA-08 | Seleccionar categoría/servicio | Las 32 opciones, precios y códigos corresponden al catálogo; no sustituir oferta ni precio por defecto sin condición aplicable. |
| CA-09 | Consulta o sesión individual | Programar una cita; no solicitar cronograma. |
| CA-10 | Paquete de 12 o 24 sesiones / integral de 3, 5 o 6 | Generar cantidad exacta de fechas antes de pagar, permitiendo recurrencia y ajustes individuales. |
| CA-11 | Intentar superponer citas del mismo paciente o profesional | Detectar el conflicto y exigir ajuste antes de confirmar. |
| CA-12 | Solicitar informe o constancia | Registrar solicitud y plazo de entrega sin crear una cita. |
| CA-13 | Aceptar programación y pasar a pago | Registrar Cliente/Tutor con cinco campos obligatorios; reutilizar identificación si es paciente. |
| CA-14 | Primer pago único o cuota inicial | Mantener importe pactado, verificar y registrar; confirmar citas/solicitud únicamente tras el pago. |
| CA-15 | Pago inicial no concretado | No confirmar, no generar una reserva provisional con espera. |
| CA-16 | Cliente/Tutor sin autorización de WhatsApp o llamadas | Contratación permitida; comunicación formal por correo; canales adicionales solo cuando autorizados. |
| CA-17 | Cita atendida / no asistida | Consumo único en ambos casos cuando corresponda; solo atendida actualiza historial clínico. |
| CA-18 | Reprogramación o cancelación con aviso de al menos 24 h | Conservar sesión; liberar/reasignar horario según corresponda; no duplicar consumo. |
| CA-19 | Recuperación excepcional autorizada | Registrar sustento y conservar trazabilidad, sin doble consumo. |
| CA-20 | Suspender y reactivar | Conservar saldo e historial; reprogramar sesiones pendientes. |
| CA-21 | Revisar funcionalidades financieras no definidas | No implementar reglas de cuotas posteriores ni de liquidación de honorarios sin aprobación. |

## 12. Entrega de valor y medición

Entregable mínimo: flujo administrativo integrado y agenda con reglas confirmadas de A/B; evidencias verificables de aceptación. Los procesos P-01/P-02 se incorporarán cuando se definan. Las siguientes metas son propuestas de medición, no compromisos aprobados.

| Indicador | Línea base | Meta propuesta | Fuente / momento de revisión |
|---|---|---|---|
| Superposiciones confirmadas por periodo | Sin medir | 0 | Agenda; piloto y operación |
| Diferencias de saldo de sesiones | Sin medir | 0 | Contrataciones e historial de sesiones; piloto |
| Contrataciones con consentimiento válido cuando aplica | Sin medir | 100% | Registro de consentimiento; piloto |
| Recordatorios de citas elegibles enviados a tiempo | Sin medir | 100% | Historial de notificaciones; operación |
| Tiempo de admisión y contratación | Sin medir | Acordar tras medir línea base | Muestra de atenciones antes del uso y durante el piloto |

No se acordaron responsables de medición, muestras ni horizontes cuantitativos. Roadmap/PMO debe acordarlos con el responsable del centro antes de evaluar impacto. No presentar métricas simuladas como resultados reales.

## 13. Estimación y riesgos para PMO

Plazo, costo preliminar y recurrentes, disponibilidad del equipo, estado real del repositorio y de producción: no determinados. Se requiere inspección del aplicativo, alcance por incremento y estimación humana/técnica. No se fija stack, arquitectura, responsables ni fecha de lanzamiento en este handoff.

| Riesgo | Consecuencia | Prob./impacto | Mitigación propuesta |
|---|---|---|---|
| Reutilizar una regla antigua de admisión | Rechazos o datos innecesarios | No evaluados | Contrastar código con la versión funcional vigente. |
| Confundir catálogo con una oferta universal | Cobro incorrecto | No evaluados | Usar condiciones por servicio/oferta y preservar lo pactado. |
| Conflictos de agenda o consumo duplicado | Citas incompatibles y saldo incorrecto | No evaluados | Verificación y trazabilidad de citas y movimientos. |
| Uso indebido de datos y comunicaciones | Exposición de información personal o clínica | No evaluados | Acceso por rol, mínima información, consentimiento y revisión de tratamiento de datos. |
| Inventar reglas de cuotas/honorarios | Errores financieros | No evaluados | Mantener P-01 y P-02 pendientes hasta aprobación. |

## 14. Cierre y traspaso

**Estado de negocio:** flujo principal y operación mínima definida por el usuario; dos procesos operativos aún pendientes. Discovery global no está cerrado: objetivos medibles, fases, estimación y criterios necesitan revisión humana. Este documento es un insumo de handoff, no una aprobación de desarrollo ni una especificación técnica.

El siguiente trabajo de Claude / Product Roadmap es revisar el estado existente y contrastar las capacidades de A/B con estos criterios, preservar decisiones y proponer los incrementos mínimos para revisión. El alcance no definido (P-01 y P-02) se separa de los incrementos revisables. La aprobación de la versión exacta del alcance y las historias corresponde al responsable humano en Roadmap antes de entregar a Orchestrator. No es necesario reabrir el catálogo ni los procesos operativos mínimos ya cerrados.
