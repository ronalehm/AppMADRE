# APP MADRE — Consentimiento informado y firma

**Complemento al handoff v0.2 | Revisión 0.1 | 13/12/2026**  
**Trazabilidad:** B06 (negocio y detalle), D09 (diccionario de datos), UI-06 (recepción), CA-16 (aceptación).  
**Estado:** dos borradores documentales editables y propuesta operativa de firma manuscrita. Validar los textos y el procedimiento con el centro antes de utilizarlos con pacientes. No constituye una SPEC aprobada ni autorización de código.

## 1. Fuentes y formatos

Las cuatro fotografías recibidas contienen las dos páginas del consentimiento de adultos y las dos páginas del consentimiento de menores. Se elaboraron los siguientes archivos:

- `MADRE_Consentimiento_Adultos.docx`: paciente adulto, identificación y domicilio, metodología, confidencialidad, condiciones económicas, compromisos, protección de datos, uso de imagen interno, contacto de emergencia opcional, conformidad y firma/huella.
- `MADRE_Consentimiento_Menores.docx`: identificación del menor y padre/madre/apoderado legal, metodología, confidencialidad, condiciones económicas (sección IV, incorporada el 13/12/2026 con el mismo texto del formato de adultos), compromisos, protección de datos, fotografía de identificación interna, autorización institucional de imagen opcional, conformidad y firma/huella del representante.

Ambos incluyen la nueva sección **Comunicaciones y notificaciones** y la vigencia anual o durante el paquete/tratamiento. Se mantienen las autorizaciones de imagen diferenciadas: una para el carnet interno y, solo en el formato de menores, otra opcional para difusión institucional. No confundir con comunicaciones administrativas ni publicidad.

Adaptaciones explícitas: la política de 24 horas y recuperaciones justificadas se armonizó con las decisiones de Discovery (el formato original de menores limitaba la reprogramación sin costo a emergencias de salud y viajes documentados). Se distingue consumo administrativo de atención clínica. Se aclara que un informe puede estar incluido si el servicio integral contratado lo establece expresamente. Se omitió la referencia puntual al Art. 408 del Código Penal que aparece en la foto de menores, pendiente de revisión jurídica; no se verificó su pertinencia ni la suficiencia legal de los formularios. La duración de 40 minutos se conserva según los originales; las duraciones específicas del catálogo no se sustituyen por ese valor.

## 2. Nivel de negocio — B06

**Entrada:** servicio y cita/cronograma aceptados, Cliente/Tutor identificado. **Salida:** consentimiento vigente y aplicable cuando se requiere, preferencias de comunicación registradas, o no formalización de atención que requiera consentimiento. **Actores:** paciente adulto o representante legal del menor, recepcionista; especialista para explicación clínica según corresponda.

1. Verificar si el servicio requiere consentimiento y si existe un documento vigente aplicable al paciente y al alcance contratado.
2. Si no existe o no es aplicable, seleccionar el formato según clasificación del paciente (adulto/niño o adolescente).
3. Identificar al firmante. Adulto: paciente. Menor: padre, madre o apoderado legal autorizado. El pagador no adquiere por ello facultades para consentir.
4. Completar los datos del formato, el alcance de vigencia y las preferencias de comunicación; presentar las condiciones y resolver dudas.
5. Propuesta mínima de firma: imprimir, obtener firma manuscrita y huella como en el original, digitalizar el documento completo y adjuntarlo al registro protegido. Registrar fecha real de firma y alcance de vigencia. No capturar huellas mediante lector ni crear datos biométricos independientes.
6. Continuar con B07 (pago inicial y confirmación) cuando corresponda. Si el consentimiento requerido no se obtiene, no formalizar la atención correspondiente. No crear reservas provisionales ni tiempos de espera.

### Aplicabilidad del consentimiento por servicio

Decisión del responsable (13/12/2026): la duración de 40 minutos que figura en los formatos es correcta y se mantiene. La visita al colegio o institución educativa (60 minutos) **no requiere consentimiento**. Los demás servicios se deben evaluar; la columna «Propuesta» no es una decisión y requiere confirmación del centro.

| Categoría / servicio | Código(s) | ¿Requiere consentimiento? | Estado |
|---|---|---|---|
| Visita al colegio o institución educativa | visitacolegio | No | Confirmado |
| Consulta psicológica | consultamenor, consultaadulto, consultapareja | Sí (atención clínica directa) | Propuesta |
| Psicoterapia | psicoinfantil, psicoadolescente, psicoadulto, psicopareja, psicofamilia | Sí | Propuesta |
| Terapias especializadas | conducta, atencion, emocional, sociales, comunicativas, psicomotriz, grupal | Sí | Propuesta |
| Terapia cognitivo conductual | cognitivomenor, cognitivoadulto | Sí | Propuesta |
| Estimulación | estimulacioncognitiva, estimulacionmotriz, estimulacionlenguaje, estimulacionemocional | Sí | Propuesta |
| Atención online | onlinemenor, onlineadulto, onlinepareja | Sí | Propuesta |
| Evaluación e informe psicológico | integralmenor, integraladulto, integralarea | Sí (incluye sesiones de evaluación) | Propuesta |
| Orientación para padres | orientapadres | Por definir: el atendido es el padre o la madre, no el menor | A confirmar |
| Talleres | taller | Por definir: modalidad grupal, ¿consentimiento individual por participante? | A confirmar |
| Informe evolutivo, constancia | informeevolutivo, constancia | No (servicio documentario sobre una atención ya consentida) | Propuesta |

Pendiente de evaluar: si algún servicio tiene una duración distinta de 40 minutos (el flujo existente menciona 80 minutos para algunos servicios). En ese caso, el formato firmado debe reflejar la duración del servicio contratado o remitir a ella.

No reabrir otros procesos ni modificar los registros maestros del paciente o Cliente/Tutor. El domicilio del adulto y la edad/condición del representante se recogen en el consentimiento, no constituyen nuevos campos obligatorios de registro comercial. Confirmar o actualizar preferencias de comunicación cuando corresponda aunque se reutilice un consentimiento vigente.

## 3. Nivel detallado — B06

```mermaid
flowchart TD
    A((Cliente/Tutor registrado)) --> B{Aplica consentimiento}
    B -->|No| C((B07 Pago))
    B -->|Sí| D{Documento vigente y aplicable}
    D -->|Sí| E[Verificar alcance y preferencias actuales]
    E --> C
    D -->|No| F{Clasificación del paciente}
    F -->|Adulto| G[Formato adulto y paciente como firmante]
    F -->|Menor| H[Formato menor y representante autorizado]
    G --> I[Completar datos del consentimiento]
    H --> I
    I --> J[Registrar vigencia y canales autorizados]
    J --> K[Presentar documento y explicar condiciones]
    K --> L{Aceptación voluntaria}
    L -->|No| M((No formalizar atención que requiere consentimiento))
    L -->|Sí| N[Obtener firma y huella en formato físico]
    N --> O[Adjuntar documento firmado completo]
    O --> P[Registrar fecha de firma y alcance]
    P --> C
```

| Dato | Adulto | Menor |
|---|---|---|
| Nombre y DNI/CE del paciente | Sí | Sí |
| Domicilio | Según formato | No figura |
| Edad del menor | No aplica | Calculada según nacimiento y fecha del documento |
| Identidad y DNI/CE del representante | No aplica | Sí |
| Condición padre/madre/apoderado legal | No aplica | Sí |
| Correo formal y celular | Del Cliente/Tutor autorizado | Del Cliente/Tutor autorizado |
| Autorización de llamadas | Sí/No, voluntaria | Sí/No, voluntaria |
| Autorización de WhatsApp | Sí/No, voluntaria | Sí/No, voluntaria |
| Vigencia | Anual o durante paquete/tratamiento | Igual |
| Contacto de emergencia | Opcional: nombre, parentesco y teléfono | No figura |
| Uso de imagen institucional | No figura | Sí/No, opcional e independiente |
| Ciudad, fecha, DNI/CE, firma y huella | Paciente adulto | Representante legal |

### Comunicaciones

El correo electrónico del Cliente/Tutor autorizado es el medio formal de comunicación administrativa. Las confirmaciones, cronogramas, recordatorios, cambios, pagos y avisos se envían por ese canal. Recordatorio de cita 24 horas antes por correo, y por WhatsApp si está autorizado. Llamadas y WhatsApp son autorizaciones voluntarias independientes; ninguna es requisito para acceder al servicio. El celular y correo siguen siendo obligatorios como datos del Cliente/Tutor. No incorporar contacto al maestro del paciente ni inferir autorización por el hecho de pagar. No enviar información clínica confidencial a terceros no autorizados; las autorizaciones de comunicación no equivalen a publicidad.

## 4. Referencia técnica y diccionario lógico — D09

Complementa los campos de D09 sin imponer tablas físicas, bibliotecas ni arquitectura. Contrastar con el modelo existente en el entorno local de AppMADRE antes de crear migraciones.

| Dato lógico | Tipo conceptual | Condición |
|---|---|---|
| tipo_documento | Adultos / menores | Según clasificación del paciente |
| version_documento | Referencia a plantilla | Conservar versión exacta presentada/firmada |
| paciente_id, alcance / contratacion_id | Referencias | Documento asociado a paciente y alcance contratado |
| firmante_identidad, tipo_firmante | Referencia/enum | Paciente adulto o representante legal |
| firmante_dni_ce, condicion_representante | Texto/enum | Condición solo en menores; conservar dato del documento |
| domicilio_documento | Texto | Adultos según formato, no campo maestro nuevo |
| edad_en_documento | Calculado / valor firmado | Menores; no modificar al cambiar edad posterior |
| ciudad_firma, fecha_firma | Texto / fecha | Datos reales del documento |
| evidencia_firma | Referencia protegida | Digitalización completa del documento firmado; sin plantilla biométrica separada |
| tipo_vigencia, inicio, fin_o_alcance | Enum, fecha, referencia | Anual o paquete/tratamiento; no inventar fecha de fin |
| correo_formal, celular_contacto | Referencia al Cliente/Tutor | Confirmar destinatario autorizado; preservar valores de la evidencia firmada |
| autoriza_llamadas, autoriza_whatsapp | Booleano | Solo verdadero con autorización expresa |
| contacto_emergencia | Datos de documento protegidos | Opcional y solo formato adulto; no sustituye datos comerciales |
| autoriza_imagen_institucional | Booleano | Menores, opcional; no autorizar por defecto |
| estado_vigencia | Derivado | Consultar validez, revocación y alcance |

Mantener evidencia firmada y versión sin sobrescribirlas; si cambia la autorización o el consentimiento, registrar el cambio conforme al procedimiento aprobado. Restringir acceso a documentos, imágenes y contacto de emergencia por permisos. No procesar huella digital ni imponer firma electrónica. No convertir la firma del pagador en autorización clínica. El tratamiento de imagen, huella, datos de menores y confidencialidad requiere revisión del centro conforme a la normativa aplicable.

## 5. Pantalla de referencia — UI-06 y criterios de aceptación

En la etapa final de recepción, después de identificar al Cliente/Tutor, mostrar el consentimiento aplicable y el estado de vigencia. Si es necesario uno nuevo, desplegar el formato correcto, campos propios, canales opcionales, vista previa e impresión y opción de adjuntar documento firmado. Reutilizar datos ya registrados; no pedirlos de nuevo sin necesidad. No añadir una sección de gestión biométrica.

Criterios de aceptación complementarios de CA-16, para aprobación de Product Roadmap:

- Adulto: se presenta formato adulto; firma el paciente, no automáticamente quien paga. Menor: se presenta formato menor; se identifica al representante y se conserva su condición.
- Se puede recuperar un consentimiento vigente que cubre el alcance, sin duplicar documento; si falta o no aplica, se gestiona nuevo.
- Los dos formatos incluyen correo formal, llamadas y WhatsApp opcionales por separado y la notificación de cita 24 horas antes.
- Si no se autoriza WhatsApp ni llamadas, las comunicaciones formales siguen por correo; no se bloquea por ello la atención.
- Se conserva contacto de emergencia voluntario en adultos y autorización de imagen institucional voluntaria en menores.
- El documento completo firmado se asocia con paciente y alcance, fecha, versión, vigencia y firmante autorizado. No se exige captura biométrica adicional ni se comparte evidencia con personas no autorizadas.

**Gate:** los textos son borradores de actualización de los consentimientos originales. Antes de activar este flujo, obtener conformidad del centro y revisión jurídica/ética de los formatos, especialmente las cláusulas de menores, imagen, huella, confidencialidad y devoluciones, y el caso de **paciente adulto cuya atención contrata otra persona**: el paciente firma la sección de comunicaciones, pero el correo y el celular registrados son los del Cliente/Tutor, un tercero que recibiría confirmaciones y cronogramas de su atención psicológica. La revisión debe confirmar si basta la firma actual o si se requiere una autorización expresa del paciente; por ejemplo: «Autorizo que el Cliente/Tutor indicado reciba las comunicaciones administrativas de mi atención (confirmaciones, cronogramas, recordatorios y pagos), sin información clínica: □ Sí □ No». Texto propuesto, no incorporado al formato. P01 (cuotas posteriores) y P02 (honorarios) permanecen fuera de este complemento. Este archivo no modifica el paquete v0.2 ni los repositorios.
