# Recepción: menú corto e Inicio con buscador y "Por hacer"

- Módulo: reception
- Estado: aprobado
- ID: SPEC-reception-home
- Riesgo: medio (muestra pacientes y pagos, aunque son ficticios; toca el menú compartido; reemplaza una pantalla ya aprobada)
- Ruta: SDD-ADVANCED (disparador: datos personales, de salud y pagos)
- Fase actual: Fase 1
- Depende de: `brand-visual-identity` (rama `feat/visual-identity`), aún no integrado. Observado el 2026-12-24: esa rama y `feat/reception-shell` apuntan al mismo commit (`7e4899e`); todo el trabajo visual está sin commit y esta rama no contiene nada de él. Orden: (1) el usuario valida lo pendiente; (2) una persona autorizada lo commitea en `feat/visual-identity`; (3) se integra en `feat/reception-shell`; (4) se implementa esta spec.

## Objetivo

Que recepción, sin ser experta en computadoras, encuentre a una persona en segundos y sepa a quién llamar hoy y mañana y qué saldos hay por cobrar, en escritorio y celular. Es la primera entrega de las pantallas del prototipo dentro del template, con datos de prueba.

Pedido del usuario: «Primera entrega: el menú y la pantalla de Inicio dentro de tu app, con datos de prueba. El resto viene por fases.»

## Alcance y reglas

- Incluye:
  - Menú corto: las entradas actuales del template más los módulos futuros marcados "Pronto".
  - Inicio en `/dashboard`, en lugar del resumen de cuenta: buscador y "Por hacer".
  - Datos ficticios fijos en el código.
  - Uso en escritorio y en celular (390 px).
- No incluye:
  - Base de datos, API ni persistencia.
  - Roles, permisos o cambios de autenticación (INC-01 se trabaja aparte, en el backend).
  - Acciones que escriban: confirmar asistencia, registrar intentos, reprogramar, cobrar, validar pagos.
  - Pantallas o rutas de los módulos marcados "Pronto".
  - Del Inicio del prototipo: saludo y fecha, "Atender a alguien" (Nueva atención), horario separado pendiente de pago, campaña vigente, pestañas "Hoy y mañana", "Horarios libres" y "Sugerencias", descuentos del día, contador en el menú, tareas de reprogramar, completar agenda y cargar disponibilidad, envío de recordatorios (WhatsApp, correo, copiar mensaje), asistente y PWA.

Reglas (las de negocio tomadas del prototipo son de ejemplo, no decisiones aprobadas):

- RN-01: `/dashboard` muestra, en este orden, el título "Inicio", el aviso "Datos de prueba", el buscador y "Por hacer". No muestra el resumen de cuenta.
- RN-02: el buscador filtra mientras se escribe, por nombre (sin distinguir mayúsculas ni tildes) o por número de DNI o CE. Muestra nombre, documento y el cliente que paga. Con el campo vacío no muestra resultados; sin coincidencias dice "No encontramos a nadie con ese nombre o documento".
- RN-03: paciente (recibe el servicio) y cliente (paga) son datos distintos. El paciente no tiene celular ni correo (DEC-02 a DEC-04); el teléfono es del cliente. Si es la misma persona, se indica como cliente.
- RN-04: "Por llamar" lista solo las citas sin confirmar de hoy y mañana, agrupadas "Hoy" y "Mañana" y ordenadas por hora. Cada una muestra hora, paciente, servicio, psicólogo, nombre y teléfono del cliente y un enlace "Llamar" (`tel:`).
- RN-05: "Por cobrar" muestra cliente, paciente, servicio y monto en soles. Es solo informativo.
- RN-06: cada lista muestra como máximo 3 elementos y el resto bajo "Ver N más". Sin ningún pendiente, "Por hacer" dice "Todo al día".
- RN-07: nombres, documentos, teléfonos y montos son inventados y reconocibles como tales (documentos con ceros a la izquierda, p. ej. `00000001`; teléfonos no marcables, p. ej. `000 000 001`). El repositorio es público.
- RN-08: el menú conserva sin cambios las entradas actuales y sus permisos ("Inicio", "Usuarios"; "Ver perfil", "Configuración" y "Cerrar sesión" en el menú de cuenta). Debajo, un grupo "Próximamente" con Agenda, Pacientes, Psicólogos, Pagos, Servicios y Campañas, cada una con la etiqueta "Pronto", sin enlace y sin acción. Con el menú contraído el grupo se oculta.
- RN-09: la ruta mantiene `requirePermission("dashboard:view")`.
- RN-10: textos en español y en lenguaje llano, identificadores en inglés, colores solo por tokens.

## Actores y matriz de acceso

Usa los roles actuales del template; no crea ninguno.

| Actor o rol | Recurso o acción | Permitido | Condición |
|---|---|---|---|
| Sin sesión | `/dashboard` | No | Va a `/sign-in` |
| Sesión sin acceso activo en la app | `/dashboard` | No | Va a `/` |
| `user`, `admin`, `superadmin` | Ver Inicio y grupo "Próximamente" | Sí | `dashboard:view` |
| `user` | Entrada "Usuarios" | No | Sin cambios |
| `admin`, `superadmin` | Entrada "Usuarios" | Sí | `users:manage`, sin cambios |

### Decisiones del usuario registradas (2026-12-24), no se implementan en esta fase

- Los psicólogos inician sesión y ven solo lo suyo; registran asistencia y cargan los viernes sus horas libres de la semana siguiente (si no lo hacen, pueden cargarlas administración o recepción).
- Recepción cobra y valida primero; administración actúa de respaldo.
- Solo administración autoriza suspensiones y recuperaciones excepcionales.
- Cada persona tiene un rol y puede además "atender como psicólogo".
- Esta entrega usa datos de prueba. Prevalece, solo para esta entrega, sobre `11` §1 (sin pantallas aisladas con datos ficticios) y sobre la ubicación de Inicio en el incremento 8 del roadmap.

### Lo que esta spec sustituye

- `docs/specs/auth-clerk-neon.md`, R22 (pantalla 17, "Hola, <nombre>" y tarjetas de cuenta) y lo que lo verifica: solo para `/dashboard`. La spec firmada no se edita. La fila 17 de `users-management-design.md` deja de describir `/dashboard`.
- R14 y CA-52 de esa spec siguen vigentes: `NAV_ITEMS` no cambia.

## Diseño y dependencias

- Ruta: `app/dashboard/page.tsx` (existente) solo compone `requirePermission` y `<ReceptionHome />`.
- Menú:
  - `lib/navigation.ts` (existente): nueva constante `UPCOMING_MODULES` (título e icono de `lucide-react`, sin `href`), separada de `NAV_ITEMS`.
  - `components/shared/AppSidebar.tsx` (existente): segundo grupo "Próximamente".
  - `SidebarGroup`, `SidebarMenuButton`, `SidebarMenuBadge`: shadcn (instalado). El elemento "Pronto" no usa `Link` y lleva `aria-disabled`.
  - En celular se mantiene el menú lateral desplegable del template.
- Módulo `modules/reception/` (nuevo, no existe equivalente):
  - `components/ReceptionHome.tsx`: servidor; título, aviso, buscador y "Por hacer".
  - `components/PatientSearch.tsx`: cliente.
  - `components/TodoList.tsx`: "Por llamar" y "Por cobrar"; el detalle "Ver N más" usa `<details>` nativo.
  - `data/sample.ts`, `types/reception.types.ts`, `utils/searchPatients.ts`, `index.ts`.
- UI reutilizada: `Input`, `Label`, `Card`, `Badge`, `buttonVariants` (todos shadcn instalados). No se instala ningún componente; `item` y `empty` de shadcn existen, pero listas y texto simples bastan.
- `AccountSummary` deja de usarse en `/dashboard` y no se borra (`SectionLabel`, del mismo archivo, se sigue usando).
- Dependencias: sin paquetes nuevos ni integraciones externas. El worktree no tiene `node_modules`; hay que instalar antes de desarrollar, sin cambiar `package.json` ni el lockfile.
- De `brand-visual-identity` se reutilizan tokens, logo, `APP_NAME` y escala tipográfica (p. ej. `text-page-title`); no se rehacen. Comparte con esta spec `lib/navigation.ts` y `AppSidebar.tsx`.

## Contratos y datos

Sin API ni tablas. Formas internas, no son el modelo definitivo:

```ts
type Client = { id: string; fullName: string; phone: string };
type Patient = { id: string; fullName: string; docType: "DNI" | "CE"; docNumber: string; clientId: string };
type Appointment = { id: string; day: "today" | "tomorrow"; time: string; patientId: string; service: string; psychologist: string; confirmed: boolean };
type Balance = { id: string; patientId: string; service: string; amount: number };
```

## No funcionales

- Privacidad: solo datos inventados; el buscador filtra en el navegador. Con datos reales deberá buscar en el servidor y filtrar por rol.
- Celular: a 390 px sin desplazamiento horizontal; "Llamar" y las entradas tocables con al menos 44 px de alto.
- Accesibilidad: buscador con etiqueta visible, foco visible y estados que no dependen solo del color.

## Fallos, seguridad y recuperación

| Fallo o amenaza | Detección | Respuesta | Recuperación |
|---|---|---|---|
| Acceso sin sesión o sin acceso activo | `requirePermission` | Redirige | Iniciar sesión o pedir invitación |
| Datos reales en un repositorio público | Revisión del diff | Bloquea la aceptación | Retirar antes de commitear |
| Los datos de prueba se toman por reales | Aviso "Datos de prueba" | Teléfonos no marcables | No aplica |
| Error al cargar el panel | `app/error.tsx` existente | Mensaje genérico | Reintentar |
| Integrar lo visual genera conflictos en menú | Orden de "Depende de" | No empezar T1 antes de integrar | Resolver en la integración |

## Criterios de aceptación

Todos pertenecen a la Fase 1.

- [x] AC-01 (RN-01) Dado un usuario con acceso, cuando entra a `/dashboard`, entonces ve "Inicio", "Datos de prueba", el buscador y "Por hacer", en ese orden, sin resumen de cuenta.
- [x] AC-02 (RN-02) Dado el buscador, cuando escribe parte de un nombre sin tildes o en mayúsculas, entonces aparece el paciente con documento y cliente.
- [x] AC-03 (RN-02) Dado el buscador, cuando escribe un número de DNI o CE, entonces aparece ese paciente.
- [x] AC-04 (RN-02, negativo) Dado un texto sin coincidencias, entonces aparece el mensaje de RN-02; con el campo vacío no hay resultados ni mensaje.
- [x] AC-05 (RN-03) Dado un paciente cuyo cliente es otra persona, entonces el teléfono aparece asociado al cliente y nunca como dato del paciente.
- [x] AC-06 (RN-04) Dadas citas de hoy y mañana, confirmadas y sin confirmar, entonces solo las sin confirmar aparecen, por día y hora, con "Llamar" apuntando al teléfono del cliente.
- [x] AC-07 (RN-05) Dado un saldo pendiente, entonces "Por cobrar" muestra cliente, paciente, servicio y monto, sin botones de cobro ni validación.
- [x] AC-08 (RN-06) Dados más de 3 elementos, entonces el resto se ve al abrir "Ver N más"; sin pendientes, aparece "Todo al día".
- [x] AC-09 (RN-07) Dado el diff, entonces no hay documentos, teléfonos ni nombres que parezcan reales, ni credenciales.
- [ ] AC-10 (RN-08) Dado el menú expandido o el de celular, entonces ve las entradas actuales que su rol permite y "Próximamente" con las seis entradas "Pronto"; contraído, el grupo no se ve.
- [ ] AC-11 (RN-08, negativo) Dado un clic o Enter en una entrada "Pronto", entonces no navega ni produce una página 404.
- [ ] AC-12 (RN-09, negativo) Dado un usuario sin sesión, cuando entra a `/dashboard`, entonces va a `/sign-in`.
- [x] AC-13 (RN-09, negativo) Dado `requirePermission` que rechaza, entonces la página no renderiza el Inicio.
- [ ] AC-14 (RN-10) Dado un ancho de 390 px y luego de escritorio, en tema claro y oscuro, entonces no hay desplazamiento horizontal, todo es legible y no hay colores fuera de tokens.

## Trazabilidad

| RN | Contrato o tabla | AC | Prueba |
|---|---|---|---|
| RN-01 | — | AC-01 | `app/dashboard/page.test.tsx` |
| RN-02 | `Patient`, `Client` | AC-02 a AC-04 | `searchPatients.test.ts`, `PatientSearch.test.tsx` |
| RN-03 | `Client`, `Patient` | AC-05 | `PatientSearch.test.tsx`, `TodoList.test.tsx` |
| RN-04 | `Appointment` | AC-06 | `TodoList.test.tsx` |
| RN-05 | `Balance` | AC-07 | `TodoList.test.tsx` |
| RN-06 | — | AC-08 | `TodoList.test.tsx` |
| RN-07 | `data/sample.ts` | AC-09 | Revisión del diff |
| RN-08 | `UPCOMING_MODULES` | AC-10, AC-11 | `lib/navigation.test.ts`, smoke manual |
| RN-09 | — | AC-12, AC-13 | `app/dashboard/page.test.tsx`, smoke sin sesión |
| RN-10 | — | AC-14 | Smoke visual |

## Matriz de pruebas

| Cambio | Unit | Integración | E2E / manual | Seguridad | Migración / rollback |
|---|---|---|---|---|---|
| Menú | Lista "Pronto" y `NAV_ITEMS` sin cambios | No | Smoke en escritorio y 390 px | Entradas por rol | No |
| Inicio, buscador y "Por hacer" | Búsqueda, listas, vacíos y página | No | Smoke en claro y oscuro | Negativo sin sesión y sin permiso | No |

## Tests

- `searchPatients`: nombre parcial, tildes, mayúsculas, DNI, CE, texto vacío y sin coincidencias.
- `PatientSearch`: resultados con cliente, mensaje sin coincidencias, vacío inicial.
- `TodoList`: excluye confirmadas, orden por día y hora, enlace `tel:`, saldo, "Ver N más" y "Todo al día".
- `lib/navigation.test.ts`: se añade la lista y orden de `UPCOMING_MODULES`; las pruebas actuales no se modifican.
- `app/dashboard/page.test.tsx`: exige `dashboard:view`, renderiza el Inicio y no lo renderiza si el permiso rechaza.

## Plan de tareas

### Fase 1

Requisito previo (no es tarea): `brand-visual-identity` integrado en esta rama. Cinco tareas, 15 archivos.

- [x] T1 — Menú con grupo "Próximamente" · archivos: `lib/navigation.ts`, `lib/navigation.test.ts`, `components/shared/AppSidebar.tsx` · depende de: — · secuencial (archivos compartidos)
- [x] T2 — Tipos, datos ficticios y búsqueda · archivos: `modules/reception/types/reception.types.ts`, `modules/reception/data/sample.ts`, `modules/reception/utils/searchPatients.ts`, `modules/reception/utils/searchPatients.test.ts` · depende de: — · secuencial (base)
- [x] T3 — Buscador · archivos: `modules/reception/components/PatientSearch.tsx`, `modules/reception/components/PatientSearch.test.tsx` · depende de: T2 · paralelo
- [x] T4 — "Por hacer" · archivos: `modules/reception/components/TodoList.tsx`, `modules/reception/components/TodoList.test.tsx` · depende de: T2 · paralelo
- [x] T5 — Inicio en `/dashboard` · archivos: `modules/reception/components/ReceptionHome.tsx`, `modules/reception/index.ts`, `app/dashboard/page.tsx`, `app/dashboard/page.test.tsx` · depende de: T3, T4 · secuencial

## Fases siguientes (specs propias)

Agenda, Pacientes, Psicólogos, Pagos, Servicios, Campañas, asistente y PWA. Cada una convierte su entrada "Pronto" en enlace.

## Preguntas abiertas

Ordenadas por cuánto bloquean. En 2 a 6 la spec ya propone una respuesta: aprobarla la acepta.

1. **Bloquea empezar.** Falta validar y commitear `brand-visual-identity`. Sin marcar: CA-05 y CA-20 (parecido y legibilidad del logo), CA-08 (temas y foco), CA-13 (peso y favicon), CA-14 a CA-16 y CA-18 (logo en el menú). ¿Lo validas antes de esta fase?
2. **Menú.** ¿Se aceptan las seis entradas del prototipo como "Pronto", visibles y no clicables, debajo de "Usuarios"? `05` §3 propone además Recepción, Contrataciones y Servicios documentarios, que aquí no aparecen.
3. **Inicio.** ¿Se confirma que reemplaza el resumen de cuenta (perfil y configuración quedan en el menú de cuenta)?
4. **A quién se llama.** Como el paciente no tiene datos de contacto (DEC-03), "Llamar" marca al cliente que paga. ¿Es correcto, también si el paciente es adulto y paga otra persona?
5. **"Sin confirmar".** El handoff prevé un recordatorio 24 h antes, pero no la confirmación de asistencia ni sus canales ni el registro de intentos. Aquí se muestra como ejemplo y sin acciones.
6. **"Por cobrar".** ¿Qué saldos debe mostrar recepción? Las cuotas posteriores (P01) siguen sin definir; aquí se listan saldos de ejemplo sin operar sobre ellos.
7. **Antes de usar datos reales (no bloquea esta fase).** Cualquier usuario con `dashboard:view` vería todos los pacientes y saldos. Falta INC-01: roles de MADRE y que cada psicólogo vea solo lo suyo.
8. **Fases siguientes.** Siguen sin decidir: si una cancelación tardía hace perder la sesión, cómo se tratan feriados y días cerrados (aquí "Mañana" es un rótulo de ejemplo), y los avisos con la app cerrada (Web Push).
9. **Celular.** El prototipo usa una barra inferior; aquí se mantiene el menú desplegable del template. ¿Basta para esta entrega?

## Definition of Done

AC de la Fase 1 con evidencia en el veredicto del reviewer; lo no ejecutado de la matriz figura como NO EJECUTADO con su motivo.
