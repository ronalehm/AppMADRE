# Recepción: Agenda de hoy y mañana (solo lectura)

- Módulo: reception
- Estado: aprobado
- ID: SPEC-reception-agenda
- Riesgo: medio (muestra pacientes, servicios y teléfonos, aunque son ficticios; toca el menú compartido; reemplaza parte de una spec aprobada)
- Ruta: SDD-ADVANCED (disparador: datos personales y de salud)
- Fase actual: Fase 1
- Depende de: `reception-home` Fase 1, implementada en este worktree pero sin commit y con AC-10, 11, 12 y 14 sin marcar. Antes de T1 el usuario la valida y una persona autorizada la commitea.

## Objetivo

Que recepción, sin ser experta en computadoras, vea en una sola pantalla quién viene hoy y mañana, a qué hora y con qué psicólogo, para responder en el mostrador o por teléfono, en escritorio y celular.

Pedido del usuario: «incluir la agenda».

## Alcance y reglas

- Incluye:
  - Pantalla "Agenda" en `/dashboard/agenda`, de solo lectura, con todas las citas de hoy y de mañana.
  - Cambio de día (Hoy / Mañana) y filtro por psicólogo.
  - La entrada "Agenda" del menú pasa de "Pronto" a enlace.
  - Los mismos datos ficticios que usa Inicio.
  - Uso en escritorio y en celular (390 px).
- No incluye:
  - Base de datos, API ni persistencia.
  - Roles, permisos o cambios de autenticación.
  - Acciones que escriban: agendar, confirmar, reprogramar, cancelar, registrar asistencia, cobrar, enviar recordatorios.
  - Estados de cita, confirmación o asistencia, cuotas y saldos.
  - Vistas semana y mes, otras fechas, libre/ocupado, disponibilidad y horarios libres (DEC-34, fase posterior).
  - Series recurrentes, fecha límite del cronograma, duración de la cita y citas compartidas de pareja o familia.
  - Detalle de cita (UI-12), buscador dentro de Agenda y cambios en lo que muestra Inicio.

Reglas. Solo RN-03 viene de decisiones registradas; el resto es diseño propuesto, tomado del prototipo como ejemplo (vista "Hoy y mañana"), no como decisión aprobada.

- RN-01: `/dashboard/agenda` muestra, en este orden, el título "Agenda", el aviso "Datos de prueba", el selector de día, el filtro de psicólogo y las citas.
- RN-02: el selector ofrece "Hoy" y "Mañana", empieza en "Hoy" y siempre hay uno marcado. Se listan todas las citas del día elegido, ordenadas por hora, sin distinguir si tienen o no confirmación (DEC-26: las sesiones quedan confirmadas desde la contratación).
- RN-03: paciente (recibe el servicio) y cliente (paga) son datos distintos. El paciente no tiene celular ni correo (DEC-02 a DEC-04).
- RN-04: cada cita muestra hora, paciente, servicio, psicólogo, nombre y teléfono del cliente y un enlace "Llamar" (`tel:`). No muestra diagnósticos, documentos, montos ni estados, y no ofrece ninguna otra acción.
- RN-05: el filtro "Psicólogo" empieza en "Todos", lista una sola vez cada psicólogo presente en las citas y se mantiene al cambiar de día.
- RN-06: sobre la lista se indica la cantidad mostrada ("1 cita", "5 citas"). Sin citas para el día y filtro elegidos, muestra "No hay citas".
- RN-07: la lista muestra todas las citas, sin "Ver N más".
- RN-08: en el menú, "Agenda" es un enlace debajo de "Usuarios", visible para todos los roles, marcado como activo en su pantalla. "Próximamente" conserva Pacientes, Psicólogos, Pagos, Servicios y Campañas.
- RN-09: la ruta exige `requirePermission("dashboard:view")`. No se crean permisos.
- RN-10: textos en español llano, identificadores en inglés, colores solo por tokens, datos inventados (el repositorio es público).

## Actores y matriz de acceso

| Actor o rol | Recurso o acción | Permitido | Condición |
|---|---|---|---|
| Sin sesión | `/dashboard/agenda` | No | Va a `/sign-in` |
| Sesión sin acceso activo en la app | `/dashboard/agenda` | No | Va a `/` |
| `user`, `admin`, `superadmin` | Ver Agenda | Sí | `dashboard:view` |
| Cualquiera | Modificar citas | No | No existe la acción |

### Lo que esta spec sustituye

La spec firmada `docs/specs/reception-home.md` no se edita. Se sustituye solo:

- De su RN-08 y AC-10: "Agenda" deja de estar en "Próximamente", que pasa de seis a cinco entradas.
- De su frase "`NAV_ITEMS` no cambia" y de la prueba CA-52 (lista exacta): `NAV_ITEMS` suma "Agenda" al final. "Usuarios" sigue inmediatamente después de "Inicio".

## Diseño y dependencias

- Ruta: `app/dashboard/agenda/page.tsx` · nuevo (ruta nueva); solo llama a `requirePermission` y compone `<AgendaView />`. Reutiliza `app/dashboard/layout.tsx` y `app/dashboard/loading.tsx`.
- `lib/navigation.ts` · existente: mueve "Agenda" (icono `CalendarDays`) de `UPCOMING_MODULES` a `NAV_ITEMS`. `AppSidebar.tsx` no cambia, ya recorre ambas listas.
- Módulo `modules/reception/` · existente:
  - `components/AgendaView.tsx` · nuevo, cliente (estado de día y psicólogo); no existe una vista de citas completa.
  - `components/AppointmentCard.tsx` · nuevo por extracción: es el `CallItem` privado de `TodoList.tsx`, que pasan a usar ambas pantallas, sin cambiar lo que muestra.
  - `utils/findPeople.ts` · nuevo por extracción de la función homónima de `TodoList.tsx`.
  - `index.ts` · existente: exporta `AgendaView`.
  - `data/sample.ts` y `types/reception.types.ts` · existentes, sin cambios.
- UI: `ToggleGroup` (día), `Select` y `Label` (psicólogo), `Card`, `Badge`, `buttonVariants`: todos shadcn (instalado). No se instala nada. `Calendar` de shadcn no hace falta para dos días.
- Sin hooks, services, schemas ni stores. Sin paquetes ni integraciones nuevas.

## Contratos y datos

Sin API ni tablas. Se reutilizan `Appointment` (`day: "today" | "tomorrow"`), `Patient` y `Client` tal como están.

```ts
type AgendaViewProps = { appointments?: Appointment[] }; // por defecto SAMPLE_APPOINTMENTS
function findPeople(patientId: string): PatientMatch | null;
type AppointmentCardProps = { appointment: Appointment };
```

## No funcionales

- Privacidad: solo datos inventados. Con datos reales, el filtro por rol y psicólogo deberá aplicarse en el servidor.
- Celular: a 390 px sin desplazamiento horizontal; selector, filtro y "Llamar" con al menos 44 px de alto.
- Accesibilidad: selector y filtro con nombre accesible, usables con teclado, foco visible; la opción marcada no se distingue solo por color.

## Fallos, seguridad y recuperación

| Fallo o amenaza | Detección | Respuesta | Recuperación |
|---|---|---|---|
| Acceso sin sesión o sin acceso activo | `requirePermission` | Redirige | Iniciar sesión o pedir invitación |
| Datos reales en un repositorio público | Revisión del diff | Bloquea la aceptación | Retirar antes de commitear |
| Los datos de prueba se toman por reales | Aviso "Datos de prueba" | Teléfonos no marcables | No aplica |
| Cita que apunta a un paciente o cliente inexistente | `findPeople` devuelve `null` | No se muestra ni se cuenta | Corregir los datos |
| Inicio cambia al extraer la tarjeta | Pruebas actuales de `TodoList` | Bloquea T2 | Revertir la extracción |

## Criterios de aceptación

Todos pertenecen a la Fase 1.

- [ ] AC-01 (RN-01) Dado un usuario con acceso, cuando entra a `/dashboard/agenda`, entonces ve "Agenda", "Datos de prueba", el selector de día, el filtro "Psicólogo" y las citas, en ese orden.
- [ ] AC-02 (RN-02) Dada la Agenda recién abierta, entonces "Hoy" está marcado y aparecen todas las citas de hoy, confirmadas o no, ordenadas por hora y ninguna de mañana.
- [ ] AC-03 (RN-02) Dado "Hoy" marcado, cuando elige "Mañana", entonces aparecen solo las citas de mañana, por hora; cuando vuelve a pulsar "Mañana", sigue marcado.
- [ ] AC-04 (RN-03, RN-04) Dada una cita cuyo cliente es otra persona, entonces muestra hora, paciente, servicio, psicólogo y el nombre y teléfono del cliente, y "Llamar" apunta a `tel:` de ese teléfono sin espacios.
- [ ] AC-05 (RN-04, negativo) Dada la Agenda, entonces no hay diagnósticos, documentos, montos, estados de cita ni botones para agendar, confirmar, reprogramar, cancelar, registrar asistencia o cobrar.
- [ ] AC-06 (RN-05) Dado el filtro, cuando elige un psicólogo y cambia de día, entonces solo aparecen sus citas de cada día; con "Todos" vuelven todas.
- [ ] AC-07 (RN-06) Dada una o varias citas visibles, entonces se indica "1 cita" o "N citas"; dado un día o filtro sin citas, entonces aparece "No hay citas" y ninguna tarjeta.
- [ ] AC-08 (RN-07) Dadas más de 3 citas en un día, entonces todas se ven sin abrir nada.
- [ ] AC-09 (RN-08) Dado el menú expandido o el de celular, entonces "Agenda" es un enlace debajo de "Usuarios" (o de "Inicio" si el rol no ve "Usuarios"), lleva a `/dashboard/agenda` y queda activo; "Próximamente" tiene las otras cinco.
- [ ] AC-10 (RN-09, negativo) Dado un usuario sin sesión, cuando entra a `/dashboard/agenda`, entonces va a `/sign-in`.
- [ ] AC-11 (RN-09, negativo) Dado `requirePermission` que rechaza, entonces la página no renderiza la Agenda.
- [ ] AC-12 (RN-10) Dado un ancho de 390 px y luego de escritorio, en tema claro y oscuro, entonces no hay desplazamiento horizontal, todo es legible y no hay colores fuera de tokens.
- [ ] AC-13 (RN-10) Dado el diff, entonces no hay nombres, documentos, teléfonos que parezcan reales ni credenciales.
- [ ] AC-14 (RN-03, regresión) Dado Inicio después de extraer la tarjeta, entonces las pruebas existentes de `TodoList` pasan sin modificarse.

## Trazabilidad

| RN | Contrato o tabla | AC | Prueba |
|---|---|---|---|
| RN-01 | — | AC-01 | `app/dashboard/agenda/page.test.tsx` |
| RN-02 | `Appointment` | AC-02, AC-03 | `AgendaView.test.tsx` |
| RN-03 | `Patient`, `Client`, `findPeople` | AC-04, AC-14 | `findPeople.test.ts`, `AgendaView.test.tsx`, `TodoList.test.tsx` |
| RN-04 | `AppointmentCardProps` | AC-04, AC-05 | `AgendaView.test.tsx` |
| RN-05 | `AgendaViewProps` | AC-06 | `AgendaView.test.tsx` |
| RN-06 | — | AC-07 | `AgendaView.test.tsx` |
| RN-07 | — | AC-08 | `AgendaView.test.tsx` |
| RN-08 | `NAV_ITEMS`, `UPCOMING_MODULES` | AC-09 | `lib/navigation.test.ts`, smoke manual |
| RN-09 | — | AC-10, AC-11 | `app/dashboard/agenda/page.test.tsx`, smoke sin sesión |
| RN-10 | `data/sample.ts` | AC-12, AC-13 | Smoke visual, revisión del diff |

## Matriz de pruebas

| Cambio | Unit | Integración | E2E / manual | Seguridad | Migración / rollback |
|---|---|---|---|---|---|
| Menú | Listas y roles | No | Smoke en escritorio y 390 px | Entradas por rol | No |
| Agenda | Día, filtro, orden, contador, vacío y página | No | Smoke en claro y oscuro, teclado | Negativo sin sesión y sin permiso | No |
| Extracción de la tarjeta | Pruebas actuales de `TodoList` | No | Smoke de Inicio | No | No |

## Tests

- `lib/navigation.test.ts`: se actualizan la lista de `NAV_ITEMS`, las rutas visibles para `user` y la lista de `UPCOMING_MODULES` (cinco, sin `href`).
- `findPeople.test.ts`: paciente con cliente distinto, paciente que es su propio cliente e id inexistente (`null`).
- `AgendaView.test.tsx`: día inicial, cambio de día, opción siempre marcada, orden por hora, inclusión de confirmadas y no confirmadas, datos y enlace `tel:`, ausencia de botones de acción, filtro que se mantiene entre días, "1 cita" y "N citas", "No hay citas", más de 3 sin `<details>` y datos por defecto.
- `page.test.tsx` de agenda: exige `dashboard:view`, renderiza en el orden de RN-01 y no renderiza si el permiso rechaza.
- `TodoList.test.tsx`: sin cambios; debe seguir pasando.

## Plan de tareas

### Fase 1

Requisito previo (no es tarea): Inicio validado y commiteado. Cuatro tareas, 11 archivos, en secuencia: T1 y T2 tocan base compartida y T3 y T4 dependen de la anterior.

- [ ] T1 — Menú: "Agenda" pasa a enlace · archivos: `lib/navigation.ts`, `lib/navigation.test.ts` · depende de: — · secuencial (archivo compartido)
- [ ] T2 — Extraer tarjeta de cita y `findPeople` · archivos: `modules/reception/utils/findPeople.ts`, `modules/reception/utils/findPeople.test.ts`, `modules/reception/components/AppointmentCard.tsx`, `modules/reception/components/TodoList.tsx` · depende de: — · secuencial (base)
- [ ] T3 — Vista de Agenda · archivos: `modules/reception/components/AgendaView.tsx`, `modules/reception/components/AgendaView.test.tsx` · depende de: T2 · secuencial
- [ ] T4 — Ruta `/dashboard/agenda` · archivos: `modules/reception/index.ts`, `app/dashboard/agenda/page.tsx`, `app/dashboard/agenda/page.test.tsx` · depende de: T1, T3 · secuencial

La fase se entrega completa: tras T1 solo, el enlace aún no tiene pantalla.

## Fases posteriores (no planificadas aquí)

Semana y libre/ocupado por psicólogo (UI-11, DEC-34), detalle y gestión de cita (UI-12) y programación de citas. Requieren disponibilidad, datos reales y roles.

## Preguntas abiertas

Cada una trae una respuesta propuesta; aprobar la spec la acepta.

1. **"Sin confirmar" frente a DEC-26.** La RN-04 de `reception-home` lista "citas sin confirmar" (`confirmed: false`). DEC-26 confirma la reserva desde la contratación; no encontré definida una confirmación de asistencia, ni sus canales ni estados. ¿Existe como dato distinto de la reserva? Propuesta: la Agenda no la muestra; Inicio queda igual por ahora; si no existe, o si se define, se resuelve en una spec aparte que sustituya esa RN-04.
2. **Alcance de la vista.** `05` UI-11 pide día, semana y mes con libre/ocupado. Propuesta: Fase 1 solo "Hoy" y "Mañana"; el resto después.
3. **"Mañana" en días cerrados.** No está definido qué mostrar en fin de semana o feriado. Propuesta: con datos de prueba, "Mañana" es un rótulo sin fecha; definirlo antes de usar datos reales.
4. **Teléfono en la Agenda.** ¿Recepción debe ver el teléfono del cliente y "Llamar" en cada cita? Propuesta: sí, como en Inicio.
5. **Antes de usar datos reales (no bloquea).** Todo usuario con `dashboard:view`, incluido un psicólogo, vería la agenda completa. Propuesta: resolverlo con los roles de INC-01, para que cada psicólogo vea solo lo suyo.
6. **Menú en celular.** Según el código, el menú lateral no se cierra solo al tocar un enlace (comportamiento actual del template, no probado en navegador). Propuesta: no cambiarlo aquí; si molesta en la validación, se corrige como cambio aparte.

## Definition of Done

AC de la Fase 1 con evidencia en el veredicto del reviewer; lo no ejecutado de la matriz figura como NO EJECUTADO con su motivo.
