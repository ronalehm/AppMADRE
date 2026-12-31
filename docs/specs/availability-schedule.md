# Profesionales y disponibilidad (INC-04A, UI-19)

- Módulo: availability
- Estado: aprobado
- ID: SPEC-availability-schedule
- Riesgo: medio (migración de esquema, control de acceso por registro propio y datos de personal)
- Ruta: SDD-ADVANCED (disparador: esquema de base de datos y migración; autorización y permisos)
- Fase actual: 1

## Objetivo

Registrar el horario semanal y los servicios habilitados de cada profesional, como base de la agenda (INC-04B, DEC-34), sin ficha de RRHH.

Fuentes: `11` INC-04A, `02` B04, `03` §3 (B04), `04` D07 (D08 solo como frontera), `05` UI-19, `10` DEC-34 y #7.

## Propuesta a aprobar: cómo se carga y se guarda el horario

El psicólogo puede armar su horario con bloques fijos, rango libre u horarios sueltos (decisión del usuario). La forma de guardarlo es una **propuesta del orquestador** que queda aprobada solo si se aprueba esta spec:

- Se persisten siempre intervalos inicio-fin por día de la semana. No se guarda el "modo" usado.
- Rango libre es un intervalo largo; horarios sueltos son varios intervalos.
- Los bloques fijos son una ayuda de la pantalla: con desde, hasta y un largo en minutos que elige quien carga, genera intervalos consecutivos, que después se editan o quitan como cualquier otro.

## Alcance y reglas

- Incluye: horario semanal recurrente por profesional; servicios del catálogo habilitados por profesional; historial de cambios de ambos, con consulta en pantalla.
- No incluye: ficha de RRHH, tarifas, honorarios ni especialidad; duración por servicio (#7 sigue abierto para INC-04B e INC-06); citas, agenda, libre/ocupado, reservas, superposición ni cronograma (D08, INC-04B e INC-06); excepciones por fecha (feriados, vacaciones) o vigencias; descansos automáticos entre bloques; alta de profesionales (se hace en Usuarios); cambios en `modules/patients`, admisión, `modules/users`, `modules/catalog`, `lib/roles.ts` o `AppSidebar`.

Reglas:

- RN-01: es profesional una fila de `app_users` no revocada que tiene rol `psychologist`, o rol `reception`, `admin` o `superadmin` con la marca «También atiende como psicólogo». La marca en `user` no cuenta.
- RN-02: con `availability:submit-own` se ve y edita solo el horario propio. Con `availability:submit-any`, el de cualquier profesional. El permiso y el registro se comprueban en el servidor en cada llamada.
- RN-03: el horario es una lista de `{ día 1..7 (lunes = 1), inicio "HH:MM", fin "HH:MM" }` con fin posterior a inicio, sin cruzar medianoche.
- RN-04: dos intervalos del mismo día no se superponen. Pueden ser contiguos y no se fusionan.
- RN-05: se guarda la semana completa. Si el horario guardado ya no es el que se cargó en pantalla, el guardado se rechaza.
- RN-06: el generador de bloques crea solo bloques completos (el resto se descarta) en los días elegidos; si alguno se superpone con lo ya cargado, no se agrega ninguno.
- RN-07: los servicios habilitados se editan solo con `availability:submit-any`; el psicólogo ve los suyos en lectura (valor propuesto, ver Preguntas abiertas).
- RN-08: solo se puede habilitar un servicio activo. Uno ya habilitado que se desactiva se conserva, se muestra como «Inactivo» y puede quitarse.
- RN-09: todo cambio de horario o de servicios registra quién, cuándo, valor anterior y valor nuevo, en la misma sentencia que el cambio. Guardar sin cambios no registra nada. La aplicación nunca actualiza ni borra el historial.
- RN-10: ve el historial de un profesional quien puede ver su horario según RN-02.

## Actores y matriz de acceso

«Marcado» es recepción, admin o superadmin con la marca de psicólogo; como tiene `submit-any`, su fila es la de recepción y además figura como profesional.

| Actor | Horario propio | Horario ajeno | Editar servicios habilitados | Historial |
|---|---|---|---|---|
| Psicólogo | Ver y editar | No | No (solo ver los suyos) | Solo el propio |
| Recepción, admin, superadmin (marcados o no) | Ver y editar (si es profesional) | Ver y editar | Sí | Cualquiera |
| Usuario (`user`), sin sesión o cuenta no activa | No | No | No | No |

No se crean permisos: se reutilizan `availability:submit-own` y `availability:submit-any` de `lib/roles.ts`.

## Diseño y dependencias

### Rutas

- `app/dashboard/availability/page.tsx` (nuevo), única para todos los roles:
  - `requirePermission("dashboard:view")`; con `submit-any` muestra el selector de profesional y lee `?professional=<id>`; con `submit-own` usa siempre `actor.id` e ignora el parámetro; sin ninguno, `redirect("/")`.
  - Antes de escribirla, leer la guía de páginas y `searchParams` en `node_modules/next/dist/docs/`.

### Navegación

- `lib/navigation.ts` (existente, solo datos): dos entradas con el mismo `href` `/dashboard/availability`, al final: «Mi horario» (`availability:submit-own`) y «Disponibilidad» (`availability:submit-any`), icono `CalendarClock` de `lucide-react`. Ningún rol tiene ambos permisos en la matriz, así que nunca se ven juntas ni se repite la `key` de `AppSidebar`.
- El caso actual de `lib/navigation.test.ts` «defaults to NAV_ITEMS» para admin y superadmin deja de valer (no ven «Mi horario») y se actualiza junto con las listas por rol.
- El «Psicólogos · Pronto» de `UPCOMING_MODULES` no se toca.

### Módulo `modules/availability/`

| Archivo | Origen | Fase |
|---|---|---|
| `types/availability.types.ts` | nuevo | 1 |
| `schemas/availability.schema.ts` | nuevo | 1 |
| `services/availability.service.ts` (`server-only`) | nuevo | 1 |
| `actions/availability.actions.ts` | nuevo, patrón de `modules/catalog/actions` | 1 |
| `components/AvailabilityView.tsx` (selector y editor semanal) | nuevo: no existe editor de horarios en el proyecto ni en shadcn | 1 |
| `index.ts` y `server.ts` | nuevos, mismo patrón que `modules/catalog` | 1 |
| `utils/generateBlocks.ts` | nuevo | 2 |
| `components/ProfessionalServices.tsx` | nuevo: relación propia de este dominio | 2 |
| `components/AvailabilityHistorySheet.tsx` | nuevo: `CatalogHistorySheet` es interno de `catalog` y está atado a sus datos | 3 |

### Componentes de UI

Todos ya instalados: `Button`, `Card`, `Input` (con `type="time"` nativo), `Label`, `Select`, `Switch` (servicios habilitados y días del generador), `Badge`, `Sheet` (historial). No se instala nada ni se agregan dependencias. Existe `@shadcn/checkbox`, pero `Switch` alcanza.

### Frontera con el catálogo

La página obtiene los servicios activos con `listCatalogServices()` de `@/modules/catalog/server` (API pública) y los pasa como props. El servicio de `availability` lee de `catalog_services` solo nombre y estado de los habilitados; el psicólogo no ve precios.

## Contratos y datos

### Contratos (fase indicada)

```ts
// 1
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const intervalSchema = z.strictObject({ weekday: z.number().int().min(1).max(7), start: time, end: time });
// Refinements: end > start; no overlap within a weekday. Output sorted by weekday, start.
const scheduleSchema = z.array(intervalSchema).max(500);
const saveScheduleSchema = z.strictObject({
  professionalId: z.uuid(),
  intervals: scheduleSchema,
  expected: scheduleSchema, // what the screen loaded
});

// 2
const saveServicesSchema = z.strictObject({
  professionalId: z.uuid(),
  serviceIds: z.array(z.number().int().positive()), // unique, sorted
  expected: z.array(z.number().int().positive()),
});

// 3
const historySchema = z.strictObject({ professionalId: z.uuid() });

type ActionResult = { ok: true } | { ok: false; error: string };
type Professional = { id: string; name: string }; // first + last name, else email
```

- Server actions: `saveScheduleAction(input)` (1), `saveServicesAction(input)` (2), `getAvailabilityHistoryAction(input)` (3, últimos 50, más reciente primero). Revisan sesión y permiso, luego el schema, y revalidan `/dashboard/availability`.
- Lecturas en `server.ts`: `listProfessionals()`, `getProfessional(id)` (null si no es profesional), `getSchedule(professionalId)` (1), `listProfessionalServices(professionalId)` (2).
- Mensajes: falta de permiso o error inesperado, «No se pudo completar la acción. Inténtalo de nuevo.»; superposición, «Hay horarios que se superponen.»; fin no posterior, «La hora de fin debe ser posterior a la de inicio.»; dato desactualizado, «El horario cambió mientras tanto. Recarga la página.» (servicios: «Los servicios cambiaron mientras tanto. Recarga la página.»).
- Solo se registra en consola el código del error.

### Migración `0011_availability.sql` (fase 1, número reservado; 0012 es de INC-05)

Crea las tres tablas de una vez, con down manual en comentario (patrón de 0008 a 0010). Solo crea tablas; no modifica ni borra datos existentes.

- `availability_schedules`: `professional_id uuid primary key references app_users(id) on delete cascade`, `intervals jsonb not null` (arreglo), `updated_at timestamptz not null default now()`.
- `professional_services`: `professional_id uuid primary key references app_users(id) on delete cascade`, `service_ids integer[] not null`, `updated_at`. Sin FK por elemento: el catálogo desactiva, no borra.
- `availability_changes`: `id bigint identity primary key`, `professional_id uuid not null` (sin FK, para que sobreviva), `entity text check in ('schedule','services')`, `actor_id text not null check (btrim(actor_id) <> '')`, `changed_at timestamptz default now()`, `before jsonb not null`, `after jsonb not null`; índice `(professional_id, changed_at desc)`.

Una fila por profesional con la semana completa permite reemplazarla e historiarla en una sola sentencia atómica (upsert condicionado a `intervals = expected` más insert del historial en un CTE), sin transacción interactiva, que el driver HTTP no ofrece. Alternativa descartada: una fila por intervalo, que da constraints en la base pero exige coordinar borrado, inserción y concurrencia. INC-04B puede expandir el arreglo con `jsonb_to_recordset`.

Ni esta spec ni su aprobación autorizan aplicar la migración en una base real o compartida: requiere orden expresa. La UAT necesita que esté aplicada en la base de pruebas.

## No funcionales

- Privacidad: el selector muestra solo nombre (o correo si la cuenta invitada no tiene nombre); no expone ids de Clerk ni otros datos de usuarios.
- Accesibilidad: cada campo de hora y cada botón de quitar tiene etiqueta con día y posición.
- Horas locales del centro, sin zona horaria: es un patrón semanal, no una fecha.

## Fallos, seguridad y recuperación

| Fallo o amenaza | Detección | Respuesta | Recuperación |
|---|---|---|---|
| Psicólogo envía el id de otro (IDOR) | Comprobación de RN-02 en la acción y la página | Rechazo genérico, sin escribir | No requiere |
| Id que no es profesional | Condición de RN-01 en la sentencia de escritura | Rechazo genérico | No requiere |
| Dos personas guardan la misma semana | Condición sobre `expected` | Se rechaza el segundo guardado | Recargar y repetir |
| Error de base de datos | Excepción en el servicio | Mensaje genérico; no queda cambio sin historial | Reintentar |
| Se elimina definitivamente una cuenta | Cascade | Se borran horario y servicios; el historial queda | No recuperable desde la aplicación |

## Criterios de aceptación

### Fase 1: horario semanal

- [x] AC-01 (RN-02) Dado un psicólogo, cuando abre «Mi horario», agrega intervalos y guarda, entonces al recargar ve los mismos intervalos ordenados por día y hora, sin selector de profesional.
- [x] AC-02 (RN-01, RN-02) Dada recepción o administración, cuando abre «Disponibilidad», entonces el selector lista solo profesionales según RN-01 (incluye marcados, excluye revocados y sin marca) y puede guardar el horario del elegido.
- [x] AC-03 (RN-02, negativo) Dado un psicólogo, cuando envía a la acción el id de otro profesional o abre la ruta con `?professional=<otro>`, entonces la escritura se rechaza y la página muestra solo lo propio.
- [x] AC-04 (RN-02, negativo) Dado un `user` o alguien sin sesión, cuando abre la ruta o llama a la acción, entonces se redirige o rechaza sin escribir.
- [x] AC-05 (RN-01, negativo) Dado un id de una cuenta que no es profesional, cuando recepción intenta guardar, entonces se rechaza.
- [x] AC-06 (RN-03, RN-04, negativo) Dado un intervalo con fin no posterior al inicio, hora mal formada, día fuera de 1..7 o superposición en el mismo día, cuando se guarda, entonces se rechaza con su mensaje y no cambia nada; dos intervalos contiguos sí se guardan separados.
- [x] AC-07 (RN-05, negativo) Dado un horario modificado por otra persona después de cargar la pantalla, cuando se guarda, entonces se rechaza con «El horario cambió mientras tanto. Recarga la página.».
- [x] AC-08 (RN-09) Dado un guardado con cambios, cuando termina, entonces existe una fila de historial con actor, fecha, profesional, `before` y `after`; un guardado sin cambios no crea ninguna.
- [x] AC-09 Dado cada rol, cuando ve el menú, entonces el psicólogo ve «Mi horario», recepción, admin y superadmin ven «Disponibilidad», y `user` ninguna.

### Fase 2: bloques fijos y servicios habilitados

- [ ] AC-10 (RN-06) Dado desde 09:00, hasta 12:00, largo 50 y los días lunes y miércoles, cuando se generan bloques, entonces cada día recibe 09:00-09:50, 09:50-10:40 y 10:40-11:30, sin guardar todavía.
- [ ] AC-11 (RN-06, negativo) Dado un largo no positivo o mayor que el rango, o un bloque que se superpone con lo cargado, cuando se generan, entonces no se agrega ninguno y se muestra un mensaje.
- [ ] AC-12 (RN-07, RN-09) Dada recepción o administración, cuando habilita o quita servicios de un profesional y guarda, entonces al recargar se ven así y queda una fila de historial `services` con anterior y nuevo.
- [ ] AC-13 (RN-07, negativo) Dado un psicólogo, cuando abre «Mi horario», entonces ve sus servicios sin controles de edición ni precios, y `saveServicesAction` rechaza su llamada aunque sea sobre sí mismo.
- [ ] AC-14 (RN-08, negativo) Dado un servicio inactivo o inexistente, cuando se intenta habilitar, entonces se rechaza; uno ya habilitado que se desactivó se muestra «Inactivo», se conserva al guardar otros cambios y puede quitarse.
- [ ] AC-15 (RN-05) Dados servicios modificados por otra persona después de cargar la pantalla, cuando se guarda, entonces se rechaza.

### Fase 3: consulta del historial

- [ ] AC-16 (RN-09, RN-10) Dado un profesional con cambios, cuando se abre «Historial», entonces se ven hasta 50, el más reciente primero, con quién (o «Usuario eliminado»), cuándo, y el valor anterior y nuevo en texto legible (días y horas; nombres de servicios).
- [ ] AC-17 (RN-10, negativo) Dado un psicólogo, cuando pide el historial de otro profesional, entonces se rechaza.

## Trazabilidad

Rutas de prueba relativas a `modules/availability/`, salvo indicación.

| RN | Contrato o tabla | AC | Prueba |
|---|---|---|---|
| RN-01 | `listProfessionals`, `getProfessional`, escritura | AC-02, AC-05 | `services/availability.service.test.ts` |
| RN-02 | acciones y página | AC-01 a AC-04 | `actions/availability.actions.test.ts`, `app/dashboard/availability/page.test.tsx` |
| RN-03, RN-04 | `intervalSchema`, `scheduleSchema` | AC-06 | `schemas/availability.schema.test.ts` |
| RN-05 | `expected` | AC-07, AC-15 | `services/availability.service.test.ts` |
| RN-06 | `generateBlocks` | AC-10, AC-11 | `utils/generateBlocks.test.ts`, `components/AvailabilityView.test.tsx` |
| RN-07 | `saveServicesAction` | AC-12, AC-13 | `actions/availability.actions.test.ts`, `components/ProfessionalServices.test.tsx` |
| RN-08 | escritura de `professional_services` | AC-14 | `services/availability.service.test.ts`, `components/ProfessionalServices.test.tsx` |
| RN-09 | `availability_changes` | AC-08, AC-12 | `services/availability.service.test.ts` |
| RN-10 | `getAvailabilityHistoryAction` | AC-16, AC-17 | `actions/availability.actions.test.ts`, `components/AvailabilityHistorySheet.test.tsx` |

## Reutilización

- `lib/roles.ts` (`can`), `lib/auth.ts` (`getActor`, `requirePermission`), `lib/db.ts` (`getDb`), sin modificarlos.
- Patrón de `modules/catalog`: acciones con resultado `{ ok }`, sentencia única con historial `before`/`after`, `index.ts` cliente y `server.ts`.
- Patrón `expected` de `modules/users` para rechazar datos desactualizados.
- `listCatalogServices()` de `@/modules/catalog/server`.
- Componentes shadcn instalados.

## Tests

- Schema: horas mal formadas, fin igual o anterior, día 0 y 8, superposición, contiguos, orden de salida.
- `generateBlocks`: caso de AC-10, resto descartado, largo mayor que el rango, largo 0.
- Services (con `getDb` mockeado): condición de profesional, condición sobre `expected`, historial en la misma sentencia, no-op sin escritura, servicio inactivo, sin filas devueltas.
- Actions (servicio mockeado, matriz real de `lib/roles`): cada rol, propio y ajeno, marcado, sin sesión, entrada inválida, sin mensajes internos.
- Componentes: agregar, quitar y guardar; errores; reinicio al cambiar de profesional; lectura sin controles.
- Página: redirecciones y selección de profesional por rol.
- Navegación: listas por rol.

Las pruebas con `getDb` mockeado no ejecutan el SQL: la sentencia condicionada y la migración se comprueban en una base local o desechable, con orden expresa; si no, se informan como NO EJECUTADO.

## Matriz de pruebas

| Cambio | Unit | Integración | E2E / manual | Seguridad | Migración / rollback |
|---|---|---|---|---|---|
| Permisos por registro | Acciones y página | Sesión por rol en UAT | Acceso por perfil | IDOR, escalada horizontal y vertical, cuenta revocada | No |
| Esquema de base de datos | Schema y servicio | SQL en base desechable | Flujo de guardado | No aplica | Up y down solo en base local o desechable |
| Editor de horario | Componente | No | UAT del flujo | No | No |

## Archivos sensibles

- `db/migrations/0011_availability.sql`

## Plan de tareas

Todas las rutas sin prefijo son de `modules/availability/`.

### Fase 1
Horario semanal (16 archivos, 7 de ellos tests)

- [x] T1 — Migración, tipos y schemas · archivos: `db/migrations/0011_availability.sql`, `types/availability.types.ts`, `schemas/availability.schema.ts`, `schemas/availability.schema.test.ts` · depende de: — · secuencial (base)
- [x] T2 — Servicio de lectura y guardado de horario · archivos: `services/availability.service.ts`, `services/availability.service.test.ts`, `server.ts` · depende de: T1 · paralelo
- [x] T3 — Entradas de navegación · archivos: `lib/navigation.ts`, `lib/navigation.test.ts` · depende de: — · paralelo (con T2)
- [x] T4 — Acción y pantalla del editor · archivos: `actions/availability.actions.ts`, `actions/availability.actions.test.ts`, `components/AvailabilityView.tsx`, `components/AvailabilityView.test.tsx`, `index.ts` · depende de: T2 · secuencial
- [x] T5 — Ruta con acceso por rol · archivos: `app/dashboard/availability/page.tsx`, `app/dashboard/availability/page.test.tsx` · depende de: T3, T4 · secuencial

### Fase 2
Bloques fijos y servicios habilitados (16 archivos, 7 de ellos tests)

- [ ] T6 — Generador de bloques · archivos: `utils/generateBlocks.ts`, `utils/generateBlocks.test.ts` · depende de: — · paralelo
- [ ] T7 — Datos de servicios habilitados · archivos: `types/availability.types.ts`, `schemas/availability.schema.ts`, `schemas/availability.schema.test.ts`, `services/availability.service.ts`, `services/availability.service.test.ts` · depende de: — · paralelo (con T6)
- [ ] T8 — Acción y lista de servicios · archivos: `actions/availability.actions.ts`, `actions/availability.actions.test.ts`, `components/ProfessionalServices.tsx`, `components/ProfessionalServices.test.tsx` · depende de: T7 · secuencial
- [ ] T9 — Integrar bloques y servicios en la pantalla (incluye `server.ts`) · archivos: `components/AvailabilityView.tsx`, `components/AvailabilityView.test.tsx`, `server.ts`, `app/dashboard/availability/page.tsx`, `app/dashboard/availability/page.test.tsx` · depende de: T6, T8 · secuencial

### Fase 3
Consulta del historial (11 archivos)

- [ ] T10 — Lectura del historial · archivos: `types/availability.types.ts`, `schemas/availability.schema.ts`, `schemas/availability.schema.test.ts`, `services/availability.service.ts`, `services/availability.service.test.ts` · depende de: — · secuencial (base)
- [ ] T11 — Acción de historial · archivos: `actions/availability.actions.ts`, `actions/availability.actions.test.ts` · depende de: T10 · secuencial
- [ ] T12 — Hoja de historial · archivos: `components/AvailabilityHistorySheet.tsx`, `components/AvailabilityHistorySheet.test.tsx`, `components/AvailabilityView.tsx`, `components/AvailabilityView.test.tsx` · depende de: T11 · secuencial

## Preguntas abiertas

Cada una tiene un valor propuesto; si se aprueba la spec sin cambios, vale el propuesto.

1. ¿Se aprueba la propuesta de guardar siempre intervalos, con los bloques como ayuda de pantalla y sin descansos automáticos entre bloques? Propuesto: sí.
2. ¿El psicólogo puede habilitarse servicios a sí mismo? Propuesto: no; solo recepción y administración (RN-07).
3. D07 pide no inventar una relación 1:1 entre profesional y cuenta, y la spec `users-madre-roles` define al psicólogo por rol o marca. ¿Hay profesionales sin cuenta que deban cargarse? Propuesto: no; todo profesional tiene cuenta, aunque esté invitada.
4. ¿Se puede cargar el horario de un profesional invitado que aún no ingresó? Propuesto: sí.
5. ¿Se puede habilitar cualquier servicio activo, incluidos los integrales y documentarios? Propuesto: sí; el catálogo no distingue cuáles requieren agenda.
6. ¿El historial debe verse en pantalla (fase 3) o alcanza con registrarlo? Propuesto: se ve.
7. Al eliminar definitivamente una cuenta, su horario y servicios se borran sin una entrada nueva de historial (quedan las anteriores). ¿Es aceptable? Propuesto: sí; lo contrario obliga a tocar `modules/users`.
8. El `11` marca #7 como bloqueante de INC-04A; por decisión del usuario se difiere a INC-04B e INC-06. La actualización del roadmap queda fuera de esta spec.

## Definition of Done

AC de la fase con evidencia en el veredicto del reviewer; lo no ejecutado de la matriz figura como NO EJECUTADO con su motivo.
