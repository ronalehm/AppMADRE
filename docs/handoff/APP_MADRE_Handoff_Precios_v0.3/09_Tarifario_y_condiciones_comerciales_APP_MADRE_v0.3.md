# APP MADRE — Handoff de tarifario y condiciones comerciales

**Versión:** v0.3 (complemento comercial del handoff v0.2)  
**Fecha:** 13/12/2026  
**Destino:** Product Roadmap / Orchestrator / Claude Code  
**Estado:** catálogo, tarifas base y condiciones expresamente suministradas confirmados por el usuario; excepciones de aplicación no documentadas permanecen abiertas.  
**Moneda:** PEN (S/). Todos los montos se muestran con dos decimales.  
**Alineación:** conforme a `10_Decisiones_13-12-2026.md` (DEC-01 a DEC-44); roadmap en `11_Roadmap_incrementos.md` v0.3.

## 0. Propósito, alcance y relación con el handoff anterior

Este anexo establece la referencia comercial que utilizará APP MADRE al seleccionar servicios, calcular importes, presentar paquetes/promociones, programar sesiones y registrar el pago inicial. No introduce nuevas categorías ni sustituye los flujos de admisión, programación, consentimiento, asistencia o suspensión ya definidos.

- Conservar las 8 categorías y 32 códigos del Excel aprobado (26 opciones por sesión y 6 servicios integrales).
- Usar los precios, descuentos y cuotas de las fuentes F01–F08. Los descuentos generales y las ofertas específicas son condiciones distintas; no eliminar una por existir otra.
- Mantener el flujo continuo: paciente → servicio/admisión → condiciones comerciales → cita/cronograma o plazo → aceptación → Cliente/Tutor y consentimiento aplicable → pago → confirmación.
- Trazabilidad con v0.2: B02 (selección/admisión), B03 (condiciones), B04 (programación), B05–B07 (Cliente/Tutor, consentimiento, pago y confirmación); D04 (catálogo), D05 (oferta), D06 (contratación), D10 (pago); UI-03/04/05/07/08 y UI-18 (catálogo/condiciones), UI-13 (consulta de contratación), UI-17 (servicios documentarios).
- P01 (operación de pagos de cuotas posteriores): definido para el proceso ordinario de pago de cuotas por DEC-28, 29, 35 y 38 a 44 (`10` §8); siguen pendientes la mora (#27) y el momento de la segunda cuota de los integrales (#28). P02 (liquidación de honorarios) queda pendiente. Registrar las condiciones pactadas NO autoriza implementar abonos no pactados, reglas de mora ni liquidaciones.
- Los códigos son los del Excel; no se presupone que `demo-catalog.ts` o `0010_madre_reception_catalog.sql` existan en el checkout actual. No se ha consultado Neon ni verificado vigencia real de ofertas en producción. Este anexo no autoriza migraciones ni cambios de código.

## 1. Fuentes incluidas y prioridad de interpretación

Los archivos incluidos son copias de las fuentes entregadas. Las referencias F01–F08 son identificadores documentales, no códigos de servicio u oferta en la base de datos.

| ID | Archivo (en `fuentes/`) | Evidencia |
|---|---|---|
| F01 | [MADRE - ORDEN DE LAS CATEGORIAS Y PRECIOSs.xlsx](fuentes/MADRE%20-%20ORDEN%20DE%20LAS%20CATEGORIAS%20Y%20PRECIOSs.xlsx) | Hoja Servicios, filas 7–38: categorías, opciones, códigos, tarifa y alcance. Guia de registro, filas 35–49: escala y servicios integrales. |
| F02 | [Cuadro_Servicios_Centro_Psicologico_MADRE (1).docx](fuentes/Cuadro_Servicios_Centro_Psicologico_MADRE%20(1).docx) | Tablas 1 a 3: tarifas individuales, escala general y condiciones integrales. |
| F03 | [F03_Tarifario_manuscrito_individual_y_paquetes.webp](fuentes/F03_Tarifario_manuscrito_individual_y_paquetes.webp) | 26 opciones de tarifa plana; descuentos 4, 8, 12 y 24 sesiones. |
| F04 | [F04_Tarifario_manuscrito_servicios_integrales.webp](fuentes/F04_Tarifario_manuscrito_servicios_integrales.webp) | 6 servicios integrales, alcance, precios y condiciones. |
| F05 | [F05_Promocion_navideña.webp](fuentes/F05_Promocion_navideña.webp) | Noviembre y diciembre; 12 sesiones S/480 y 24 sesiones S/792. |
| F06 | [F06_Nuestras_consultas.webp](fuentes/F06_Nuestras_consultas.webp) | Consulta niños S/50, adultos S/60, pareja S/70; 12 sesiones -5%, 24 -10%. |
| F07 | [F07_Paquetes_tarifa_60.webp](fuentes/F07_Paquetes_tarifa_60.webp) | 12 y 24 sesiones, precios finales y cuotas. |
| F08 | [F08_Paquetes_acompañamiento_tarifa_50.webp](fuentes/F08_Paquetes_acompañamiento_tarifa_50.webp) | 1, 12 y 24 sesiones, precios finales y cuotas. |
**Interpretación:** F01 aporta los códigos y la organización de catálogo; F02–F04 respaldan los precios base y escala regular; F05–F08 respaldan las condiciones comerciales particulares. El usuario confirmó el material enviado. Los nombres de archivos citados en F01 sobre el aplicativo histórico no son evidencia de su existencia actual. La guía de registro del Excel se utiliza aquí únicamente para catálogo y precios: la secuencia operativa vigente es la del handoff v0.2 y las decisiones posteriores del usuario.

### Control de alcance

| Categoría | Opciones |
|---|---:|
| Consulta psicológica | 3 |
| Psicoterapia | 5 |
| Terapias especializadas | 7 |
| Terapia cognitivo conductual | 2 |
| Estimulación | 4 |
| Atención online | 3 |
| Otros servicios | 2 |
| Servicios integrales | 6 |
| **Total** | **32** |

## 2. Catálogo de servicios por sesión (26 opciones)

Cada fila identifica una opción comercial, no un grupo de edad nuevo para el paciente. Pareja y familia son opciones de servicio. Atención online conserva su modalidad virtual. Las tarifas por sesión que se listan aquí son las de F01/F02/F03.

| N.º | Categoría | Servicio | Código original | Tarifa por sesión (S/) |
|---:|---|---|---|---:|
| 1 | Consulta psicológica | Niños y adolescentes | `consultamenor` | 50.00 |
| 2 | Consulta psicológica | Adultos | `consultaadulto` | 60.00 |
| 3 | Consulta psicológica | Pareja | `consultapareja` | 70.00 |
| 4 | Psicoterapia | Infantil | `psicoinfantil` | 50.00 |
| 5 | Psicoterapia | Adolescentes | `psicoadolescente` | 50.00 |
| 6 | Psicoterapia | Adultos | `psicoadulto` | 60.00 |
| 7 | Psicoterapia | Pareja | `psicopareja` | 70.00 |
| 8 | Psicoterapia | Familia | `psicofamilia` | 80.00 |
| 9 | Terapias especializadas | Conducta | `conducta` | 50.00 |
| 10 | Terapias especializadas | Atención y concentración | `atencion` | 50.00 |
| 11 | Terapias especializadas | Emocional | `emocional` | 50.00 |
| 12 | Terapias especializadas | Habilidades sociales | `sociales` | 50.00 |
| 13 | Terapias especializadas | Habilidades comunicativas | `comunicativas` | 50.00 |
| 14 | Terapias especializadas | Psicomotriz | `psicomotriz` | 50.00 |
| 15 | Terapias especializadas | Grupal | `grupal` | 50.00 |
| 16 | Terapia cognitivo conductual | Niños y adolescentes | `cognitivomenor` | 50.00 |
| 17 | Terapia cognitivo conductual | Adultos | `cognitivoadulto` | 60.00 |
| 18 | Estimulación | Cognitiva | `estimulacioncognitiva` | 40.00 |
| 19 | Estimulación | Psicomotriz | `estimulacionmotriz` | 40.00 |
| 20 | Estimulación | De lenguaje | `estimulacionlenguaje` | 40.00 |
| 21 | Estimulación | Socioemocional y afectiva | `estimulacionemocional` | 40.00 |
| 22 | Atención online | Niños y adolescentes | `onlinemenor` | 40.00 |
| 23 | Atención online | Adultos | `onlineadulto` | 50.00 |
| 24 | Atención online | Pareja | `onlinepareja` | 60.00 |
| 25 | Otros servicios | Orientación para padres | `orientapadres` | 60.00 |
| 26 | Otros servicios | Talleres | `taller` | 40.00 |
Orientación vocacional fue mencionada en los flujos, pero no tiene código ni tarifa en las 32 opciones remitidas: no asignar precio ni agregarla al catálogo comercial por inferencia. No confundir psicomotriz con estimulación psicomotriz: son códigos distintos y tienen tarifas de S/50 y S/40 respectivamente.

## 3. Escala de paquetes regulares

La nota manuscrita F03 indica que las opciones anteriores pueden ofrecerse por tarifa plana por sesión o en paquetes; el cuadro y la guía del Excel confirman esta escala (F01/F02).

| Cantidad contratada | Descuento general | Factor de precio final |
|---:|---:|---:|
| 1 (sesión individual) | 0% | 100% |
| 4 | 5% | 95% |
| 8 | 10% | 90% |
| 12 | 15% | 85% |
| 24 | 18% | 82% |

### 3.1 Cálculo del paquete regular de un mismo servicio

- Importe regular = cantidad de sesiones × tarifa por sesión.
- Descuento en soles = importe regular × porcentaje aplicable / 100.
- Total = importe regular − descuento en soles.
- Importe efectivo por sesión = total / cantidad (referencial; no cambia la tarifa base).
- La escala general es la referencia cuando se contrata un paquete regular de la misma tarifa, sin una condición especial elegida, siempre que corresponda al servicio. No extrapolar porcentajes a cantidades no listadas ni reemplazar el precio pactado de una oferta especial.
- Los documentos no establecen un fraccionamiento general para estos paquetes; no asignar número de cuotas ni vencimientos ficticios.
- **Control de cálculo propuesto:** operar con importes decimales en PEN y redondear al céntimo; conservar la suma exacta de cuotas cuando exista. Los ejemplos de este anexo son cálculos exactos a dos decimales.

### 3.2 Matriz de precios por tarifa base

Todos los valores son importes totales en soles, calculados a partir de F01–F03; no son tarifas nuevas.

| Base (1 sesión) | 4 (-5%) | 8 (-10%) | 12 (-15%) | 24 (-18%) |
|---:|---:|---:|---:|---:|
| 40.00 | 152.00 | 288.00 | 408.00 | 787.20 |
| 50.00 | 190.00 | 360.00 | 510.00 | 984.00 |
| 60.00 | 228.00 | 432.00 | 612.00 | 1,180.80 |
| 70.00 | 266.00 | 504.00 | 714.00 | 1,377.60 |
| 80.00 | 304.00 | 576.00 | 816.00 | 1,574.40 |
### 3.3 Matriz completa por servicio/código

Importes calculados para paquete regular, no sustituyen una oferta especial. Las condiciones de servicio deben respetarse.

| Código | Servicio (categoría) | 1 sesión | 4 sesiones | 8 sesiones | 12 sesiones | 24 sesiones |
|---|---|---:|---:|---:|---:|---:|
| `consultamenor` | Niños y adolescentes (Consulta psicológica) | 50.00 | 190.00 | 360.00 | 510.00 | 984.00 |
| `consultaadulto` | Adultos (Consulta psicológica) | 60.00 | 228.00 | 432.00 | 612.00 | 1,180.80 |
| `consultapareja` | Pareja (Consulta psicológica) | 70.00 | 266.00 | 504.00 | 714.00 | 1,377.60 |
| `psicoinfantil` | Infantil (Psicoterapia) | 50.00 | 190.00 | 360.00 | 510.00 | 984.00 |
| `psicoadolescente` | Adolescentes (Psicoterapia) | 50.00 | 190.00 | 360.00 | 510.00 | 984.00 |
| `psicoadulto` | Adultos (Psicoterapia) | 60.00 | 228.00 | 432.00 | 612.00 | 1,180.80 |
| `psicopareja` | Pareja (Psicoterapia) | 70.00 | 266.00 | 504.00 | 714.00 | 1,377.60 |
| `psicofamilia` | Familia (Psicoterapia) | 80.00 | 304.00 | 576.00 | 816.00 | 1,574.40 |
| `conducta` | Conducta (Terapias especializadas) | 50.00 | 190.00 | 360.00 | 510.00 | 984.00 |
| `atencion` | Atención y concentración (Terapias especializadas) | 50.00 | 190.00 | 360.00 | 510.00 | 984.00 |
| `emocional` | Emocional (Terapias especializadas) | 50.00 | 190.00 | 360.00 | 510.00 | 984.00 |
| `sociales` | Habilidades sociales (Terapias especializadas) | 50.00 | 190.00 | 360.00 | 510.00 | 984.00 |
| `comunicativas` | Habilidades comunicativas (Terapias especializadas) | 50.00 | 190.00 | 360.00 | 510.00 | 984.00 |
| `psicomotriz` | Psicomotriz (Terapias especializadas) | 50.00 | 190.00 | 360.00 | 510.00 | 984.00 |
| `grupal` | Grupal (Terapias especializadas) | 50.00 | 190.00 | 360.00 | 510.00 | 984.00 |
| `cognitivomenor` | Niños y adolescentes (Terapia cognitivo conductual) | 50.00 | 190.00 | 360.00 | 510.00 | 984.00 |
| `cognitivoadulto` | Adultos (Terapia cognitivo conductual) | 60.00 | 228.00 | 432.00 | 612.00 | 1,180.80 |
| `estimulacioncognitiva` | Cognitiva (Estimulación) | 40.00 | 152.00 | 288.00 | 408.00 | 787.20 |
| `estimulacionmotriz` | Psicomotriz (Estimulación) | 40.00 | 152.00 | 288.00 | 408.00 | 787.20 |
| `estimulacionlenguaje` | De lenguaje (Estimulación) | 40.00 | 152.00 | 288.00 | 408.00 | 787.20 |
| `estimulacionemocional` | Socioemocional y afectiva (Estimulación) | 40.00 | 152.00 | 288.00 | 408.00 | 787.20 |
| `onlinemenor` | Niños y adolescentes (Atención online) | 40.00 | 152.00 | 288.00 | 408.00 | 787.20 |
| `onlineadulto` | Adultos (Atención online) | 50.00 | 190.00 | 360.00 | 510.00 | 984.00 |
| `onlinepareja` | Pareja (Atención online) | 60.00 | 228.00 | 432.00 | 612.00 | 1,180.80 |
| `orientapadres` | Orientación para padres (Otros servicios) | 60.00 | 228.00 | 432.00 | 612.00 | 1,180.80 |
| `taller` | Talleres (Otros servicios) | 40.00 | 152.00 | 288.00 | 408.00 | 787.20 |
## 4. Ofertas especiales: mantener cada condición separada

Las siguientes familias corresponden a los volantes proporcionados. No significan que todos los servicios con la misma tarifa puedan comprar automáticamente la misma oferta. El catálogo podrá distinguir ofertas por servicio y condición comercial, según lo ya acordado. Los identificadores OF-01 a OF-04 que siguen son referencias de este documento; no se imponen como IDs físicos.

### OF-01 — Nuestras consultas (F06)

El volante publica las tres tarifas individuales y los descuentos especiales 5% por 12 sesiones, 10% por 24 sesiones. Los totales por categoría se derivan aritméticamente de esos porcentajes (no figuran impresos como importes en el volante).

| Servicio / código | Individual | Regular 12 sin descuento | Ahorro 5% | Total 12 | Regular 24 sin descuento | Ahorro 10% | Total 24 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Niños y adolescentes (`consultamenor`) | 50.00 | 600.00 | 30.00 | 570.00 | 1,200.00 | 120.00 | 1,080.00 |
| Adultos (`consultaadulto`) | 60.00 | 720.00 | 36.00 | 684.00 | 1,440.00 | 144.00 | 1,296.00 |
| Pareja (`consultapareja`) | 70.00 | 840.00 | 42.00 | 798.00 | 1,680.00 | 168.00 | 1,512.00 |
- Fuente: F06, sección «Descuentos Especiales».
- Cuotas y fechas de vigencia: no indicadas en este volante. No transferir automáticamente las cuotas de OF-02 aunque su importe coincida con consulta de adultos.

### OF-02 — Paquetes con tarifa base S/60 (F07)

La imagen dice «Por sesión S/. 60.00 - previo pago». Los precios finales y el fraccionamiento están expresamente establecidos.

| Sesiones | Base sin descuento | Descuento | Ahorro | Total | Precio efectivo por sesión |
|---:|---:|---:|---:|---:|---:|
| 12 | 720.00 | 5% | 36.00 | **684.00** | 57.00 |
| 24 | 1,440.00 | 10% | 144.00 | **1,296.00** | 54.00 |

**Condiciones de pago:**

| Paquete | Cuota | Importe (S/) | Momento pactado | Saldo luego de la cuota (S/) |
|---|---:|---:|---|---:|
| 12 | 1 | 342.00 | Al inicio | 342.00 |
| 12 | 2 | 342.00 | 5.ª sesión | 0.00 |
| 24 | 1 | 648.00 | Al inicio | 648.00 |
| 24 | 2 | 324.00 | 9.ª sesión | 324.00 |
| 24 | 3 | 324.00 | 18.ª sesión | 0.00 |

Aplicabilidad: el volante no enumera códigos de servicio, ni vigencia. No aplicar a todos los servicios de S/60 solo por coincidir la tarifa. Los momentos son los establecidos en el volante; la gestión posterior de la cuota se rige por DEC-28, 29, 35 y 41.

### OF-03 — Paquetes de acompañamiento, tarifa base S/50 (F08)

| Sesiones | Base sin descuento | Descuento | Ahorro | Total | Precio efectivo por sesión |
|---:|---:|---:|---:|---:|---:|
| 1 | 50.00 | 0% | 0.00 | **50.00** | 50.00 |
| 12 | 600.00 | 10% | 60.00 | **540.00** | 45.00 |
| 24 | 1,200.00 | 15% | 180.00 | **1,020.00** | 42.50 |

**Condiciones de pago:**

| Paquete | Cuota | Importe (S/) | Momento pactado | Saldo luego de la cuota (S/) |
|---|---:|---:|---|---:|
| 12 | 1 | 270.00 | Al inicio | 270.00 |
| 12 | 2 | 270.00 | 5.ª sesión | 0.00 |
| 24 | 1 | 340.00 | Al inicio | 680.00 |
| 24 | 2 | 340.00 | 7.ª sesión | 340.00 |
| 24 | 3 | 340.00 | 14.ª sesión | 0.00 |

Aplicabilidad: acompañamiento según la oferta del centro. El volante muestra una sesión de S/50 y no enumera códigos específicos, ni vigencia. No universalizar a todos los servicios de S/50. Una combinación de terapias de S/50 conserva el precio OF-03 solo si está comprendida en la oferta y responde a la indicación clínica; no autoriza mezclar libremente servicios ni cambiar tarifas.

### OF-04 — Promoción navideña (F05)

| Sesiones | Precio final publicado | Precio efectivo por sesión | Ahorro vs S/50 por sesión* | Descuento equivalente* |
|---:|---:|---:|---:|---:|
| 12 | **480.00** | 40.00 | 120.00 | 20% |
| 24 | **792.00** | 33.00 | 408.00 | 34% |

- Vigencia textual: noviembre y diciembre. El volante no indica año ni fechas exactas: no habilitarla automáticamente cada año ni inventar fechas de configuración.
- Mensaje dirigido al bienestar de los niños. Códigos/servicios elegibles exactos: no enumerados; respetar la aplicabilidad autorizada por el centro.
- *Ahorros y porcentajes equivalentes calculados tomando como referencia la tarifa de S/50 de acompañamiento. La promoción publica precios fijos, no esos porcentajes: su valor de referencia es el total publicado.*
- No se especifican cuotas, fechas de pago posteriores ni fraccionamiento. No usar cuotas de OF-02/OF-03 por analogía.

### 4.5 Resumen de opciones que no se deben confundir

| Condición comercial | Tarifa de referencia | 12 sesiones | 24 sesiones | Regla |
|---|---:|---:|---:|---|
| General (F01/F03) | 50.00 | 510.00 | 984.00 | 15% / 18% |
| General (F01/F03) | 60.00 | 612.00 | 1,180.80 | 15% / 18% |
| OF-01 Consultas, niños/adolescentes | 50.00 | 570.00 | 1,080.00 | 5% / 10%; cuotas no descritas |
| OF-01 Consultas, adultos | 60.00 | 684.00 | 1,296.00 | 5% / 10%; cuotas no descritas |
| OF-01 Consultas, pareja | 70.00 | 798.00 | 1,512.00 | 5% / 10%; cuotas no descritas |
| OF-02 Tarifa S/60 | 60.00 | 684.00 | 1,296.00 | 5% / 10%; cuotas propias |
| OF-03 Acompañamiento | 50.00 | 540.00 | 1,020.00 | 10% / 15%; cuotas propias |
| OF-04 Navidad | 50.00* | 480.00 | 792.00 | Totales fijos; cuotas no descritas |

**No corregir las diferencias de precios:** representan condiciones comerciales distintas. Una oferta denominada especial puede tener un descuento inferior al de la escala regular. No seleccionar automáticamente el mayor descuento, el menor precio o la suma de descuentos. La prioridad entre condiciones simultáneamente elegibles no se ha definido; la opción aplicable debe quedar identificada en la contratación. Se propone que recepción seleccione la condición autorizada y aceptada por el cliente, sin descuentos manuales adicionales.

## 5. Servicios integrales (6 opciones; no son paquetes)

Fuente F01 (filas 33–38), F02 (tabla 3) y F04. El importe es total por el servicio completo, no por cada sesión. No se aplica la escala de descuentos por volumen.
| N.º | Servicio exacto | Código original | Precio total (S/) | Alcance y programación | Condiciones |
|---:|---|---|---:|---|---|
| 27 | Evaluación e informe psicológico para niños y adolescentes | `integralmenor` | 500.00 | 6 sesiones; cronograma completo | Dos partes 50% / 50%: S/250.00 + S/250.00. Vencimiento de segunda parte no indicado. |
| 28 | Evaluación e informe psicológico para adultos | `integraladulto` | 500.00 | 5 sesiones; cronograma completo | Dos partes 50% / 50%: S/250.00 + S/250.00. Vencimiento de segunda parte no indicado. |
| 29 | Evaluación e informe psicológico por un área | `integralarea` | 250.00 | 3 sesiones; cronograma completo | Precio fijo; fraccionamiento no especificado. |
| 30 | Informe evolutivo | `informeevolutivo` | 350.00 | Documento; sin cita | Entrega en 3 días hábiles posteriores al pago. |
| 31 | Constancia de asistencia psicológica | `constancia` | 50.00 | Documento; sin cita | Entrega al siguiente día útil. |
| 32 | Visita al colegio o institución educativa | `visitacolegio` | 70.00 | Una visita; 60 minutos | Observación al menor y conversación con autoridades del colegio; sin fraccionamiento indicado. |
No facturar un precio por sesión de S/500 o S/250, no multiplicar el precio integral por 6, 5 o 3, y no vender esas evaluaciones como paquetes de 4/8/12/24. El informe incluido en el servicio integral no se cobra nuevamente como informe evolutivo. Informe evolutivo y constancia no generan cita ni consumo. La visita se programa como una cita/visita de una hora; no requiere cronograma de múltiples sesiones.

## 6. Flujo comercial de negocio (B03–B07)

```mermaid
flowchart TD
    A((Servicio habilitado en B02)) --> B[Seleccionar modalidad permitida]
    B -->|Sesion individual| C[Recuperar tarifa por sesion]
    B -->|Paquete| D[Seleccionar cantidad y condicion comercial autorizada]
    B -->|Integral o documento| E[Recuperar precio total y alcance fijo]
    D --> F[Calcular total regular o recuperar precio promocional]
    C --> G[Presentar precio y condiciones de pago]
    F --> G
    E --> G
    G --> H{Tipo de programacion}
    H -->|Una cita o visita| I[Programar fecha y horario]
    H -->|Varias sesiones| J[Programar cronograma completo tipo Teams]
    H -->|Documento| K[Informar plazo de entrega]
    I --> L{Cliente acepta precio y programacion}
    J --> L
    K --> L
    L -->|Cambios| B
    L -->|No acepta| M((Fin sin contratacion))
    L -->|Si| N[Registrar Cliente o Tutor]
    N --> O[Gestionar consentimiento aplicable]
    O --> P[Cobrar importe total o cuota inicial pactada]
    P --> Q{Pago verificado}
    Q -->|No| R{Corregir pago en el mismo acto}
    R -->|Si| P
    R -->|No| M
    Q -->|Si| S[Registrar pago y confirmar contratacion]
    S --> T((Entregar confirmacion y cronograma o plazo))
```

El flujo no incorpora reservas provisionales ni espera de pago en la contratación: el cliente acepta el cronograma y paga en el mismo proceso la primera cuota o el pago único; las cuotas posteriores se pagan antes de la sesión asociada (DEC-26, 28, 29). El resultado negativo de verificación permite corregir en el mismo acto o terminar sin confirmación; no convierte la contratación en una reserva pendiente.

### 6.1 Comportamiento funcional mínimo en recepción

| Paso | Qué hace la recepcionista / sistema | Resultado esperado |
|---|---|---|
| 1 | Selecciona categoría y código de servicio admitido. | Tarifa y alcance correctos. |
| 2 | Selecciona modalidad de contratación y cantidad según servicio. | Individual, paquete o integral; documentos/visita con alcance propio. |
| 3 | Consulta condiciones comerciales autorizadas; selecciona la aplicable cuando corresponde. | Identificar regular o una oferta específica, sin mezclar descuentos. |
| 4 | Presenta precio base, cantidad, descuento (si aplica), total y forma de pago; en ofertas fijas mostrar el total publicado. | Cliente conoce importe y cuotas pactadas. |
| 5 | Programa cita, cronograma completo o informa plazo de entrega. | Cantidad programada = contratada para paquetes/integrales con sesiones. |
| 6 | Cliente acepta precio, condiciones y programación. | Conformidad previa a registro del Cliente/Tutor y pago. |
| 7 | Registrar o recuperar Cliente/Tutor y gestionar consentimiento aplicable. | Sin duplicar identificación si es paciente; respetar firmante y canales autorizados. |
| 8 | Solicitar y verificar importe de pago único o primera cuota pactada. | Pago efectivamente verificado. |
| 9 | Confirmar contratación con precio, detalle y condiciones históricas; registrar pago. | Citas/cronograma confirmados o solicitud documentaria; saldo correcto. |
| 10 | Entregar confirmación y condiciones pactadas. | Correo formal; WhatsApp/llamadas según autorización, conforme a B06. |

### 6.2 Casos de selección comercial

| Caso | Comportamiento |
|---|---|
| Sesión individual de consulta adultos | 60.00; una cita. |
| 12 sesiones regulares de emocional, tarifa 50 | 600.00 − 90.00 = 510.00; cronograma de 12; no inventar cuotas. |
| 24 sesiones regulares de tarifa 60 | 1,440.00 − 259.20 = 1,180.80. |
| 12 sesiones con OF-02 autorizada | 684.00; pago inicial 342.00; saldo 342.00; conservar cuota 5.ª. |
| 24 sesiones con OF-03 autorizada | 1,020.00; pago inicial 340.00; saldo 680.00; cuotas pactadas en 7.ª y 14.ª. |
| 24 sesiones con OF-04 autorizada | 792.00; no aplicar otro descuento, no crear cuotas no descritas. |
| 6 sesiones de evaluación integral de menores | 500.00; cronograma 6; pago inicial 250.00 según condición 50/50; segunda cuota de 250.00 sin fecha inventada (momento pendiente, #28). |
| 3 sesiones de evaluación por un área | 250.00; cronograma 3; no descuento. |
| Informe evolutivo | 350.00; plazo 3 días hábiles posteriores al pago; sin cita. |
| Cambio de tarifa tras contratación | Conserva total y cuotas pactadas anteriormente. |

## 7. Diccionario comercial: extensión de D04, D05, D06 y D10

Campos lógicos de negocio, no definición de tablas nuevas ni instrucción de migración. Reutilizar las estructuras existentes que satisfagan el comportamiento. Los tipos son semánticos y no imponen el almacenamiento físico.

| Grupo | Dato | Tipo lógico | Regla |
|---|---|---|---|
| D04 | Categoría y servicio | Texto/código único | Mantener las 32 opciones del Excel; conservar códigos. |
| D04 | Tarifa base | Importe PEN | Por sesión o precio total según forma de cobro. |
| D04 | Forma de cobro y alcance | Opción + descripción | Diferenciar individual, sesiones incluidas, visita, documento. |
| D04 | Sesiones incluidas / duración / plazo | Número o regla | Solo cuando corresponda; 6/5/3 sesiones, visita de 60 min, documentos con plazos. |
| D05 | Condición comercial | Referencia/nombre | Identificar general o especial seleccionada. |
| D05 | Servicios elegibles | Referencias | No deducir elegibilidad solo por tarifa. |
| D05 | Cantidad de sesiones | Entero | General 4,8,12,24; especial según volante. |
| D05 | Tipo de precio | Tarifa, descuento porcentual o precio total fijo | No aplicar porcentaje extra a total fijo. |
| D05 | Descuento autorizado | Porcentaje / importe | Solo cuando esté establecido; en Navidad el total publicado es la fuente. |
| D05 | Precio final y condiciones de pago | Importe + condición | Según cálculo general u oferta específica. |
| D05 | Cuotas previstas | Importe y momento por cuota | Conservar número e importe; fecha/sesión solo si está informada. |
| D05 | Vigencia y estado | Fechas cuando existan / activo-inactivo | No inventar vigencias; activar de acuerdo con autorización del centro. |
| D06 | Detalle de contratación | Código + cantidad + tarifa acordada | Conservar servicio(s) y cantidad pactada. |
| D06 | Importes históricos | Base, descuento, total PEN | Para precio fijo sin base acreditada no inventar base/descuento; conservar el total y origen de precio. |
| D06 | Condición aplicada | Referencia y versión/valores pactados | Cambios futuros no alteran el contrato. |
| D06 | Modalidad de pago pactada | Pago único o fraccionamiento autorizado | No introducir facilidades no aprobadas. |
| D10 | Importe inicial, medio y verificación | Importe + medio + estado | Según lo pactado y verificado, no simular confirmación. |
| D10 | Cuota pactada y saldo económico | Importe / número de sesión o fecha si existe | Independiente del saldo de sesiones. Cuotas posteriores: P01 definido para el proceso ordinario de pago de cuotas por DEC-28, 29, 35 y 38 a 44 (`10` §8); siguen pendientes la mora (#27) y el momento de la segunda cuota de los integrales (#28). |

Administración comercial (UI-18): mantener los parámetros autorizados de servicios, tarifas y ofertas para futuros cambios, sin alterar las contrataciones ya aceptadas. Recepción usa las condiciones configuradas; no necesita editar los parámetros durante cada cobro.

## 8. Reglas de negocio mínimas para la SPEC

| ID | Regla | Condición |
|---|---|---|
| RN-COM-01 | Catálogo único con 32 opciones, 8 categorías y códigos F01. | Confirmado. |
| RN-COM-02 | Los servicios por sesión usan tarifa plana; los integrales usan precio total. | F01–F04. |
| RN-COM-03 | Descuentos generales 4=5%, 8=10%, 12=15%, 24=18% en paquete regular aplicable. | F01–F03. |
| RN-COM-04 | OF-01, OF-02, OF-03 y OF-04 conservan sus importes/condiciones particulares. | F05–F08. |
| RN-COM-05 | Los servicios integrales no reciben descuentos generales por paquetes. | F01/F02/F04. |
| RN-COM-06 | No acumular descuentos ni inferir que toda promoción aplica a toda tarifa igual. | Control de interpretación acordado; prioridad automática no definida. |
| RN-COM-07 | Cuotas: preservar importes y momentos expresamente comunicados. | F04/F07/F08. |
| RN-COM-08 | Cita individual sin cronograma; paquete o integral multisesión con cronograma completo; documento con plazo. | Discovery confirmado. |
| RN-COM-09 | El cliente acepta el precio y programación antes del pago. | Discovery confirmado. |
| RN-COM-10 | Registrar Cliente/Tutor al final y confirmar luego de verificar el pago inicial. | Discovery confirmado. |
| RN-COM-11 | No recalcular importes pactados ante cambios posteriores en el catálogo. | Handoff previo. |
| RN-COM-12 | Saldo económico separado de saldo de sesiones. | Handoff previo. |
| RN-COM-13 | No inventar precios, elegibilidad, vigencias, cuotas o cálculo de paquetes mixtos faltantes. | Límite de alcance. |
| RN-COM-14 | Los importes se expresan en PEN con 2 decimales y las cuotas explícitas suman el total. | Control de cálculo propuesto. |
| RN-COM-15 | Paquete mixto: subtotal = suma de (sesiones × tarifa individual) de cada servicio; descuento general según el total de sesiones elegibles. Solo hay descuento si el total es 4, 8, 12 o 24; con otra cantidad, tarifa individual sin descuento. Una oferta especial combina servicios solo si tiene «permite combinar servicios» activo. | Aprobado 13/12/2026 (DEC-18, DEC-19). |
| RN-COM-16 | Cada oferta tiene asociados los servicios a los que aplica, configurados por el administrador. No determinar elegibilidad por coincidencia de tarifa. Una oferta sin servicios asignados no está disponible. | Aprobado 13/12/2026 (DEC-20). |
| RN-COM-17 | Pareja y familia: varios pacientes en una contratación, con un único Cliente/Tutor. Cita compartida; un único cobro y un único consumo por sesión, sin importar el número de participantes. Asistencia registrada por participante. Consentimiento gestionado por cada paciente cuando corresponda. Validación 02.1 sobre la atención en conjunto. | Aprobado 13/12/2026 (DEC-21 a DEC-23). |
| RN-COM-18 | Las promociones tienen fecha de inicio, fecha de fin y estado activo/inactivo configurables. No se habilitan ni renuevan automáticamente. | Aprobado 13/12/2026 (DEC-24). |
| RN-COM-19 | Con varias condiciones aplicables, recepción selecciona una según lo acordado con el cliente. No se acumulan descuentos. | Aprobado 13/12/2026 (DEC-25). |

## 9. Casos de aceptación y ejemplos reproducibles (referencia para UAT)

Estos casos son valores esperados, no resultados de pruebas ejecutadas contra la app. Aplicar a datos ficticios y condiciones configuradas conforme a las fuentes.

| ID | Entrada | Resultado observable esperado |
|---|---|---|
| CA-COM-01 | Consultar catálogo | 32 códigos únicos, 8 categorías, 26 tarifas por sesión y 6 integrales con los valores de F01. |
| CA-COM-02 | `consultamenor` individual | S/50.00, una cita. |
| CA-COM-03 | `consultaadulto` individual | S/60.00, una cita. |
| CA-COM-04 | `consultapareja` individual | S/70.00 según opción de servicio; no multiplicar por número de personas sin regla. |
| CA-COM-05 | `psicofamilia` individual | S/80.00 según opción de servicio; no inventar recargo por participante. |
| CA-COM-06 | `psicomotriz` y `estimulacionmotriz` | S/50.00 y S/40.00 respectivamente. |
| CA-COM-07 | Tarifa S/40, paquete regular de 4 | S/152.00. |
| CA-COM-08 | Tarifa S/50, paquete regular de 8 | S/360.00. |
| CA-COM-09 | Tarifa S/50, paquete regular de 12 | S/510.00. |
| CA-COM-10 | Tarifa S/60, paquete regular de 24 | S/1,180.80. |
| CA-COM-11 | Tarifa S/80, paquete regular de 24 | S/1,574.40. |
| CA-COM-12 | OF-01, niños/adolescentes, 12 sesiones | S/570.00; sin cuotas deducidas. |
| CA-COM-13 | OF-01, pareja, 24 sesiones | S/1,512.00; sin cuotas deducidas. |
| CA-COM-14 | OF-02, 12 sesiones | S/684.00 = 342.00 + 342.00; segunda en 5.ª sesión. |
| CA-COM-15 | OF-02, 24 sesiones | S/1,296.00 = 648.00 + 324.00 + 324.00; segunda y tercera en 9.ª y 18.ª. |
| CA-COM-16 | OF-03, 12 sesiones | S/540.00 = 270.00 + 270.00; segunda en 5.ª. |
| CA-COM-17 | OF-03, 24 sesiones | S/1,020.00 = 340.00 + 340.00 + 340.00; segunda y tercera en 7.ª y 14.ª. |
| CA-COM-18 | OF-04, 12 / 24 sesiones | S/480.00 / S/792.00; sin descuento acumulado ni cuotas inventadas. |
| CA-COM-19 | `integralmenor` / `integraladulto` | S/500.00 en ambos; 6 / 5 sesiones; 250.00 + 250.00, sin fecha de segunda cuota inventada (momento pendiente, #28). |
| CA-COM-20 | `integralarea` | S/250.00; 3 sesiones; sin descuento de paquete. |
| CA-COM-21 | `informeevolutivo` | S/350.00, 3 días hábiles tras pago, sin cita. |
| CA-COM-22 | `constancia` | S/50.00, siguiente día útil, sin cita. |
| CA-COM-23 | `visitacolegio` | S/70.00, una visita de 60 minutos. |
| CA-COM-24 | 24 sesiones OF-03; registrar primera cuota verificada S/340 | Saldo económico S/680.00; 24 citas confirmadas si corresponde y agenda/consentimiento válidos. |
| CA-COM-25 | Oferta de precio fijo con otro descuento | No acumulación; se conserva el total de la oferta elegida. |
| CA-COM-26 | Modificar tarifa después de contratar | Importe histórico y cuotas originales sin cambio. |
| CA-COM-27 | Dos ofertas elegibles | El contrato identifica la condición seleccionada/autorizada; no elegir por menor precio automáticamente. |
| CA-COM-28 | Paquete mixto de tarifas diferentes sin condición autorizada | No mostrar un precio inventado; utilizar condición definida o solicitar definición comercial. |
| CA-COM-29 | Intentar confirmar sin pago verificado | Sin confirmación de contratación; no crear reserva provisional. |
| CA-COM-30 | Elegir integral o documento | No mostrar paquetes generales como opciones de contratación. |
| CA-COM-31 | Paquete mixto regular: 8 × `emocional` (S/50) + 4 × `psicoadulto` (S/60) | Subtotal S/640.00; descuento 15% S/96.00; total S/544.00. |
| CA-COM-32 | Paquete mixto de 10 sesiones en total | Sin descuento: suma de tarifas individuales. |
| CA-COM-33 | Combinar servicios con una oferta sin «permite combinar servicios» | La combinación no se ofrece con esa oferta. |
| CA-COM-34 | Oferta sin servicios asignados | No aparece en recepción. |
| CA-COM-35 | Servicio no asignado a una oferta, aunque tenga la misma tarifa | La oferta no se ofrece para ese servicio. |
| CA-COM-36 | `psicopareja` con dos pacientes | Ambos vinculados a la contratación y a la cita compartida; un Cliente/Tutor; S/70.00 por sesión; una sesión consumida por cita. |
| CA-COM-37 | Cita de pareja con un participante ausente | Se consume una sesión; solo el participante presente actualiza su última atención clínica. |
| CA-COM-38 | Cita compartida sin ningún participante presente | Inasistencia: una sesión consumida administrativamente; nadie actualiza la última atención clínica. |
| CA-COM-39 | Promoción inactiva o fuera de sus fechas configuradas | No se ofrece; no se reactiva automáticamente al año siguiente. |
| CA-COM-40 | Dos condiciones aplicables | Recepción elige una; la contratación registra la condición elegida; sin descuento acumulado. |

## 10. Límites y decisiones aún no documentadas

Los precios y las condiciones suministradas no se vuelven a conciliar. Los siguientes puntos son únicamente límites de aplicación de las fuentes; no deben bloquear funcionalidades cuya regla ya está confirmada.

| Punto | Qué está definido | Qué no está definido / acción mínima |
|---|---|---|
| Paquete sin promoción especial | Escala general para un servicio con tarifa por sesión y cantidad 4/8/12/24. | No extrapolar otras cantidades ni inventar financiación. |
| Paquetes con terapias distintas | **Cerrado** por RN-COM-15 (13/12/2026). | — |
| Coincidencia de ofertas | **Cerrado** por RN-COM-19 (13/12/2026). | — |
| Elegibilidad/vigencia | **Cerrado** por RN-COM-16 y RN-COM-18 (13/12/2026): servicios y fechas configurados por el administrador. | Fechas reales de cada campaña: las carga el administrador. |
| Cuotas no descritas | F04/F07/F08 detallan los fraccionamientos listados. | No completar cuota, porcentaje o fecha por analogía (DEC-44). P01: operación ordinaria definida por DEC-28, 29, 35 y 38 a 44; mora (#27) y segunda cuota de los integrales (#28) pendientes. |
| Orientación vocacional | Fue mencionada en negocio. | Sin precio/código en F01; no inventar alta. |
| Pareja y familia | **Cerrado** por RN-COM-17 (13/12/2026). | Modalidad grupal (`grupal`, `taller`) no incluida. |
| Honorarios | No forman parte del tarifario al cliente. | P02 sigue pendiente. |

No se atribuye al centro una aprobación que no consta. Los precios fueron confirmados por el usuario; las propuestas de control o los casos de aceptación requieren revisión correspondiente. La definición comercial no sustituye la verificación del repositorio independiente, el modelo de datos local, la aprobación de SPEC ni la validación del centro para activar ofertas.

## 11. Instrucción de handoff a Claude

> Lee este anexo y las fuentes F01–F08 junto con los flujos y el diccionario v0.2. Conserva los códigos del Excel y el tarifario confirmado; no copies el flujo de registro histórico de la guía del Excel cuando contradiga las decisiones vigentes. Reutiliza la estructura existente de APP MADRE después de comprobar la identidad del checkout y su remoto. Contrasta catálogo y condiciones con el código y el esquema real autorizado. No asumas que los archivos históricos citados en el Excel existen en el repo. Presenta a Product Roadmap la correspondencia B02/B03/B04/B07, D04–D06/D10 y pantallas UI-03/04/05/07/08/UI-18, con los casos de aceptación comerciales. Mantén las reglas de precio general, las cuatro condiciones especiales y los integrales separados; no inventes elegibilidad, prioridad de ofertas, cálculo mixto ni fraccionamiento. Respeta P01 definido para el proceso ordinario de pago de cuotas por DEC-28, 29, 35 y 38 a 44 (`10` §8); siguen pendientes la mora (#27) y el momento de la segunda cuota de los integrales (#28), y P02 pendiente. Solicita aprobación de la versión de alcance/SPEC antes de cualquier implementación o cambio de datos. Utiliza fuentes originales como respaldo y conserva los valores históricos de las contrataciones. El anexo no es una autorización de ejecución.

**Resultado esperado:** Claude dispone de todas las tarifas y reglas comerciales explícitas, más las referencias originales y valores calculados, sin necesidad de reinterpretar los volantes. No se modifica el handoff v0.2 ni se declara implementado ningún proceso.
