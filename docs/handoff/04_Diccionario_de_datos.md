# APP MADRE | Diccionario de datos funcional y propuesta lógica

**Versión:** v0.2 · 13/12/2026  
**Estado:** datos de negocio confirmados y propuesta de consolidación lógica. No constituye esquema físico aprobado, migración ni diagnóstico de Neon.  
**Fuentes:** decisiones de Discovery; catálogo Excel hoja `Servicios` (32 códigos) y `Guia de registro` (esta hoja solo vale para catálogo y precios, no para la secuencia operativa; DEC-36); cuadro de servicios; estructura de la matriz histórica (solo encabezados, no se transfieren registros); revisión de AppMADRE `main`.  
**Alineación:** conforme a `10_Decisiones_13-12-2026.md` (DEC-01 a DEC-44); roadmap en `11_Roadmap_incrementos.md` v0.3.

## 1. Qué tenemos y qué falta

En `main` de AppMADRE están verificadas las migraciones 0001–0005 para `app_users`, `user_profiles` y `user_profile_custom_fields`. No aparecen entidades del dominio psicológico en ese árbol. El catálogo Excel indica que en la aplicación local existían `demo-catalog.ts` y `0010_madre_reception_catalog.sql` al 10/12/2026. Esa referencia no permite afirmar que la migración fue publicada, ejecutada ni que no existan otras tablas locales. Antes de crear un esquema, inspeccionar las migraciones y los tipos del entorno local autorizado y documentar equivalencias; conservar lo compatible. Nunca usar `app_users` como registro de pacientes o clientes.

Leyenda de obligatoriedad: **O** = obligatorio según negocio; **C** = obligatorio según condición; **D** = derivado/calculado, no solicitar como campo adicional; **T** = soporte técnico lógico propuesto, no requisito nuevo de formulario; **P** = pendiente. Los identificadores y tipos de este documento son nombres lógicos propuestos, no SQL definitivo. En una entidad de negocio pueden coexistir campos O y T. Las entidades auxiliares se pueden implementar mediante relaciones o estructuras existentes si mantienen la semántica, sin sobreingeniería.

## 2. Entidades y relaciones lógicas

```mermaid
erDiagram
    PERSONA ||--o| PACIENTE : puede_ser
    PERSONA ||--o| CLIENTE_TUTOR : puede_ser
    PACIENTE ||--o{ ADMISION : solicita
    CATEGORIA ||--o{ SERVICIO : agrupa
    SERVICIO ||--o{ OFERTA : dispone
    ADMISION }o--|| SERVICIO : selecciona
    PACIENTE ||--o{ CONTRATACION : recibe
    CLIENTE_TUTOR ||--o{ CONTRATACION : contrata
    CONTRATACION ||--o{ DETALLE_CONTRATADO : incluye
    SERVICIO ||--o{ DETALLE_CONTRATADO : identifica
    CONTRATACION ||--o{ SESION : programa
    DETALLE_CONTRATADO ||--o{ SESION : corresponde
    PROFESIONAL ||--o{ SESION : atiende
    CONTRATACION ||--o{ CONSENTIMIENTO : aplica
    CONTRATACION ||--o{ PAGO : registra
    CONTRATACION ||--o{ CUOTA_PACTADA : preve
    SESION ||--o{ EVENTO_SESION : registra
    SESION ||--o{ CONSUMO : controla
    SESION ||--o{ NOTIFICACION : origina
    SESION ||--o{ RECUPERACION : vincula
    CONTRATACION ||--o{ EVENTO_SUSPENSION : conserva
    CONTRATACION ||--o| SOLICITUD_DOCUMENTARIA : origina
```

Diagrama conceptual para el caso habitual de un paciente por contratación. **Decisión 13/12/2026 (RN-COM-17):** en pareja y familia una contratación tiene varios pacientes y un único Cliente/Tutor; la cita es compartida. La modalidad grupal (`grupal`, `taller`) no queda resuelta por esta decisión. `PERSONA` con roles separados es una propuesta de deduplicación, no la obligación de una tabla con ese nombre. El firmante autorizado de consentimiento es una identidad distinta del rol de pagador cuando corresponde. Relacionar con el usuario operador existente para auditoría, no como paciente.

## 3. Datos maestros y admisión

### D01 — Persona / Paciente (B01)

| Campo lógico | Tipo | Oblig. | Regla / origen |
|---|---|---|---|
| persona_id | Identificador | T | Identidad interna estable; evitar duplicidad por rol |
| paciente_id | Identificador | T | Identificador/rol paciente, puede compartir identidad de persona |
| nombres | Texto | O | Identificación aportada |
| apellidos | Texto | O | Identificación aportada |
| documento (tipo y número) | Tipo: DNI o CE; número: texto | O | Documento DNI o CE (DEC-07). Buscar por DNI o CE antes de crear; preservar ceros; unicidad de identidad según modelo autorizado |
| fecha_nacimiento | Fecha | O | Fecha real, no futura |
| edad | Entero / edad calculada | D | En la fecha de referencia; no capturar manualmente |
| clasificacion | Enum derivado | D | Niño o adolescente / Adulto; adultos desde 18 años según criterio trabajado |
| ultima_atencion_clinica | Fecha/hora derivada | D | Solo atención real; no-show administrativo no la modifica |

**Exclusión explícita:** ni celular ni correo electrónico pertenecen a la ficha del paciente. Pareja/familia no son clasificaciones. La referencia a atención infantil mayor de 8 meses se mantiene como condición histórica; no inventar un bloqueo por edad exacta no acordado.

### D02 — Cliente/Tutor (B05)

| Campo lógico | Tipo | Oblig. | Regla / origen |
|---|---|---|---|
| cliente_id / persona_id | Identificador | T | Rol comercial asociado a identidad; si coincide con paciente, reutilizar |
| nombres | Texto | O | Recuperar o registrar |
| apellidos | Texto | O | Recuperar o registrar |
| dni | Texto | O | Buscar antes de crear |
| celular | Texto | O | Contacto del Cliente/Tutor; no duplicar en paciente |
| correo_electronico | Correo/texto | O | Canal formal |

Los cinco datos son obligatorios exclusivamente en registro comercial, al final antes de pagar. Vínculo con contratación y paciente por referencias (T). Si es necesario gestionar consentimiento de menor, identificar representación/firmante y sustento conforme a documento aplicable; no convertir parentesco en un sexto campo obligatorio de todos los clientes.

### D03 — Admisión (B02, 02.1)

| Campo lógico | Tipo | Oblig. | Regla |
|---|---|---|---|
| admision_id | Identificador | T | Trazabilidad de solicitud |
| paciente_id | Referencia | T | Paciente identificado antes de seleccionar servicio |
| servicio_codigo | Referencia a catálogo | O | Código exacto de opción seleccionada |
| motivo | Texto | C | Servicios directos, incluida consulta previa aceptada; no motivo adicional para terapia habilitada |
| paciente_previamente_registrado | Booleano/contexto | T | Determinado antes de alta actual, no después |
| tratamiento_vigente | Booleano/resultado | C | Rama paciente existente; verificar fuente real |
| ultima_atencion_clinica | Fecha/hora | D | Fuente B08 o historial autorizado |
| atencion_dentro_12_meses | Booleano | D | Rama sin tratamiento vigente; según última atención clínica real |
| tiene_documentacion_externa | Booleano | C | Rama paciente nuevo |
| referencia_antecedente_o_documento | Referencia protegida | C | Si se verifica terapia/antecedente/documento; registrar lo mínimo necesario |
| vigencia_y_pertinencia | Resultado de verificación | C | Según rama pertinente; no agregar diagnóstico |
| indicacion_clinica_valida | Booleano/resultado | C | Verificación pertinente por personal autorizado |
| resultado_admision | Enum lógico | T | Habilitado, consulta previa ofrecida, sin contratación; conservar decisión efectiva |

El alcance no incluye historia clínica completa ni diagnóstico generado por la aplicación. Si el dato de tratamiento activo no existe en local, definir fuente mínima en SPEC; no asumir por estado financiero.

## 4. Catálogo y contratación

### D04 — Categoría / Servicio (B02/B03)

| Campo | Tipo | Oblig. | Regla |
|---|---|---|---|
| categoria_id | Identificador | T | Agrupación del catálogo |
| categoria_nombre | Texto | O | Ocho categorías confirmadas |
| servicio_codigo | Texto único | O | Código del aplicativo reproducido en Excel |
| servicio_nombre | Texto | O | Nombre exacto del catálogo |
| tarifa_base | Decimal PEN | O | Tarifa por sesión o integral aprobada |
| forma_cobro | Enum lógico | O | Por sesión / importe integral o documento, según fuente |
| alcance | Texto estructurable | O | Sesiones, visita o documento según catálogo |
| sesiones_incluidas | Entero | C | 6, 5 o 3 para evaluación integral; no inferir por etiqueta |
| plazo_entrega | Regla de plazo | C | Informe: 3 días hábiles tras pago; constancia: siguiente día útil |
| duracion_visita | Minutos | C | Visita a colegio: 60 |
| ruta_admision | Enum lógico | T | Directa o terapéutica, derivada de reglas B02; resolver naturaleza de opción online sin inventar requisitos |

La lista exacta de las 32 opciones y códigos está en `APP_MADRE_Handoff_Discovery_v0.1.md` sección 5 y en el Excel incluido. No reconstruir una segunda fuente maestra. La orientación vocacional mencionada en Discovery no figura con código/precio en esa lista: no inventar alta ni tarifa; respetar el catálogo confirmado. El grupo de edad del paciente y la modalidad online se distinguen de la categoría comercial.

### D05 — Oferta / condiciones comerciales (B03)

| Campo | Tipo | Oblig. | Regla |
|---|---|---|---|
| oferta_id | Identificador | T | Referencia de condición aplicable |
| servicio(s)_aplicable(s) | Referencia | O | Según oferta aprobada |
| modalidad_contratacion | Enum | O | Individual, paquete, integral, documentario según alcance |
| cantidad_sesiones | Entero | C | Cantidad autorizada por servicio/paquete; no universalizar ofertas |
| descuento | Decimal % o importe | C | Según oferta; integral no recibe descuento de paquete |
| precio_promocional | Decimal PEN | C | Según condición comercial aportada |
| vigencia_desde / hasta | Fecha | C | Cuando oferta tiene vigencia |
| forma_pago | Enum | O | Único / cuotas según condiciones aprobadas |
| cuotas_previstas | Conjunto de importes y condición | C | Plan de cuotas configurado por el administrador: cantidad, importe y momento de pago de cada cuota (DEC-38, 39). Sin plan autorizado, pago único (DEC-43) |
| servicios_aplicables | Relación oferta–servicio | O | RN-COM-16: configurada por el administrador; una oferta sin servicios asignados no está disponible. No deducir por coincidencia de tarifa |
| permite_combinar_servicios | Booleano | O | RN-COM-15: indica si la oferta admite combinar servicios distintos en un mismo paquete. Por defecto, no |
| estado | Activo / Inactivo | O | RN-COM-18: solo las ofertas activas y vigentes se ofrecen en recepción; sin renovación automática |

No exigir edición de todos los parámetros a recepción. Administrar cambios comerciales autorizados fuera del proceso de cobro. No calcular tarifa de paquetes combinados con reglas inventadas: reutilizar condiciones existentes. La gestión de cuotas posteriores se rige por DEC-28, 29, 35 y 38 a 44 (`10` §8).

### D06 — Contratación y detalle (B03–B07)

| Campo | Tipo | Oblig. | Regla |
|---|---|---|---|
| contratacion_id | Identificador | T | Identificador único al formalizar |
| pacientes | Referencias (1..n) | T | Uno o varios pacientes; varios solo en pareja y familia (RN-COM-17). Cada uno con su ficha, sin datos de contacto |
| cliente_id | Referencia | T | Responsable comercial al confirmar |
| admision_id | Referencia | T | Resultado B02 |
| fecha_contratacion | Fecha/hora | T | Momento de confirmación |
| modalidad | Enum | O | Individual, paquete, integral, documentario |
| oferta_referencia | Referencia/version | C | Condiciones aplicadas |
| importe_base_pactado | Decimal PEN | T | Histórico de importe antes de descuento |
| descuento_pactado | Decimal PEN | T | Histórico, cero si no aplica |
| importe_total_pactado | Decimal PEN | O | Precio aceptado, no recalcular por cambios futuros |
| modalidad_pago_pactada | Enum | O | Total / cuotas según oferta |
| sesiones_contratadas | Entero | C | Cantidad exacta del alcance; documentos sin sesiones |
| estado | Enum lógico | T | Confirmada, suspendida u otros estados validados; sin reserva provisional |
| detalle_id | Identificador | T | Línea de servicio, cuando contratación combina terapias autorizadas |
| servicio_codigo | Referencia | O | Código de cada servicio/terapia |
| cantidad_detalle | Entero | C | Distribución pactada; suma coherente con alcance |
| saldo_sesiones | Entero derivado | D | Total contratado menos consumo neto válido |
| saldo_economico | Decimal derivado | D | Total pactado menos pagos reconocidos; separado de sesiones |
| condicion_aplicada | Referencia a oferta o «regular» | O | RN-COM-19: condición seleccionada por recepción; una sola, sin acumular descuentos |
| subtotal_por_linea | Decimal PEN derivado | D | RN-COM-15: cantidad × tarifa individual de cada servicio en paquetes mixtos; el descuento general se aplica sobre la suma |

No inferir que toda contratación debe tener una etapa de carrito, cotización o reserva temporal persistente. La representación de aceptación/propuesta previa debe ajustarse a la operación continua definida.

## 5. Agenda, consentimiento y pagos

### D07 — Profesional / Disponibilidad (B04)

| Campo | Tipo | Oblig. | Regla |
|---|---|---|---|
| profesional_id | Identificador | T | Profesional asignado a atención |
| nombre_visible | Texto | T | Identificación operativa en agenda |
| servicio_habilitado | Relación | T | Consultar qué servicios puede atender según registro autorizado |
| intervalo_disponible | Fecha/hora inicio-fin | T | Fuente de disponibilidad a contrastar con agenda actual |

No inventar ficha de RRHH, tarifa, especialidad obligatoria, horarios o relación de 1:1 con cuenta de acceso. Las tarifas de honorarios no se definen aquí (P02).

### D08 — Sesión / Cita y serie (B04/B08)

| Campo | Tipo | Oblig. | Regla |
|---|---|---|---|
| sesion_id | Identificador | T | Estable frente a reprogramación/recuperación |
| contratacion_id | Referencia | T | Vínculo con lo contratado |
| detalle_id / servicio_codigo | Referencia | O | Terapia o servicio indicado |
| paciente_id | Referencia | T | Paciente(s) de la cita según alcance; en pareja y familia, todos los participantes en una cita compartida |
| asistencia_participante | Por paciente: asistió / no asistió | C | Citas compartidas: se registra por participante. Solo quien asistió actualiza su última atención clínica |
| profesional_id | Referencia | O | Profesional asignado |
| numero_sesion | Entero | C | Posición de sesión dentro del paquete/integral |
| inicio | Fecha/hora con zona | O | Fecha/hora acordada |
| duracion_min | Entero | O | Según servicio; 40/80 cuando corresponda, visita 60 |
| fin | Fecha/hora | D | Inicio más duración |
| serie_referencia | Identificador | C | Si forma parte de cronograma recurrente |
| regla_recurrencia | Estructura | C | Frecuencia, intervalo, días, inicio, cantidad; o fechas específicas |
| estado_cita | Enum lógico | T | Confirmada, atendida, cancelada, no asistió; reprogramación como evento si conviene |
| resultado_clinico_real | Booleano/resultado mínimo | T | Distinguir atención real de consumo administrativo |
| fecha_hora_aviso | Fecha/hora | C | Cuando hay solicitud de cancelación/reprogramación |
| motivo_cambio | Texto | C | Según cambio/excepción, conservar lo necesario |

No hay cronograma para consulta o sesión individual. Para paquetes/integrales de varias sesiones, generar todas las fechas antes de pago. Los ajustes individuales se conservan; no recalcular fechas confirmadas destruyendo excepciones. Verificar conflictos de paciente/profesional; no bloquear horarios por documentos.

### D09 — Consentimiento y comunicaciones (B06)

| Campo | Tipo | Oblig. | Regla |
|---|---|---|---|
| consentimiento_id | Identificador | T | Referencia única y trazable |
| paciente_id / contratacion_id | Referencia | T | Alcance al que aplica el documento |
| tipo_documento | Enum | C | Adulto / menor u otro aplicable según documentos existentes |
| version_documento | Texto/referencia | T | Preservar versión de condiciones aceptadas |
| firmante_identidad | Referencia | C | Paciente adulto o representante legal/firmante autorizado |
| evidencia_firma | Referencia protegida | C | Documento firmado conforme a procedimiento del centro |
| fecha_firma | Fecha/hora | C | Fecha real |
| tipo_vigencia | Enum | C | Anual o paquete/tratamiento |
| vigencia_fin / alcance | Fecha o referencia | C | Según vigencia acordada; no inventar fecha |
| correo_formal | Referencia al contacto | O | Correo obligatorio del Cliente/Tutor; canal formal |
| autoriza_llamadas | Booleano | C | Decisión voluntaria; no implica permiso si no se autoriza |
| autoriza_whatsapp | Booleano | C | Decisión voluntaria; no implica permiso si no se autoriza |
| estado_vigencia | Derivado | D | Verificar documento vigente cuando corresponde |

Mantener historia de cambios de autorización y documento; no utilizar permisos para marketing ni exponer datos clínicos. Plantillas originales no modificadas en este paquete; cláusula de comunicaciones en el handoff base.

### D10 — Pago inicial / Cuota pactada (B07, B08; P01 definido en `10` §8)

| Campo | Tipo | Oblig. | Regla |
|---|---|---|---|
| pago_id | Identificador | T | Referencia única; soporte de deduplicación |
| contratacion_id | Referencia | T | Contrato al que corresponde |
| cliente_id | Referencia | T | Responsable del pago |
| fecha_hora_pago | Fecha/hora | O | Momento del pago |
| importe | Decimal PEN | O | Total o primera cuota acordada |
| medio_pago | Código/enum | O | Medio autorizado por el centro; no asumir integración |
| referencia_operacion | Texto | C | Cuando corresponda al medio |
| verificacion_pago | Resultado | O | Verificado antes de confirmación |
| registrado_por | Referencia a app_users | T | Usuario operador autorizado |
| cuota_numero | Entero | C | Si se pactó pago fraccionado; primera cuota en B07 |
| cuota_importe_pactado | Decimal PEN | C | Condición comercial acordada |
| cuota_vencimiento_pactado | Fecha o número de sesión | C | Solo cuando está establecido en oferta |
| saldo_economico | Decimal | D | Total pactado menos pagos reconocidos |

No almacenar datos de tarjeta ni secretos. No inventar medios adicionales, abonos parciales, adelantamientos ni regla de mora (pendiente #27).

## 6. Operación y trazabilidad

### D11 — Eventos de sesión y consumo (B08)

| Campo | Tipo | Oblig. | Regla |
|---|---|---|---|
| evento_id | Identificador | T | Registro trazable por cambio |
| sesion_id | Referencia | T | Sesión original |
| tipo_evento | Enum lógico | T | Atención, reprogramación, cancelación, inasistencia, ajuste autorizado |
| fecha_hora_evento | Fecha/hora | T | Cuándo se registró |
| estado_anterior / nuevo | Enum | T | Trazabilidad del cambio |
| horario_anterior / nuevo | Intervalo | C | Si se reprograma |
| aviso_fecha_hora | Fecha/hora | C | Para verificar 24 h |
| actor_id | Referencia | T | Operador autorizado |
| consumo_delta / resultado_consumo | Entero / estado | T | Consumo único y reversión trazable si aplica; no doble descuento. En citas compartidas el consumo es por cita (una sesión), no por participante |
| motivo / referencia_sustento | Texto/referencia | C | Según evento y política |

El mecanismo de ledger de consumo o equivalente se define en SPEC; debe poder explicar el saldo y conservar historial. Registrar atención clínica real de manera diferenciada.

### D12 — Recuperación excepcional (B09)

| Campo | Tipo | Oblig. | Regla |
|---|---|---|---|
| recuperacion_id / sesion_original_id | Identificador/referencia | T | Vincular a sesión original, no agregar sesión vendida |
| motivo | Texto | O | Enfermedad, viaje programado u otra fuerza mayor justificada |
| sustento | Referencia/texto | O | Evidencia mínima según política |
| autorizacion | Resultado | O | Excepción autorizada antes de recuperar |
| autoriza_id / fecha | Referencia/fecha-hora | T | Trazabilidad; rol concreto no inventado |
| fecha_hora_nueva | Fecha/hora | C | Si se autoriza y hay disponibilidad |

### D13 — Suspensión y reactivación (B10)

| Campo | Tipo | Oblig. | Regla |
|---|---|---|---|
| evento_suspension_id | Identificador | T | Historial |
| contratacion_id | Referencia | T | Contratación original |
| tipo_evento | Enum lógico | T | Suspensión / reactivación |
| motivo | Texto | O | Motivo justificado en suspensión |
| autorizacion | Resultado | C | Cuando corresponde a excepción |
| fecha_hora_evento | Fecha/hora | T | Momento de registro |
| saldo_sesiones / saldo_economico | Valores derivados | D | Preservar; no descontar ni devolver automáticamente |
| citas_pendientes | Relaciones | T | Reprogramar según disponibilidad al reactivar |

### D14 — Solicitud documentaria (B11)

| Campo | Tipo | Oblig. | Regla |
|---|---|---|---|
| solicitud_id | Identificador | T | Referencia única |
| contratacion_id / servicio_codigo | Referencias | T | Informe evolutivo o constancia pagada |
| motivo | Texto | O | Recuperar desde B02 |
| plazo_pactado | Regla/fecha derivada | C | Conforme al catálogo y días útiles del centro |
| estado_entrega | Enum lógico | T | Seguimiento mínimo de solicitud y entrega (propuesto) |
| fecha_entrega / evidencia | Fecha/hora/referencia | C | Al entregar; no crear cita |

### D15 — Notificación (B06/B07/B08)

| Campo | Tipo | Oblig. | Regla |
|---|---|---|---|
| notificacion_id | Identificador | T | Dedupe/trazabilidad |
| contratacion_id / sesion_id | Referencias | T | Evento que origina aviso |
| tipo | Enum lógico | T | Confirmación o recordatorio/cambio administrativo |
| canal | Enum lógico | T | Correo formal o WhatsApp autorizado; teléfono complementario sin automatización obligatoria |
| destinatario_cliente_id | Referencia | T | Contacto autorizado, no paciente como regla general |
| fecha_hora_programada | Fecha/hora | T | 24 h antes para recordatorio de cita |
| fecha_hora_envio / estado | Fecha/hora/enum | T | Resultado real de envío; no declarar enviado sin evidencia |
| referencia_dedupe | Texto/identificador | T | Propuesta de control ante reintentos y cambio de fecha |

## 7. Relación con datos históricos, sin importar información real

| Fuente / columna observada | Mapeo lógico | Tratamiento |
|---|---|---|
| `matriz.xlsx`, hoja `BASE `: APELLIDOS Y NOMBRES, DNI | D01 | Separar nombres/apellidos con revisión humana cuando no sea inequívoco; DNI texto |
| ESTADO | D01/D06, según significado | No inferir tratamiento vigente solo por etiqueta activa/inactiva |
| PAQUETE, CRONOGRAMA | D06/D08 | Relacionar contratación y sesiones; revisar diferencias de número contratado y fechas |
| FECHA DE CONSULTA | D03 / última atención | No asumir que es fecha de última sesión realmente atendida |
| Hojas de seguimiento individual | D08/D11/D12, pago D10 | Revisar encabezados y notas según reglas; no copiar libremente datos clínicos ni nombres en pruebas |
| Excel comercial, `Servicios` | D04/D05 | Preservar 32 códigos y condiciones aprobadas |

La matriz contiene datos personales y de salud; no se incluye en el paquete. Migración de datos históricos no se ejecutó ni se da por autorizada. No deducir información no presente, por ejemplo fechas de nacimiento o contactos faltantes; resolver calidad de datos y permisos con el centro.

## 8. Pendientes y criterios de integridad

P01: definido para el proceso ordinario de pago de cuotas por DEC-28, 29, 35 y 38 a 44 (`10` §8); siguen pendientes la mora (#27) y el momento de la segunda cuota de los integrales (#28). No agregar reglas de mora ni abonos no pactados. P02 (pendiente): honorarios (no crear tabla de liquidación ni cálculos sin definición). Los parámetros lógicos de soporte no se convierten en campos de formulario adicionales. La revisión de esquema local debe producir matriz `dato lógico | tabla/campo real | tipo/constraint actual | reutilizar/adaptar/crear | evidencia | brecha`. Verificar identidad única, integridad de relaciones, dinero en decimal, no superposición, consumo único, autorizaciones por rol, trazabilidad y preservación de datos históricos. No crear migraciones destructivas ni modificar bases hasta aprobación. Ver `03_Flujos_tecnicos_referencia.md` y `06_Revision_repositorios.md`.
