# APP MADRE | Módulos, pantallas y sistema visual

**Versión:** v0.2 · 13/12/2026  
**Estado:** propuesta para Product Roadmap y validación visual, no diseño aprobado ni autorización de implementación.  
**Decisiones del responsable:** Desktop First; tomar Lab Lansier como referencia de estructura y componentes; del diseño anterior de MADRE rescatar únicamente la paleta de colores. No heredar sus flujos ni navegación.  
**Dependencias:** `01_Flujo_de_negocio.md`, `02_Flujos_detallados.md`, `03_Flujos_tecnicos_referencia.md`, `04_Diccionario_de_datos.md`.  
**Alineación:** conforme a `10_Decisiones_13-12-2026.md` (DEC-01 a DEC-44); roadmap en `11_Roadmap_incrementos.md` v0.3.

## 1. Principio de organización

La pantalla se define por una necesidad operativa, no por una tabla ni por cada paso del BPMN. Los pasos de admisión, contratación, programación y pago deben sentirse como una única atención de recepción. No dispersarlos en módulos obligatorios que exijan volver a buscar al mismo paciente. Los módulos son agrupaciones de navegación y capacidades; sus nombres, rutas e historias se validarán en Product Roadmap.

## 2. Módulos y pantallas propuestas

| Módulo | ID pantalla | Pantalla / vista | Funcionalidad mínima | Proceso / datos |
|---|---|---|---|---|
| Inicio | UI-01 | Inicio operativo | Citas de hoy, próximas citas, cuotas a cobrar hoy, acceso directo a nueva atención y búsqueda de paciente; indicadores solo si aportan a recepción | B01, B08 / D01, D08 |
| Recepción | UI-02 | Nueva atención: paciente | Buscar por DNI o CE (DEC-07); recuperar ficha o registrar; clasificación automática; conservar contexto de paciente previo/nuevo | B01 / D01 |
| Recepción | UI-03 | Nueva atención: servicio y admisión | Seleccionar categoría y servicio; mostrar solo motivo o decisiones terapéuticas 02.1 | B02 / D03–04 |
| Recepción | UI-04 | Nueva atención: contratación | Elegir opción comercial válida; ver precio, descuento, cantidad y forma de pago | B03 / D04–06 |
| Recepción / Agenda | UI-05 | Nueva atención: programación | Una cita, cronograma recurrente completo o plazo documentario, según servicio; serie recurrente tipo Teams con ocurrencia editable, fecha límite del cronograma y disponibilidad del profesional visible (DEC-30 a 34) | B04 / D07–08, D14 |
| Recepción | UI-06 | Nueva atención: Cliente/Tutor y consentimiento | Recuperar/registrar cinco datos comerciales; reutilizar identificación; verificar o registrar consentimiento aplicable y canales | B05–06 / D02, D09 |
| Recepción / Pagos | UI-07 | Nueva atención: pago y confirmación | Resumen pactado, total/primera cuota, medio de pago, verificación y confirmación; mostrar resultado real | B07 / D06, D10 |
| Recepción | UI-08 | Resultado de atención | Confirmación de cita/cronograma/documento, pago y saldo; comunicación por canales autorizados | B07 / D06, D08, D10, D14–15 |
| Pacientes | UI-09 | Listado de pacientes | Buscar por DNI o CE/nombre (DEC-07), consultar ficha; paginación si volumen lo requiere | B01 / D01 |
| Pacientes | UI-10 | Ficha de paciente | Identificación, contratación, agenda, antecedentes pertinentes y saldos según permisos; sin celular/correo propios | B01–02, B08–10 / D01, D03, D06, D08–13 |
| Agenda | UI-11 | Agenda operativa | Vista día/semana/mes tipo Teams con libre/ocupado por profesional (DEC-34); filtros por profesional y estado; seleccionar cita | B04, B08 / D07–08 |
| Agenda | UI-12 | Detalle y gestión de cita | Ver datos y acciones permitidas: atendida, no asistió, cancelar/reprogramar; cobrar la cuota pendiente antes de registrar «Asistió» (DEC-35); reprogramar con 24 h dentro de la fecha límite; historial | B08 / D08, D11 |
| Contrataciones | UI-13 | Listado y detalle de contrataciones | Servicio, fechas, sesiones contratadas/consumidas/pendientes, importe y saldo; acceso a recuperación y suspensión | B03, B07–10 / D06, D08–13 |
| Contrataciones | UI-14 | Recuperación excepcional | Sesión original, motivo, sustento, autorización y nueva fecha; recuperación dentro de la fecha límite (DEC-33); autorización pendiente de definir (#26 del `10`) | B09 / D12 |
| Contrataciones | UI-15 | Suspensión / reactivación | Motivo y autorización cuando corresponda, saldo preservado, reprogramación de pendientes | B10 / D13 |
| Pagos | UI-16 | Pagos y cuotas | Buscar y consultar pago registrado, contratación, medio, referencia, importe y saldo; cobro de cuotas por sesión (DEC-28, 29, 35); sin bandeja de mora | B07 / D10 |
| Servicios documentarios | UI-17 | Solicitudes y entregas | Consultar servicio pagado, plazo y registrar entrega; sin cita ni consumo | B11 / D14 |
| Configuración | UI-18 | Catálogo y condiciones | Consultar/administrar categorías, códigos, tarifas y ofertas autorizadas; cambios no retroactivos | B02–03 / D04–05 |
| Configuración | UI-19 | Profesionales y disponibilidad | Consultar/gestionar disponibilidad y servicios habilitados según autorización y datos existentes; no RRHH | B04 / D07 |
| Administración | UI-20 | Usuarios, perfil y preferencias | Reutilizar módulos de usuarios/cuenta existentes y sus controles de acceso | Base técnica existente |

UI-02 a UI-08 son **vistas dentro de un único proceso**; no se exige que sean rutas independientes ni siete páginas separadas. UI-14 y UI-15 pueden ser paneles o diálogos dentro de UI-13; UI-06 puede utilizar paneles según contexto. UI-17–19 se incorporan solo con el alcance mínimo validado, evitando submódulos administrativos innecesarios. No incorporar pantallas de liquidación de honorarios (P02) ni bandeja de mora; el cobro de cuotas se hace en UI-12/UI-16 según DEC-28, 29 y 35. No existe una pantalla de historia clínica completa aprobada.

## 3. Navegación Desktop First propuesta

```mermaid
flowchart LR
    A[APP MADRE] --> B[Inicio]
    A --> C[Recepción]
    A --> D[Pacientes]
    A --> E[Agenda]
    A --> F[Contrataciones]
    A --> G[Pagos]
    A --> H[Servicios documentarios]
    A --> I[Configuración]
    I --> J[Catálogo y condiciones]
    I --> K[Profesionales y disponibilidad]
    I --> L[Usuarios y cuenta]
    C --> M[Nueva atención continua]
```

Priorizar la frecuencia operativa: Inicio, Recepción, Pacientes y Agenda arriba; administración y configuración abajo. No copiar las opciones de navegación del diseño anterior de MADRE. La cuenta del usuario permanece en el pie del sidebar como en el patrón base. Filtrar navegación por permisos, aplicando además autorización del servidor. El acceso directo a una ruta no debe saltarse permisos. No asignar nuevos roles comerciales sin decisión humana.

## 4. Estructura de las pantallas principales

### UI-02 a UI-08 — Nueva atención

Composición de escritorio: título único, indicador discreto de etapa y área de formulario/agenda; resumen contextual lateral solo cuando aporte información útil. Mantener identificación del paciente y selección actual visible, sin repetir toda la ficha en cada paso. Una acción primaria clara para avanzar o confirmar, con Volver/Editar cuando corresponda. No inventar una reserva provisional para guardar un formulario.

| Etapa | Campos / componentes | Resultado para avanzar |
|---|---|---|
| 1. Paciente | DNI o CE (DEC-07), búsqueda, nombres, apellidos, nacimiento; clasificación calculada | Paciente identificado, contexto previo preservado |
| 2. Servicio | Selector categoría/servicio; motivo o flujo terapéutico 02.1 con campos condicionales | Admisión habilitada o consulta previa aceptada |
| 3. Condiciones | Modalidad, oferta, importe, cantidad, condiciones de pago | Importe/alcance coherente |
| 4. Programación | Cita individual, serie de sesiones o plazo de documento | Programación completa y aceptada |
| 5. Cliente/Tutor | Cinco campos obligatorios; consentimiento aplicable, canales opcionales | Pagador identificado, firmante autorizado cuando corresponda |
| 6. Pago | Importe pactado, medio autorizado, referencia según medio, verificación | Confirmación consistente y única |

No mostrar contacto del paciente ni controles de tratamiento, documentos o motivo que no correspondan al servicio. Cliente/Tutor solo aparece en la etapa final. Si no se concreta, no se confirma una cita. Mostrar mensajes de error junto al campo pertinente y mantener los datos válidos al corregir.

### UI-05 — Programación tipo Teams

- Cita individual: fecha, hora, duración y profesional; una sola cita, sin cronograma ni recurrencia.
- Paquete/integral: cantidad contratada visible; serie diaria, semanal, cada N semanas o fechas específicas; días seleccionables; horarios por serie o día; profesionales y servicios autorizados; vista calendario y listado de todas las sesiones.
- Verificación de disponibilidad y conflictos con indicación de qué sesión requiere cambio. Edición de una sesión sin alterar el resto; si se cambia la serie, informar impacto en ajustes individuales antes de regenerar. Total programado, primera/última fecha y detalle de hora inicio/fin.
- Documento: no mostrar calendario; indicar plazo aplicable. Visita a colegio: cita de 60 minutos.
- La programación se acuerda antes del cobro; no confundir la vista previa con reserva real.

### UI-11 / UI-12 — Agenda y cita

- Semana laboral como vista de referencia; controles día/semana/mes, fecha actual y navegación temporal, filtros de profesional/estado. Vista lista accesible cuando sea necesario.
- Tarjetas de cita con hora, paciente y servicio según permisos; no usar color como único indicador. Detalle en panel lateral reutilizable, con estado, historial y acciones permitidas.
- Reprogramar con fecha/hora y disponibilidad; registrar resultado real y aviso. Mostrar saldo de sesiones asociado sin editarlo manualmente. No exhibir diagnósticos en agenda.

### UI-09 / UI-10 / UI-13 / UI-16 — Listados y detalle

Reutilizar patrón observado en `modules/users/components/UsersView.tsx`: búsqueda, filtros pertinentes, tabla, orden y paginación cuando aporte valor, acciones por fila, panel lateral de detalle, diálogos de confirmación para cambios relevantes. No copiar filtros de usuarios a pacientes ni crear campos sin función. La ficha permite consultar, no duplicar registros. Las listas de pagos muestran cobros reales, no inventan comprobantes ni liquidaciones.

## 5. Sistema visual: heredar la base, adaptar la marca

**Fuente verificada:** `app/globals.css`, `app/layout.tsx`, `app/dashboard/layout.tsx`, `components/shared/AppSidebar.tsx`, `docs/specs/users-management-design.md` y componentes UI de Lab Lansier. AppMADRE comparte el mismo blob de CSS global (`a70b82dc5c06b7e27498dd872bddebba67f12cc5`) en `main`. No reconstruir la base si ya está disponible. Ver `06_Revision_repositorios.md`.

### 5.1 Dirección visual

Estilo profesional, cálido y claro, con patrones Apple de la base: superficies neutras, tipografía legible, separación por espacios, jerarquía visual, iconos lineales consistentes y sombras discretas. La marca MADRE aporta color e identidad, no decoración excesiva. Evitar fondos saturados, gradientes gratuitos, tarjetas para todo, iconos decorativos redundantes y animaciones constantes. No trasladar ilustraciones promocionales a tablas de trabajo. Mantener coherencia con el centro.

### 5.2 Paleta y tokens

**Importante:** el responsable indicó que enviaría el diseño anterior para rescatar la paleta. No se encontró un archivo nuevo del diseño anterior en los adjuntos disponibles al cierre de esta revisión. No se aprobaron ni extrajeron códigos HEX de marca. No convertir el morado ilustrativo de simulaciones anteriores ni el azul de Lab Lansier en identidad oficial. Cuando se reciba el archivo original, extraer únicamente la paleta, comprobar contraste, asignar a tokens y presentar la propuesta al responsable.

| Rol de token | Referencia neutral existente / acción |
|---|---|
| `--background`, `--card` | `#FFFFFF` en claro; `#1C1C1E` en oscuro, base verificada |
| `--foreground` | `#1D1D1F` en claro; `#F5F5F7` en oscuro |
| `--muted` | `#F5F5F7` claro; `#121214` oscuro |
| `--muted-foreground` | `#6E6E73` claro; `#98989D` oscuro |
| `--border`, `--input` | Mantener separadores neutros sutiles de la base |
| `--primary`, `--ring`, `--sidebar-primary` | Sustituir por color primario de MADRE extraído del diseño previo; pendiente HEX |
| `--primary-foreground`, `--primary-soft` | Derivar para contraste y selección de marca; pendiente validación |
| Acento secundario de marca | Solo si existe en el diseño original y aporta a estados o acciones; no inventarlo |
| `--success`, `--warning`, `--destructive` | Semánticos del sistema; revisar contraste y no confundir con identidad ni usar solo color |
| Logo y `brand-gradient` | Sustituir placeholder de plantilla por activo autorizado MADRE; no usar marca de Lansier |

Mantener tokens centralizados y evitar HEX dispersos en componentes. Los valores neutros son referencias de la implementación existente, no aprobación de la apariencia final. Conservar tema claro/oscuro/sistema cuando ya exista y adaptar ambos si cambia el primario.

### 5.3 Tipografía y jerarquía visual

La base usa fuente de sistema Apple (`-apple-system`, `BlinkMacSystemFont`, `SF Pro Text`, `SF Pro Display`) e Inter como respaldo, especialmente en Windows. No distribuir SF Pro como webfont. Reutilizar esta convención salvo que exista una tipografía oficial MADRE aprobada para UI.

| Estilo | Tamaño / interlínea px | Peso | Uso |
|---|---|---|---|
| Título de página | 32 / 38 | 700 | Una jerarquía principal |
| Título | 22 / 28 | 700 | Secciones principales/diálogos según espacio |
| Subtítulo | 17 / 22 | 600 | Paneles y grupos |
| Cuerpo / celdas | 14 / 19 | 400 | Datos y formularios |
| Encabezado de fila | 14 / 19 | 600 | Identificación y acciones |
| Etiqueta de campo | 13 / 17 | 500 | Formularios |
| Botón | 14 / 18 | 500 | Acción principal/secundaria |
| Nota | 12 / 16 | 400 | Metadatos y ayuda |

Escala heredada de la spec visual base, sujeta a UAT de escritorio. No usar texto demasiado pequeño para encajar tablas. Aumentar legibilidad antes de densidad extrema. Usar números tabulares cuando convenga para horarios e importes.

### 5.4 Composición Desktop First y componentes

| Elemento | Referencia / propuesta |
|---|---|
| Ventana de diseño | 1440 × 900 px como referencia; comprobar también 1366 × 768 y 1920 × 1080 (propuesta de QA, no mínimo excluyente) |
| Sidebar | Base: 260 px expandido / 64 px contraído; grupos y perfil inferior; evitar títulos duplicados |
| Área central | Aprovechar ancho disponible para tablas, agenda y proceso continuo; scroll natural; no limitar a ancho móvil |
| Panel de detalle | Patrón base de sheet lateral, 420 px de referencia; dimensionar según contenido y evitar ocultar agenda innecesariamente |
| Espaciado | Sistema consistente basado en 4/8 px, con separaciones de 16/24/32 cuando convenga; ajustar a densidad existente |
| Formularios | Componentes de entrada/selector/label existentes; agrupaciones y errores específicos; altura base 36 px, ampliar si legibilidad lo exige |
| Botones | Primario de marca, secundario neutral, destructivo semántico; una acción principal por contexto |
| Tablas | Buscar, filtrar, ordenar y paginar según necesidad; no agregar columnas que no soporten decisiones |
| Iconos | Lucide del proyecto; tamaños y trazo consistentes, con texto/tooltip cuando corresponda |
| Sombras/radios | Reutilizar tokens `--shadow-*`, radio base 0.75rem, variaciones existentes; no sombras fuertes repetidas |
| Movimiento | Transiciones discretas de base, aproximadamente 150–200 ms; respetar `prefers-reduced-motion` |
| Adaptación | Desktop First no significa romper móvil: conservar comportamiento responsive ya existente cuando sea viable, sin convertirlo en la prioridad del MVP |

**Accesibilidad:** foco visible, navegación de teclado, etiquetas, mensajes comprensibles, contraste suficiente (referencia de la spec base: 4.5:1 para texto normal), estados distinguibles sin color, zoom y reducción de movimiento. Evitar que paneles, diálogos o pies fijos oculten acciones a resoluciones de escritorio habituales.

## 6. Tipado y estructura modular: referencia observada

Lab Lansier usa TypeScript con `strict: true`, App Router, módulos de dominio y componentes reutilizables. Ya existe el mismo patrón base en AppMADRE `main`. Mantener el tipado de entradas, resultados de acciones, estados, permisos y entidades; validar en servidor con esquemas existentes (Zod en la base). No usar `any` como sustituto de un contrato de dominio, ni confiar en una validación exclusivamente de UI. No cambiar el stack ni las versiones por copiar otro proyecto.

```text
app/                      # rutas y layouts; conservar convención existente
components/ui/            # primitivas compartidas existentes
components/shared/        # shell, navegación, componentes transversales
modules/
  account/                # existente
  users/                  # existente
  <modulo-de-negocio>/    # nombre a validar en SPEC según capacidades reales
    components/
    actions/
    schemas/
    services/
    types/
    utils/                # solo si aporta valor
    index.ts / server.ts   # respetar fronteras de importación del patrón actual
lib/                      # auth, navegación y utilidades existentes
db/migrations/            # revisar historial local, sin renumerar ni ejecutar automáticamente
```

El árbol es referencia de convención, no orden de creación ni nuevas rutas comprometidas. Orchestrator verifica dependencia y alcance. No crear carpetas vacías o capas nuevas por seguir un diagrama. Mantener permisos de servidor y pruebas en el módulo correspondiente.

## 7. Orden de trabajo para Product Roadmap (propuesta)

> **Nota:** el orden de trabajo lo rige `11_Roadmap_incrementos.md` v0.3, que sustituye esta sección y prevalece ante cualquier discrepancia. El contenido siguiente se conserva como referencia histórica.

1. Revisar AppMADRE local y sus historias/documentos; reconciliar datos, flujos y catálogo con lo existente. No recrear lo que funciona.
2. Validar navegación y design system: paleta extraída del diseño previo, tipografía, tokens, shell y componentes de escritorio. Aprobar una pantalla de referencia antes de extender visualmente.
3. Priorizar un incremento vertical de recepción: paciente → servicio/admisión → contratación → agenda → Cliente/Tutor/consentimiento → pago inicial → confirmación. Implementar por historias con UAT, no construir todas las pantallas aisladas con datos ficticios.
4. Continuar operación de citas, excepciones y solicitudes documentarias, con las reglas mínimas definidas. Revisar dependencias de catálogo, disponibilidad y datos.
5. Mantener P02 pendiente hasta definición (P01 queda definido en DEC-28, 29, 35 y 38 a 44 del `10`; la mora sigue pendiente, #27); no implementar una pantalla de placeholder que simule una capacidad inexistente.

No se fijan responsables, fechas ni prioridades contractuales; las estimaciones preliminares S/M/L están en el `11`. El responsable aprueba el alcance de cada incremento; Orchestrator crea/valida la SPEC técnica y el gate correspondiente. La aprobación visual no sustituye la funcional, y una maqueta no acredita implementación.
