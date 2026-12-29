# APP MADRE | Nivel 3 — Flujos técnicos de referencia

**Versión:** v0.2 · 13/12/2026  
**Estado:** propuesta de comportamiento del sistema, para validar en Orchestrator después de aprobar las historias. No es una SPEC firmada, no fija rutas/API/migraciones definitivas ni autoriza cambios de código.  
**Trazabilidad:** B01–B11 de los niveles 1 y 2; CA-01–21 del handoff base; datos de `04_Diccionario_de_datos.md`.  
**Alineación:** conforme a `10_Decisiones_13-12-2026.md` (DEC-01 a DEC-44); roadmap en `11_Roadmap_incrementos.md` v0.3.

## 1. Base técnica y límites

La inspección de GitHub en `main` de AppMADRE (`a6b6df4a365b2e84a53e951d17e1ecfa00cce0d5`) muestra una base Next.js App Router, autenticación y perfiles, cinco migraciones y módulos account/users. El árbol no contiene las migraciones del dominio MADRE que el Excel describe como existentes en local. Antes de diseñar o ejecutar migraciones, Claude debe comparar el árbol local, rama, commits pendientes, gobierno vigente, esquema/migraciones autorizados y catálogo, sin tocar producción ni exponer secretos. Véase `06_Revision_repositorios.md`.

Se proponen las responsabilidades lógicas de interfaz, validación de servidor, servicio de dominio y persistencia, siguiendo los patrones existentes de la aplicación. La separación concreta, contratos, estados físicos, transacciones, tareas programadas y pruebas se aprueban en la SPEC de cada incremento. No introducir otra capa o librería si las capacidades existentes son suficientes.

## 2. Flujo transversal de sistema

```mermaid
sequenceDiagram
    participant U as Recepción
    participant UI as Interfaz MADRE
    participant D as Servicio de dominio
    participant BD as Persistencia
    participant N as Notificaciones
    U->>UI: Buscar/registrar paciente
    UI->>D: Identificación B01
    D->>BD: Consultar o guardar identidad única
    BD-->>D: Datos y antecedente de registro
    D-->>UI: Paciente y clasificación
    U->>UI: Seleccionar servicio B02
    UI->>D: Validar ruta y datos aplicables
    D->>BD: Consultar catálogo y antecedentes autorizados
    D-->>UI: Habilitado o consulta previa
    U->>UI: Condiciones y programación B03–B04
    UI->>D: Resolver oferta y validar disponibilidad
    D-->>UI: Importe y citas propuestos
    U->>UI: Aceptación y datos Cliente/Tutor B05
    UI->>D: Identidad, contacto y vínculo
    U->>UI: Consentimiento aplicable B06
    UI->>D: Registrar autorización y canales
    U->>UI: Verificación de pago B07
    UI->>D: Solicitar confirmación única
    D->>BD: Revalidar disponibilidad, importe y registrar confirmación consistente
    alt Confirmación exitosa
        BD-->>D: Referencias confirmadas
        D-->>UI: Contratación, pago y agenda confirmados
        D->>N: Solicitar comunicación administrativa autorizada
    else Conflicto o error
        BD-->>D: Resultado no confirmado
        D-->>UI: Mostrar inconsistencia y preservar evidencia de cobro si existe
    end
```

La aplicación no procesa dinero por sí misma en el alcance confirmado. Recepción verifica el cobro por un medio autorizado. No se puede revertir automáticamente un cobro externo con una transacción de BD. Si el dinero se recibió pero no se confirmó la agenda, se conserva la evidencia del cobro, se evita un segundo cobro y se resuelve el conflicto con recepción. No inventar devolución ni reserva provisional.

## 3. Matriz de comportamiento técnico por proceso

Los nombres de operaciones son descriptivos, no endpoints, tablas o firmas aprobadas.

| ID | Entrada/interfaz | Validación y operación de dominio | Persistencia/resultado | Error o alternativa mínima |
|---|---|---|---|---|
| B01 | DNI o CE (DEC-07); nombres, apellidos, nacimiento al crear | Normalizar/buscar DNI o CE; reutilizar identidad, determinar si ya existía antes de iniciar la solicitud; calcular edad/clasificación | Identidad, rol paciente; referencia de atención previa derivada | Datos inválidos o coincidencia: corregir/reutilizar; no crear duplicado |
| B02 | Código de servicio; motivo o campos de 02.1 | Cargar catálogo confirmado, resolver ruta de admisión; consultar tratamiento/última atención real; evaluar indicación/documentación por personal autorizado | Servicio seleccionado, ruta, resultado y evidencia pertinente | Ofrecer consulta previa si terapia no habilitada; no pedir motivo adicional ni requisitos genéricos |
| B03 | Servicio, modalidad, cantidades y oferta | Validar combinación comercial autorizada; aplicar tarifa y descuento por oferta; conservar precio integral fijo y plan pactado | Condiciones acordadas y su versión/referencia | Mostrar inconsistencia comercial, no calcular descuento no autorizado |
| B04 | Fecha/hora, profesional, duración, recurrencia y ajustes | Expandir serie a N sesiones; verificar agenda del profesional y paciente; validar tipo de servicio y cantidad; documentos sin agenda | Propuesta de citas/cronograma o plazo; aún no reservas confirmadas | Ajustar sesión/serie; no generar bloqueos temporizados |
| B05 | DNI o CE del Cliente/Tutor (DEC-07); datos obligatorios | Si coincide con paciente, reutilizar identificación; si es otro, buscar/registrar; completar celular y correo | Identidad, rol comercial y vínculo con contratación | Incompleto: corregir los cinco campos; no atribuir autoridad de representación automáticamente |
| B06 | Consentimiento aplicable; firmante; canales | Verificar documento vigente o registrar nuevo; validar autorización del firmante según corresponda; registrar preferencias | Consentimiento/versiones, vigencia, autorizaciones de canales | Gestionar faltante antes de atención; no exigir autorización de teléfono/WhatsApp |
| B07 | Importe pactado, pago verificado, medio, referencia cuando aplica | Revalidar importes y agenda; operación consistente e idempotente; confirmar solo si cobro inicial verificado y programación válida | Pago, contratación confirmada, citas, saldo económico separado; solicitud documentaria si aplica | Corregir error, preservar evidencia si hubo cobro, impedir duplicidad; el pago inicial no genera deuda; no crear política de mora (#27) |
| B08 | Cita, momento de aviso, resultado o nueva fecha | Verificar estado y transición; comparar aviso con fecha/hora de cita; confirmar disponibilidad nueva; distinguir asistencia real y consumo administrativo | Estado actual, historial, consumo único; última atención clínica derivada; aviso 24 h | Si hay conflicto, no modificar cita; no consumir dos veces; no cargo automático por casos no definidos |
| B09 | Sesión original, motivo, sustento, autorización, nueva fecha | Verificar excepción autorizada; conservar identidad y evidencia; nueva fecha sin conflicto | Registro de recuperación e historial; movimiento de consumo coherente | Denegación conserva situación original; no inventar aprobador ni límite |
| B10 | Contratación, motivo, autorización; reactivación con fechas | Conservar pagos y saldo; impedir atención activa mientras suspendida; al reactivar comprobar disponibilidad | Estado de suspensión, historial y citas pendientes reprogramadas | Sin autorización no suspender; conflicto mantiene estado coherente; no devolución automática |
| B11 | Servicio documentario confirmado, plazo y entrega | No crear cita/consumo; calcular/informar plazo según catálogo y calendario válido del centro | Solicitud y constancia de entrega | No inventar circuito clínico ni criterios de aprobación; no dar por entregado sin evidencia |

## 4. Admisión: evitar reinterpretación del registro previo

```mermaid
flowchart TD
    A[Iniciar B01] --> B[Consultar DNI o CE antes de registrar]
    B --> C{¿Ya existía?}
    C -->|Sí| D[Recuperar paciente y conservar indicador previo]
    C -->|No| E[Crear paciente y conservar indicador nuevo]
    D --> F[Seleccionar servicio]
    E --> F
    F --> G{Ruta terapéutica según servicio}
    G -->|No| H[Guardar motivo]
    G -->|Sí| I[Evaluar lógica 02.1 usando indicador previo]
    I --> J{Indicación válida}
    J -->|Sí| K[Habilitar terapia sin motivo adicional]
    J -->|No| L[Ofrecer consulta previa]
    L -->|Acepta| H
    L -->|No acepta| M[Fin sin contrato]
    H --> N[Contratación]
    K --> N
```

El registro nuevo de B01 no convierte a la persona en paciente previamente atendido. No deducir `tratamiento vigente` por la mera existencia de una ficha o por un saldo de dinero. Resolver cómo se verifica la indicación con las fuentes reales disponibles. No diagnosticar con automatización. Para opciones de pareja/familia/grupo, preservar los códigos y reglas ya establecidos; no modelar participantes con datos ficticios ni extender el alcance por inferencia.

## 5. Programación y confirmación (B03–B07)

```mermaid
flowchart TD
    A[Oferta pactada] --> B{Alcance}
    B -->|Una cita o visita| C[Elegir fecha profesional y duración]
    B -->|Varias sesiones| D[Expandir recurrencia o fechas específicas]
    B -->|Documento| E[Informar plazo sin cita]
    C --> F[Validar disponibilidad]
    D --> F
    F --> G{Cantidad y horarios válidos}
    G -->|No| H[Ajustar fechas o profesionales]
    H --> F
    G -->|Sí| I[Presentar condiciones]
    E --> I
    I --> J{Aceptación}
    J -->|Cambios| A
    J -->|No| X[Fin sin confirmar]
    J -->|Sí| K[Cliente y consentimiento aplicable]
    K --> L[Verificar pago total o primera cuota]
    L --> M{Pago verificado}
    M -->|No| X
    M -->|Sí| N[Revalidar agenda y condiciones pactadas]
    N --> O{Operación consistente}
    O -->|No| P[Resolver conflicto sin repetir cobro]
    O -->|Sí| Q[Guardar pago y contratación confirmada]
    Q --> R[Guardar citas o solicitud]
    R --> S[Comunicar confirmación]
```

**Controles propuestos para SPEC:**

- Operar con fechas/horas inequívocas, zona de negocio `America/Lima`, duración positiva e intervalos sin solapamiento (propuesta técnica). El alcance de duraciones y modalidad se obtiene del servicio, no de un valor universal.
- Verificar ausencia de superposición al generar y nuevamente al confirmar, inclusive ante dos recepciones concurrentes. El mecanismo de exclusión debe cubrir al paciente y al profesional, no solo una consulta previa en cliente.
- Una serie de N citas debe generar exactamente N sesiones contratadas. Permitir ajuste individual sin modificar las demás. Las fechas reales no dependen de recalcular recurrencia después de la confirmación.
- La confirmación debe ser consistente: no dejar un contrato confirmado sin pago reconocido ni con agenda incompleta. Repetir el mismo intento no debe registrar dos pagos ni dos contratos. La propuesta anterior no autoriza guardar tarjetas, credenciales ni integrar una pasarela.
- Importe y oferta pactados son históricos; una edición del catálogo no altera una contratación existente. Usar precisión decimal adecuada para moneda; no sumar con flotantes sin control.
- Una notificación fallida no transforma un pago verificado en no pagado. Registrar su resultado; mecanismo de reintento técnico sujeto a aprobación y sin bombardear al destinatario. No exponer información clínica en el mensaje.

## 6. Estado y consumo de citas (B08–B10)

```mermaid
stateDiagram-v2
    [*] --> Confirmada
    Confirmada --> Atendida: Atención real
    Confirmada --> Confirmada: Reprogramación oportuna con historial
    Confirmada --> Cancelada: Aviso oportuno sin consumo
    Confirmada --> NoAsistio: Inasistencia o aviso tardío
    NoAsistio --> Confirmada: Recuperación excepcional autorizada
    Confirmada --> Suspendida: Contratación suspendida
    Suspendida --> Confirmada: Reactivación y nueva fecha
```

La figura representa transiciones lógicas, no valores definitivos de un enum ni obligación de almacenar suspensión como estado de cada cita. En recuperación de una sesión ya consumida, la política mínima exige conservar la incidencia original y no descontar otra sesión adicional; el mecanismo exacto puede ser reverso/ajuste trazable o consumo único asociado a la sesión original. Orchestrator debe elegir una representación coherente y probarla. Cancelación oportuna no elimina el derecho a la sesión. No convertir inasistencia en atención clínica.

```mermaid
sequenceDiagram
    participant R as Recepción
    participant D as Dominio de agenda
    participant P as Persistencia
    R->>D: Resultado o solicitud de cambio
    D->>P: Leer cita, historial y saldo
    D->>D: Evaluar 24 h, estado y autorización aplicable
    alt Cambio permitido
        D->>P: Guardar cambio e historial; ajustar consumo una sola vez
        P-->>D: Resultado coherente
        D-->>R: Agenda y saldo actualizados
    else Conflicto o estado no permitido
        D-->>R: Informar y no aplicar cambio inválido
    end
```

## 7. Recordatorios y datos personales

- Para cada cita vigente y elegible, programar recordatorio 24 horas antes. Consultar fecha/hora actuales, consentimiento/canales vigentes y estado de cita antes de enviar. Cambios/cancelaciones deben invalidar avisos obsoletos; correo formal y WhatsApp solo si autorizado. La llamada opcional no implica automatizar telefonía.
- Proponer una clave de deduplicación por cita, revisión de programación, tipo de aviso y canal. Evitar duplicados y conservar estado de envío. No inventar decisiones sobre notificación tardía por caída de servicio o citas creadas con menos de 24 h: resolver técnicamente con el responsable.
- Autorización real en servidor por operación; ocultar opciones de UI no es suficiente. Limitar acceso a documentos/antecedentes de salud, auditar cambios sensibles y no imprimir nombres, DNI, diagnósticos o credenciales en logs. No copiar datos reales a ambientes de prueba. Las políticas de acceso y retención se revisan antes de implementar; no se asignan permisos de negocio no aprobados.

## 8. Verificación mínima antes de pasar a UAT

| Prueba propuesta | Resultado verificable | Referencia |
|---|---|---|
| Buscar DNI o CE existente y crear paciente nuevo | Identidad sin duplicidad; registro previo correcto; no pedir contactos del paciente | B01 |
| Servicio directo y cada rama 02.1 | Campos correspondientes; consulta previa ante no habilitación; sin motivo redundante | B02 |
| Cambiar oferta/catálogo | Importe pactado preservado; integrales sin descuento por paquete | B03 |
| Recurrencia semanal, personalizada, edición individual | N sesiones, cada fecha/profesional correctos; sin colisión | B04 |
| Dos recepciones intentan confirmar la misma agenda | No se confirman horarios incompatibles ni se duplica cobro | B04/B07 |
| Cliente coincide/difiere del paciente | Cinco campos comerciales obligatorios; no duplicación de persona | B05 |
| Canal WhatsApp no autorizado; menor con firmante válido | Correo formal, sin envío no autorizado; consentimiento según caso | B06 |
| Reintentar confirmación tras fallo | No duplicar pago/contrato; preservar evidencia y mostrar estado real | B07 |
| Atención/no-show/reprogramación/cancelación en límite de 24 h | Consumo y última atención clínica diferenciados; historial correcto | B08 |
| Recuperación de sesión previamente consumida | No doble consumo; evidencia original intacta | B09 |
| Suspender/reactivar | Saldo, pagos e historial conservados | B10 |
| Informe/constancia | Plazo conforme al catálogo, ninguna cita generada | B11 |

**P01 definido y P02 fuera:** el saldo inicial y las cuotas pactadas pueden representarse. El cobro de cuotas por sesión y el bloqueo de «Asistió» con la cuota de esa sesión pendiente cuando sea exigible forman parte del alcance (DEC-28, 29, 35). Siguen fuera los abonos no pactados, la mora (#27) y P02 (remuneración/liquidación) sin sus reglas. Estos controles técnicos son hipótesis de implementación para la SPEC, no nuevas condiciones del negocio.
