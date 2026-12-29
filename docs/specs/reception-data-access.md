# Recepción: pacientes, teléfonos y saldos solo con `agenda:read-all`

- Módulo: reception
- Estado: aprobado
- ID: SPEC-reception-data-access
- Riesgo: medio (cambia quién ve pacientes, teléfonos y saldos, hoy ficticios; toca el menú compartido; reemplaza partes de specs aprobadas)
- Ruta: SDD-ADVANCED (disparador: autorización, roles y permisos; datos personales, de salud y pagos)
- Fase actual: Fase 1
- Depende de: `reception-home`, `reception-home-calls-per-day` y `reception-agenda`, ya integradas en `main`.

## Objetivo

Que solo quien atiende en recepción o administra vea pacientes, teléfonos y saldos.

Pedido del usuario: «Inicio y Agenda muestran pacientes, teléfonos y saldos solo con agenda:read-all; user y psychologist no ven esos datos.»

Las dos pantallas ya existen. Esta spec restringe el acceso; no las reconstruye.

## Alcance y reglas

- Incluye:
  - Menú, Inicio y Agenda según el permiso `agenda:read-all`.
  - Mensaje en Inicio para los roles sin ese permiso.
  - Que los datos salgan del código que se envía al navegador y lleguen solo desde el servidor a los roles con permiso, incluido el buscador.
- No incluye:
  - Permisos o roles nuevos, ni cambios en `lib/roles.ts` o en la autenticación.
  - La vista "solo lo mío" del psicólogo (`agenda:read-own`).
  - Base de datos, API o persistencia; búsqueda de pacientes en el servidor.
  - Cambios en lo que ven los roles con permiso.
  - Cambios en "Próximamente", en "Usuarios" o en el menú de cuenta.

Reglas:

- RN-01: pacientes, clientes, teléfonos, documentos, citas y saldos solo se muestran con `agenda:read-all` (hoy `reception`, `admin` y `superadmin`).
- RN-02: sin `agenda:read-all`, la entrada "Agenda" no aparece en el menú.
- RN-03: sin `agenda:read-all`, `/dashboard/agenda` no se abre: la ruta exige `requirePermission("agenda:read-all")`, que redirige a `/` y de ahí a `/dashboard`.
- RN-04: sin `agenda:read-all`, `/dashboard` mantiene `requirePermission("dashboard:view")` y muestra solo el título "Inicio" y este mensaje: "Todavía no hay información para mostrar con tu usuario. No es un error. Si necesitas ver pacientes o la agenda, pídeselo a un administrador." Sin "Datos de prueba", buscador ni "Por hacer".
- RN-05: la decisión se toma en el servidor. Sin permiso no se envía al navegador ningún dato de pacientes, clientes, citas ni saldos, ni en la respuesta ni en los archivos JavaScript. El buscador no se renderiza.
- RN-06: con `agenda:read-all`, Inicio y Agenda se ven y funcionan igual que hoy. El buscador sigue filtrando en el navegador, con los datos que le entrega el servidor.

## Actores y matriz de acceso

Roles actuales de `lib/roles.ts`; no se crea ninguno.

| Actor o rol | Menú "Agenda" | `/dashboard` | `/dashboard/agenda` | Condición |
|---|---|---|---|---|
| Sin sesión | — | No, va a `/sign-in` | No, va a `/sign-in` | — |
| Sesión sin acceso activo | — | No, va a `/` | No, va a `/` | — |
| `user` | No | Solo el mensaje de RN-04 | No, va a `/` | `dashboard:view` |
| `psychologist` | No | Solo el mensaje de RN-04 | No, va a `/` | `dashboard:view`; `agenda:read-own` no basta |
| `reception`, `admin`, `superadmin` | Sí | Buscador y "Por hacer" | Sí | `agenda:read-all` |

La marca "atiende como psicólogo" no cambia la matriz: solo suma permisos propios a quien ya es personal.

## Lo que esta spec sustituye

Las specs firmadas no se editan. Lo que no se nombra aquí sigue vigente.

`docs/specs/reception-home.md`:

- Matriz de acceso, fila "`user`, `admin`, `superadmin` · Ver Inicio": el contenido de Inicio pasa a depender de `agenda:read-all`.
- RN-01 y AC-01 a AC-08: aplican solo con `agenda:read-all`.
- RN-09: se mantiene el permiso de la ruta y se suma la condición de RN-04.
- "Contratos y datos" y "No funcionales · Privacidad": los datos ya no los importan los componentes de navegador; llegan del servidor.
- `TodoList` y `PatientSearch` dejan de usar datos de prueba por defecto.

`docs/specs/reception-home-calls-per-day.md`:

- Sus requisitos y criterios aplican solo con `agenda:read-all`. El límite de 3 por día no cambia. En sus pruebas solo cambia cómo se entregan los datos.

`docs/specs/reception-agenda.md`:

- RN-08 y AC-09, "visible para todos los roles": "Agenda" solo es visible con `agenda:read-all`.
- RN-09, matriz de acceso y "No se crean permisos": la ruta pasa de `dashboard:view` a `agenda:read-all` (permiso que ya existe). La fila `user`, `admin`, `superadmin` se sustituye por la matriz de arriba.
- RN-01 a RN-07 y AC-01 a AC-08: "usuario con acceso" significa con `agenda:read-all`.
- "Contratos y datos": cambian `AgendaViewProps`, `findPeople` y `AppointmentCardProps`.
- AC-14 y "`TodoList.test.tsx`: sin cambios": la prueba se adapta a las nuevas props, sin perder casos de comportamiento.
- Pregunta abierta 5: resuelta en lo que respecta a ocultar la agenda completa.

Pruebas vigentes que cambian:

- CA-52 (`lib/navigation.test.ts`, lista exacta): "Agenda" pasa a tener `permission: "agenda:read-all"`, y `user` solo ve "Inicio". El orden no cambia.
- `app/dashboard/page.test.tsx` y `app/dashboard/agenda/page.test.tsx`: su actor deja de ser `user` para los casos que esperan datos.

## Diseño y dependencias

Rutas:

- `app/dashboard/page.tsx` · existente: toma el actor de `requirePermission("dashboard:view")` y con `can(actor.role, "agenda:read-all", actor.isPsychologist)` compone `<ReceptionHome />` o `<ReceptionNoAccess />` (mismo patrón que `app/dashboard/users/page.tsx`).
- `app/dashboard/agenda/page.tsx` · existente: `requirePermission("agenda:read-all")` y `<AgendaScreen />`.

Menú:

- `lib/navigation.ts` · existente: `permission: "agenda:read-all"` en "Agenda". `visibleNavItems` y `AppSidebar.tsx` no cambian.

Módulo `modules/reception/`:

- `data/sample.ts` · existente: suma `import "server-only"`, para que el build falle si un componente de navegador lo importa.
- `utils/findPeople.ts` · existente: recibe pacientes y clientes; deja de importar los datos.
- `components/AppointmentCard.tsx` · existente: recibe `people` ya resuelto.
- `components/TodoList.tsx`, `PatientSearch.tsx`, `AgendaView.tsx` · existentes: reciben los datos por props.
- `components/ReceptionHome.tsx` · existente, servidor: lee los datos de prueba y se los pasa al buscador y a "Por hacer".
- `components/AgendaScreen.tsx` · nuevo, servidor: lee los datos y compone `AgendaView`. Hace falta porque `AgendaView` es de navegador y `app/` no puede importar archivos internos del módulo.
- `components/ReceptionNoAccess.tsx` · nuevo, servidor: título y mensaje de RN-04. `UsersNoAccess` es de otro módulo y tiene textos propios.
- `index.ts` · existente: exporta `ReceptionHome`, `ReceptionNoAccess` y `AgendaScreen`; deja de exportar `AgendaView`.

Sin componentes shadcn nuevos, hooks, services, schemas, stores ni paquetes. `server-only` ya se usa en `lib/auth.ts`.

## Contratos y datos

Sin API ni tablas. Los tipos de `reception.types.ts` no cambian.

```ts
function findPeople(patientId: string, patients: Patient[], clients: Client[]): PatientMatch | null;
type AppointmentCardProps = { appointment: Appointment; people: PatientMatch };
type TodoListProps = { appointments: Appointment[]; balances: Balance[]; patients: Patient[]; clients: Client[] };
type PatientSearchProps = { patients: Patient[]; clients: Client[] };
type AgendaViewProps = { appointments: Appointment[]; patients: Patient[]; clients: Client[] };
```

Se conserva el comportamiento actual: una cita o saldo sin paciente o cliente conocido no se muestra, y en Agenda tampoco se cuenta.

## No funcionales

- Privacidad: solo datos inventados (el repositorio es público).
- Celular: el mensaje de RN-04 se lee a 390 px sin desplazamiento horizontal.
- Textos en español llano, identificadores en inglés, colores solo por tokens.

## Fallos, seguridad y recuperación

| Fallo o amenaza | Detección | Respuesta | Recuperación |
|---|---|---|---|
| Escribir `/dashboard/agenda` sin permiso | `requirePermission("agenda:read-all")` | Redirige, sin renderizar datos | No aplica |
| Datos incluidos en el JavaScript del navegador | `import "server-only"` y AC-07 | Falla el build o la revisión | Pasar los datos por props |
| El mensaje se toma por un error | Texto de RN-04 | Dice que no es un error | Pedir acceso a un administrador |
| Personal de recepción con rol `user` pierde la vista | Validación manual | Ve el mensaje de RN-04 | Un administrador cambia su rol |
| Datos reales en un repositorio público | Revisión del diff | Bloquea la aceptación | Retirar antes de commitear |

## Criterios de aceptación

Todos pertenecen a la Fase 1.

- [ ] AC-01 (RN-02, negativo) Dado un `user` o `psychologist`, cuando abre el menú expandido o el de celular, entonces no aparece "Agenda".
- [ ] AC-02 (RN-02) Dado un `reception`, `admin` o `superadmin`, entonces "Agenda" aparece en el mismo lugar que hoy y lleva a `/dashboard/agenda`.
- [ ] AC-03 (RN-03, negativo) Dado un `user` o `psychologist`, cuando entra a `/dashboard/agenda`, entonces es redirigido a `/`, termina en `/dashboard` y la agenda no se renderiza.
- [ ] AC-04 (RN-04, negativo) Dado un `user` o `psychologist`, cuando entra a `/dashboard`, entonces ve "Inicio" y el mensaje de RN-04, sin "Datos de prueba", buscador, "Por hacer" ni dato alguno.
- [ ] AC-05 (RN-01, RN-06) Dado un `reception`, `admin` o `superadmin`, cuando entra a `/dashboard` y a `/dashboard/agenda`, entonces ve y usa buscador, "Por hacer" y Agenda igual que antes.
- [ ] AC-06 (RN-03, RN-04, negativo) Dado un usuario sin sesión o sin acceso activo, cuando entra a cualquiera de las dos rutas, entonces es redirigido como hoy y no se renderiza nada de ellas.
- [ ] AC-07 (RN-05, negativo) Dado el resultado de `npm run build`, cuando se busca en `.next/static` los nombres y teléfonos de `data/sample.ts`, entonces no hay ninguna coincidencia.
- [ ] AC-08 (RN-05, negativo) Dado un `user` o `psychologist`, cuando carga `/dashboard`, entonces ninguna respuesta de red contiene nombres, teléfonos, documentos ni montos de los datos de prueba.

## Trazabilidad

| RN | Contrato o tabla | AC | Prueba |
|---|---|---|---|
| RN-01 | `PERMISSIONS["agenda:read-all"]` | AC-04, AC-05 | `app/dashboard/page.test.tsx` |
| RN-02 | `NAV_ITEMS` | AC-01, AC-02 | `lib/navigation.test.ts`, smoke manual |
| RN-03 | — | AC-03, AC-06 | `app/dashboard/agenda/page.test.tsx` |
| RN-04 | — | AC-04, AC-06 | `app/dashboard/page.test.tsx` |
| RN-05 | props del módulo | AC-07, AC-08 | Build y búsqueda, smoke de red |
| RN-06 | `TodoListProps`, `PatientSearchProps`, `AgendaViewProps` | AC-05 | Pruebas de `modules/reception/` |

## Matriz de pruebas

| Cambio | Unit | Integración | E2E / manual | Seguridad | Migración / rollback |
|---|---|---|---|---|---|
| Menú | Por los cinco roles | No | Smoke en escritorio y 390 px | Negativo `user` y `psychologist` | No |
| Acceso a Inicio y Agenda | Páginas por rol | No | Smoke con un rol sin permiso y uno con permiso | Negativo por URL, sin sesión | No |
| Datos solo desde el servidor | Componentes con props | No | Red del navegador | Búsqueda en `.next/static` | No |

## Tests

- `lib/navigation.test.ts`: CA-52 con el nuevo permiso; `user` y `psychologist` ven solo "Inicio"; `reception` ve "Inicio" y "Agenda"; `admin` y `superadmin` ven las tres.
- `app/dashboard/page.test.tsx`: `it.each` de los cinco roles: con permiso, contenido y orden actuales; sin permiso, mensaje y ausencia de buscador, "Por hacer" y datos. Se mantienen los casos de redirección.
- `app/dashboard/agenda/page.test.tsx`: exige `agenda:read-all`; renderiza en el orden actual; no renderiza si el permiso rechaza.
- `findPeople.test.ts`: los tres casos actuales con pacientes y clientes como argumentos.
- `TodoList.test.tsx`, `PatientSearch.test.tsx`, `AgendaView.test.tsx`: mismos casos, con datos por props. Los casos "usa los datos de prueba por defecto" se eliminan; los cubren las pruebas de página.
- Toda prueba que importe `data/sample` necesita `vi.mock("server-only", () => ({}))`.

## Plan de tareas

### Fase 1

Cinco tareas, 20 archivos. La fase se entrega completa: el tipado solo cierra al terminar T5.

- [ ] T1 — Menú con permiso · archivos: `lib/navigation.ts`, `lib/navigation.test.ts` · depende de: — · secuencial (archivo compartido)
- [ ] T2 — Datos solo de servidor y tarjeta sin datos propios · archivos: `modules/reception/data/sample.ts`, `modules/reception/utils/findPeople.ts`, `modules/reception/utils/findPeople.test.ts`, `modules/reception/components/AppointmentCard.tsx` · depende de: — · secuencial (base)
- [ ] T3 — Componentes de Inicio por props y mensaje sin acceso · archivos: `modules/reception/components/TodoList.tsx`, `modules/reception/components/TodoList.test.tsx`, `modules/reception/components/PatientSearch.tsx`, `modules/reception/components/PatientSearch.test.tsx`, `modules/reception/components/ReceptionNoAccess.tsx` · depende de: T2 · paralelo
- [ ] T4 — Agenda por props · archivos: `modules/reception/components/AgendaView.tsx`, `modules/reception/components/AgendaView.test.tsx`, `modules/reception/components/AgendaScreen.tsx` · depende de: T2 · paralelo
- [ ] T5 — Componer y proteger las rutas · archivos: `modules/reception/components/ReceptionHome.tsx`, `modules/reception/index.ts`, `app/dashboard/page.tsx`, `app/dashboard/page.test.tsx`, `app/dashboard/agenda/page.tsx`, `app/dashboard/agenda/page.test.tsx` · depende de: T1, T3, T4 · secuencial

## Preguntas abiertas

Cada una trae una respuesta propuesta; aprobar la spec la acepta.

1. **Texto del mensaje.** ¿Sirve el de RN-04, igual para `user` y `psychologist`? Propuesta: sí.
2. **Tamaño de la fase.** Son 20 archivos frente a la guía de ~15. Sacar los datos del JavaScript del navegador explica la mayor parte, con cambios mecánicos. Propuesta: una sola fase. La alternativa, solo ocultar en el servidor (unos 8 archivos), no cumple RN-05 ni AC-07.
3. **"Próximamente" sin permiso.** `user` y `psychologist` seguirían viendo Pacientes y Pagos como "Pronto", sin enlace ni datos. Propuesta: no cambiarlo aquí.
4. **Roles del personal.** ¿Quienes atienden recepción tienen ya el rol `reception`, `admin` o `superadmin`? Propuesta: comprobarlo antes de liberar; asignar roles no requiere código.

## Definition of Done

AC de la Fase 1 con evidencia en el veredicto del reviewer; lo no ejecutado de la matriz figura como NO EJECUTADO con su motivo.
