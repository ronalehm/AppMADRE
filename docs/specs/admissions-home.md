# Admisión en Inicio

- Módulo: admissions
- Estado: aprobado
- ID: SPEC-admissions-home
- Riesgo: alto (la pantalla de datos personales y de salud pasa a ser la de entrada; se añaden lecturas nuevas; las fases detalladas no cambian esquema, permisos ni roles)
- Ruta: SDD-ADVANCED (disparador: datos personales y de salud)
- Fase actual: Fase 1
- Depende de: `docs/specs/admissions-reception.md`, Fase 2 (PR #21). Fase 2: `docs/specs/availability-schedule.md`, Fase 1.

## Objetivo

Que recepción atienda desde Inicio, sin ir a otra pantalla. Lo más frecuente es admitir, luego responder precios y luego consultas sobre psicólogos; la pantalla sigue ese orden. Pedidos textuales:

- «me refiero que quitar la pantalla de "Nueva atención" ya que debe ir dentro de INICIO».
- «la funcionalidad de buscar DNI o CE debe estar siempre como esta en el diseño es lo primero».
- «ademas debe poder consultar rapidamente el calendario de los psicologos cuando le pregunte de preferencia un paciente por un psicologo».

## Alcance y reglas

### Jerarquía de Inicio

| Nivel | Contenido | Desde |
|---|---|---|
| 1 | Búsqueda por DNI o CE: siempre primero, con el foco, y único botón relleno al abrir | Fase 1 |
| 2 | Consultas rápidas: dos botones discretos, «Precios» y «Psicólogos»; cada uno abre un panel lateral que no borra la admisión en curso | «Precios»: Fase 1B; «Psicólogos»: Fase 2 |
| 3 | Columna lateral gris y angosta «Hoy» (por llamar), con «Mañana (n)» plegado; debajo en móvil | Fase 4 (diferida) |

### Fases

| Fase | Entrega | Estado en esta spec |
|---|---|---|
| 1 | Admisión en Inicio, documento primero; se quitan la pantalla «Nueva atención» y los datos de prueba | Detallada |
| 1B | Panel «Precios» y camino «servicio primero» | Detallada |
| 2 | Panel «Psicólogos» | Detallada |
| 2B | Servicios frecuentes en el panel «Precios» | Detallada |
| 3 | Descuentos y ofertas | Esbozada; spec propia |
| 4 | Citas reales, teléfono del paciente y columna «Hoy»/«Mañana» | Esbozada; spec propia |

**La Fase 1 quita la lista de muestra «Por llamar» (y «Por cobrar») y nada la reemplaza hasta la Fase 4.**

Las divisiones 1/1B y 2/2B existen por el máximo de ~15 archivos por fase (`docs/SETUP.md`, «Planes alcanzables»).

- Incluye:
  - Fase 1: la identificación y la admisión en `/dashboard`; quitar la pantalla `/dashboard/attention/new` y su entrada de menú (la URL antigua lleva a Inicio); quitar de Inicio el enlace «Pacientes» (ya está en el menú), «Por hacer» y la insignia «Datos de prueba», con el código y los datos que solo ellos usaban.
  - Fase 1B: panel «Precios» (búsqueda de servicio, precio de lista y sesiones incluidas) y «Usar en esta admisión».
  - Fase 2: panel «Psicólogos» (elegir por nombre y ver su horario semanal).
  - Fase 2B: hasta 4 servicios frecuentes dentro del panel «Precios».
- Las fases 1 a 2B no añaden escrituras ni migraciones.
- No incluye:
  - Cambios en las preguntas, reglas de admisión o datos guardados.
  - En `modules/patients`, nada más que las dos props opcionales de la Fase 1B.
  - Botón «Pacientes» en Inicio ni lista «Admisiones de hoy» (descartada: el usuario ve una sola lista, «Hoy»).
  - Descuentos, paquetes, ofertas y condiciones comerciales (Fase 3).
  - Citas, reservas, cupos libres u ocupados, pagos, cobros, teléfono del paciente y llamadas (Fase 4).
  - Cambios en la Agenda ni en sus datos de prueba (`SAMPLE_APPOINTMENTS`, `SAMPLE_CLIENTS`, `SAMPLE_PATIENTS`, `findPeople`, `AppointmentCard`).
  - Cambios en permisos o roles (`lib/roles.ts`, `lib/auth.ts`).
  - Editar precios, horarios o servicios habilitados desde Inicio.
  - «Quién brinda el servicio» y los servicios de cada psicólogo (ver «Diferido»).
  - Renombrar `NewAttention` ni el botón «Nueva atención» que aparece tras guardar.
  - El reintento de `admissions.service.ts`: un mismo `request_id` devuelve la admisión original aunque las respuestas se hayan corregido antes de reintentar. Es un problema previo y necesita su propia spec.

### Reglas

- RN-01: con `patients:manage`, Inicio muestra el título «Inicio» (único `h1`) y la sección «Nueva atención» (`h2`). Lo primero que se puede usar es la búsqueda por DNI o CE, con el foco en el número; al abrir, «Buscar» es el único botón relleno.
- RN-02: sin `patients:manage`, Inicio muestra solo el título y el mensaje actual de `ReceptionNoAccess`, sin botones de consulta, y no lee catálogo, profesionales ni admisiones. La decisión se toma en el servidor.
- RN-03: no hay pantalla ni entrada de menú «Nueva atención». `/dashboard/attention/new` redirige a `/dashboard` (redirección temporal).
- RN-04: Inicio no muestra datos de prueba.
- RN-05 (1B): el panel «Precios» busca entre los servicios activos y muestra precio de lista («por sesión» o «precio total») y, si es de precio total con sesiones definidas, cuántas incluye. No necesita paciente, no guarda ni cobra y no calcula descuentos.
- RN-06 (1B): hay dos caminos desde Inicio. (a) Documento primero: paciente existente o registro de uno nuevo, y luego el servicio. (b) Precio primero: en «Precios», «Usar en esta admisión», se pide el documento y el formulario se abre con ese servicio elegido.
- RN-07: abrir, usar la búsqueda y cerrar un panel no cambia el paciente, el servicio ni las respuestas. Solo «Usar en esta admisión» cambia la admisión, así:
  - sin paciente: se muestra «Servicio elegido: <código · nombre>. Ingresa el documento del paciente.» con «Quitar», y el foco va al número de documento. La elección se conserva mientras se busca o registra al paciente y deja de estar pendiente al abrirse el formulario;
  - con el formulario abierto: el mismo servicio no cambia nada; otro servicio sigue la regla actual de cambio de servicio (respuestas, errores y `request_id` nuevos);
  - con el resultado de una admisión guardada en pantalla: empieza una atención nueva con ese servicio pendiente.
- RN-08 (1B): en un servicio de pareja o familia se ve el precio, pero «Usar en esta admisión» está deshabilitado con «Disponible más adelante».
- RN-09 (2): con `availability:submit-any`, el panel «Psicólogos» permite elegir por nombre a cualquier profesional (RN-01 de `availability-schedule`) y ver su horario semanal, sin paciente ni documento. El permiso se comprueba en el servidor en cada consulta.
- RN-10 (2): lo mostrado es un horario semanal habitual, no cupos libres. El panel dice «Horario semanal habitual. No indica citas ni cupos libres.», no usa «libre», «disponible» ni «reservar» y no ofrece acciones sobre un horario.
- RN-11 (2B): el panel «Precios» muestra como máximo 4 servicios frecuentes: los activos con más admisiones en los últimos 30 días (`America/Lima`, incluido hoy), por el servicio admitido y sin contar las finalizadas sin contratación; a igualdad, orden del catálogo. Sin historial, el bloque no aparece.
- RN-12 (todas): ningún dato personal o de salud va en la URL, en el almacenamiento del navegador ni en logs; en el log solo van la operación y el SQLSTATE.

## Supuestos (visibles para aprobar)

- S1: se quita «Por hacer» completo. A la recomendación de quitarlo, el usuario respondió «sí, dale adelante».
- S2: el enlace «Pacientes» se quita de Inicio; se llega por el menú.
- S3: «Nueva atención» queda como título de sección dentro de Inicio.
- S4: la URL antigua redirige en lugar de dar «no encontrada», por los marcadores guardados.
- S5: «único botón relleno» se refiere a Inicio al abrir. «Guardar admisión», «Registrar paciente» y «Nueva atención» (tras guardar) conservan su estilo actual cuando aparecen.
- S6: el precio se consulta en el panel; el campo «Servicio» del formulario no cambia.
- S7: leer horarios ajenos usa `availability:submit-any`, el mismo permiso con el que `/dashboard/availability` ya los muestra a recepción. No existe un permiso de solo lectura y no se crea uno.

## Qué reemplaza

Las specs citadas no se editan. En lo que se contradigan, manda esta.

| Spec | Lo que se sustituye |
|---|---|
| `admissions-reception.md` | La ruta `/dashboard/attention/new` y su `page.tsx`; el `h1` «Nueva atención»; «al abrir Nueva atención» (AC-26 y UAT de pantalla) pasa a ser «al abrir Inicio»; «no hay cambios en `lib/navigation.ts`»; desde la Fase 1B, «sin precio» (el precio se ve en el panel) |
| `patients-identification.md` | La ruta y la entrada de menú «Nueva atención»; en Inicio, los enlaces «Nueva atención» y «Pacientes», «Datos de prueba» y «Por hacer» (AC-21 y UAT-09, UAT-11 en esa parte) |
| `reception-home.md` | Todo lo relativo a «Por hacer» y al aviso «Datos de prueba» en Inicio |
| `reception-home-calls-per-day.md` | Completa: desaparece «Por llamar» |
| `reception-data-access.md` | En Inicio, el permiso que decide el contenido pasa de `agenda:read-all` a `patients:manage` y deja de haber «Por hacer»; la Agenda sigue igual |
| `reception-agenda.md` | AC-14 (pruebas de `TodoList`, que se eliminan) |

## Actores y matriz de acceso

| Actor o rol | Admisión (F1) y «Precios» (F1B, F2B) | «Psicólogos» (F2) | Menú |
|---|---|---|---|
| `reception` | Sí | Sí | Inicio, Pacientes, Agenda, Servicios, Disponibilidad |
| `admin`, `superadmin` | Sí | Sí | Inicio, Pacientes, Usuarios, Agenda, Servicios, Disponibilidad |
| `psychologist` | No (mensaje sin acceso) | No en Inicio (conserva «Mi horario») | Inicio, Mi horario |
| `user` | No (mensaje sin acceso) | No | Inicio |
| Sin sesión o sin fila activa | Redirige, como hoy | No | — |

`patients:manage`, `availability:submit-any` y `agenda:read-all` cubren hoy los mismos tres roles (`reception`, `admin`, `superadmin`): nadie gana ni pierde acceso. Una fila de recepción o administración marcada como psicólogo conserva lo de su rol.

## Diseño y dependencias

Sin paquetes ni componentes shadcn nuevos: `Sheet` y `Combobox` ya están instalados. Sin archivos sensibles ni de gobierno en ninguna fase detallada. Los módulos se importan solo por su API pública.

Paneles: `components/ui/sheet` sin modificarlo, a la derecha, ancho completo en móvil (`data-[side=right]:w-full`), con `showCloseButton={false}` y un `SheetClose` «Cerrar», como `CatalogHistorySheet` y `PatientDetailSheet`.

### Fase 1

Antes de tocar `next.config.ts`, leer la guía de `redirects` en `node_modules/next/dist/docs/` (`AGENTS.md`). No hay componentes, hooks, services ni schemas nuevos.

| Pieza | Origen | Cambio |
|---|---|---|
| `app/dashboard/page.tsx` | existente | `requirePermission("dashboard:view")`; con `patients:manage` compone el `h1` «Inicio» (`text-page-title`) y `<NewAttention />` con `listAdmissionCatalog()` de `@/modules/catalog/server` y el correo del actor; si no, `<ReceptionNoAccess />` |
| `modules/admissions/components/NewAttention.tsx` | existente (`@/modules/admissions`) | Su encabezado pasa de `h1` a `h2`; el resto igual |
| `ReceptionNoAccess` | existente (`@/modules/reception`) | Sin cambios |
| `next.config.ts` | existente | `redirects()` con `/dashboard/attention/new` a `/dashboard`, `permanent: false` |
| `lib/navigation.ts` | existente | Se quita el ítem y el import `ClipboardPlus` |
| `app/dashboard/attention/new/` | existente | Se eliminan `page.tsx` y `page.test.tsx` |
| `ReceptionHome`, `TodoList` y sus tests | existentes | Se eliminan; `modules/reception/index.ts` deja de exportar `ReceptionHome` |
| `data/sample.ts`, `types/reception.types.ts` | existentes | Se quitan `SAMPLE_BALANCES` y `Balance` (solo los usaban Inicio y `TodoList`) |

### Fase 1B: precios y servicio primero

| Pieza | Origen | Cambio |
|---|---|---|
| `formatSoles` | existente (`modules/catalog/utils/catalogRules.ts`) | Se exporta en `modules/catalog/index.ts` |
| `ServiceSearch.tsx` | existente | Prop opcional para no deshabilitar pareja y familia en la consulta de precios; el formulario no cambia |
| `modules/admissions/components/PriceSheet.tsx` | nuevo: no hay consulta de precios sin editar el catálogo (`CatalogView` es la pantalla de Servicios) | Botón «Precios» (`outline`) y panel con `ServiceSearch`, detalle (código, nombre, categoría, precio, sesiones) y «Usar en esta admisión» |
| `PatientIdentification.tsx` | existente (`@/modules/patients`) | Dos props opcionales: `quickActions` (se muestra justo después del formulario de búsqueda, antes del resultado) e `inputRef` (número de documento, para devolver el foco) |
| `AdmissionForm.tsx` | existente | Recibe el servicio elegido en el panel, también ya montado, y lo aplica con su regla actual de cambio de servicio |
| `NewAttention.tsx` | existente | Guarda la elección pendiente, muestra el aviso de RN-07 y pasa `PriceSheet` como `quickActions` |

La elección vive solo en el estado de React. El catálogo ya llega al navegador con `priceCents`, `billing` e `includedSessions`: no hay lecturas nuevas.

### Fase 2: psicólogos

Verificado: `modules/availability` guarda un horario semanal por profesional, sin fechas, excepciones ni ocupación; `/dashboard/availability` ya deja a recepción, admin y superadmin verlo con `availability:submit-any`; `getProfessional` y `getSchedule` no comprueban permiso (lo hace quien los llama); `AvailabilityView` es un editor y no se reutiliza para consultar.

| Pieza | Origen | Cambio |
|---|---|---|
| `utils/weekdays.ts` | nuevo en `availability`: hoy `WEEKDAYS` es interno de `AvailabilityView` | Nombres de los días, usados por el editor y la consulta |
| `getWeeklyScheduleAction` | nuevo en `availability.actions.ts` | Lectura con sesión y `availability:submit-any`; usa `getProfessional` y `getSchedule`; no escribe ni revalida |
| `components/ScheduleSheet.tsx` | nuevo: no hay vista de solo lectura del horario | Botón «Psicólogos» (`outline`) y panel con `Combobox` por nombre, semana con «Sin horario» por día, aviso de RN-10, carga, error y «Reintentar» |
| `NewAttention.tsx` | existente | Prop opcional `quickActions`: se muestra junto a «Precios», sin que `admissions` conozca `availability` |
| `app/dashboard/page.tsx` | existente | Con `availability:submit-any` pasa `<ScheduleSheet professionals={await listProfessionals()} />` |

El horario se consulta al elegir (no se precargan), para mostrar lo guardado en ese momento. Si falla `listProfessionals`, el panel muestra el error y la admisión sigue utilizable.

### Fase 2B: servicios frecuentes

| Pieza | Origen | Cambio |
|---|---|---|
| `listFrequentServiceIds()` | nuevo en `admissions.service.ts` | Conteo por `service_id` según RN-11; no lee pacientes. Devuelve `[]` si falla, registrando solo el SQLSTATE |
| `modules/admissions/server.ts` | nuevo, patrón de `availability/server.ts` | Exporta `listFrequentServiceIds` |
| `PriceSheet.tsx` | existente (F1B) | Bloque «Frecuentes» (máximo 4 servicios activos del catálogo); elegir uno muestra su detalle. Oculto si no hay ninguno |
| `app/dashboard/page.tsx`, `NewAttention.tsx` | existentes | Con `patients:manage` leen los ids y los entregan a `PriceSheet` |

La consulta no añade índice (volumen bajo, sin migración).

### Fase 3 (esbozo, spec propia): descuentos y ofertas

Según `docs/handoff/APP_MADRE_Handoff_Precios_v0.3/09_Tarifario_y_condiciones_comerciales_APP_MADRE_v0.3.md`. Hoy el sistema solo guarda precio de lista y sesiones incluidas; la escala regular de paquetes ya existe en `catalogRules.ts` (`packageTotalCents`). Condiciones que esa spec debe respetar: nunca mezclar ni acumular condiciones (RN-COM-06, RN-COM-19); la elegibilidad no se deduce de la tarifa (RN-COM-16); las ofertas tienen fechas y estado (RN-COM-18); los integrales no reciben descuentos (RN-COM-05). Requiere modelo de datos y trazabilidad de sus cambios.

### Fase 4 (esbozo, spec propia): citas y columna «Hoy»

No existen tabla de citas ni teléfono del paciente. La spec propia definirá ambos, la columna lateral gris y angosta «Hoy» (por llamar) con «Mañana (n)» plegado, la marca de llamada y su trazabilidad; en móvil va debajo. Ninguna cita queda confirmada con el pago sin verificar.

### Diferido: quién brinda el servicio

Depende de `professional_services`: la tabla existe (0011), pero ningún código la lee ni la escribe (Fase 2 de `availability-schedule`, sin implementar). Cuando esté implementada, una fase o spec aparte mostrará quién brinda un servicio y qué servicios brinda un psicólogo. No se deduce del rol, del horario ni de datos de prueba.

## Contratos y datos

Sin cambios de esquema. Schemas zod estrictos; tipos derivados.

```ts
// Fase 1B (props; sin API nueva)
// PatientIdentification: quickActions?: React.ReactNode; inputRef?: React.Ref<HTMLInputElement>
// PriceSheet: services: AdmissionCatalogService[]; onUse(service: AdmissionCatalogService): void

// Fase 2
getWeeklyScheduleAction(input: { professionalId: string /* uuid */ }):
  | { ok: true; professional: Professional; schedule: Schedule }
  | { ok: false; error: string };

// Fase 2B (lectura de servidor, no es Server Action). Ids ordenados, sin recortar:
// el panel toma los primeros 4 que sigan activos.
listFrequentServiceIds(): Promise<number[]>;
```

## No funcionales

- Privacidad: RN-12. Los paneles no muestran datos de pacientes.
- El foco inicial sigue en el número de documento (AC-26 de `admissions-reception`).
- Paneles operables con teclado; Escape y «Cerrar» los cierran y el foco vuelve a su botón (salvo RN-07 sin paciente).
- Usable a 390 px sin desplazamiento horizontal.
- Las consultas no generan historial: no cambian datos. El guardado de la admisión conserva su historial actual.

## Fallos, seguridad y recuperación

| Fallo o amenaza | Detección | Respuesta | Recuperación |
|---|---|---|---|
| Rol sin permiso abre Inicio | `can(...)` en servidor | Mensaje sin acceso; no se lee nada | Ninguna |
| Rol sin permiso llama a la acción de horarios | `getActor` y `can` | Error genérico, sin datos | Ninguna |
| Id de profesional inválido, revocado o que dejó de serlo | schema y `getProfessional` | Error genérico | Elegir otro |
| Falla la lectura del catálogo | Error del Server Component | Pantalla de error existente (`app/error.tsx`), ahora también en Inicio | Reintentar |
| Falla la lista de profesionales o de frecuentes | Captura en servidor | Error en el panel de psicólogos; el bloque de frecuentes se oculta. La admisión sigue utilizable | Recargar |
| Falla la consulta de un horario | Respuesta de la acción | Error y «Reintentar»; la admisión no cambia | Reintentar |
| Respuesta atrasada de una selección anterior | Solo vale la última petición | Se descarta | Ninguna |
| Recepción toma el horario como cupo libre | RN-10 | Aviso visible y sin acciones de reserva | — |
| El servicio elegido se desactiva antes de guardar | Validación actual del servidor | Se rechaza el guardado, como hoy | Elegir otro |
| Marcador a la URL antigua | — | Redirige a `/dashboard`, que exige permiso | Ninguna |
| Regresión | Tests y UAT | — | Revertir el commit; no hay datos que deshacer |

## Criterios de aceptación

### Fase 1

- [x] AC-01 (RN-01) Dado un `reception`, `admin` o `superadmin`, cuando abre `/dashboard`, entonces ve un solo `h1` «Inicio», lo primero utilizable es la búsqueda con «Número de documento» enfocado, «Buscar» es el único botón relleno del contenido y no hay enlace «Pacientes» (el del menú sigue).
- [x] AC-02 (RN-01) Dado Inicio, cuando se identifica a un paciente existente, o se registra uno nuevo, y se guarda su admisión, entonces el recorrido y el resultado son los de UI-03, y «Nueva atención» limpia sin salir de `/dashboard`.
- [x] AC-03 (RN-02, negativo) Dado un `user` o `psychologist`, cuando abre `/dashboard`, entonces ve solo «Inicio» y el mensaje sin acceso, sin enlaces, botones ni campos, y `listAdmissionCatalog` no se llama.
- [x] AC-04 (RN-02, negativo) Dado un visitante sin sesión o sin acceso activo, cuando pide `/dashboard`, entonces se redirige como hoy y no se lee el catálogo.
- [x] AC-05 (RN-03) Dado cualquier rol, cuando se muestra el menú, entonces no hay «Nueva atención» y los ítems son los de la matriz.
- [x] AC-06 (RN-03) Dada la URL `/dashboard/attention/new`, cuando se abre, entonces se llega a `/dashboard`; no queda `app/dashboard/attention/`.
- [x] AC-07 (RN-04) Dado Inicio, con cualquier rol, entonces no aparecen «Por hacer», «Por llamar», «Por cobrar», «Datos de prueba» ni valores de prueba; `/dashboard/agenda` se ve y funciona como antes.

### Fase 1B

- [ ] AC-08 (RN-05) Dado Inicio sin paciente, cuando se abre «Precios» y se elige un servicio por sesión, entonces se ve su precio en soles con «por sesión»; dado uno de precio total con sesiones, se ve el precio total y «N sesiones incluidas»; sin sesiones definidas no se menciona ninguna.
- [ ] AC-09 (RN-05, negativo) Dado el panel sin servicio elegido, entonces no muestra precio ni «Usar en esta admisión»; en ningún caso muestra descuentos ni paquetes.
- [ ] AC-10 (RN-07) Dada una admisión a medio responder, cuando se abre «Precios», se busca, se elige un servicio y se cierra sin usarlo, entonces paciente, servicio y respuestas se conservan.
- [ ] AC-11 (RN-06, RN-07) Dado Inicio sin paciente, cuando se usa un servicio desde «Precios», entonces se ve el aviso con su nombre, el foco va al documento y, tras identificar o registrar al paciente, el formulario abre con ese servicio y sus preguntas sin responder.
- [ ] AC-12 (RN-07, negativo) Dado un servicio pendiente, cuando se pulsa «Quitar», o tras «Nueva atención», entonces el formulario abre sin servicio elegido.
- [ ] AC-13 (RN-07) Dado el formulario abierto y respondido, cuando se usa desde «Precios» el mismo servicio, entonces nada cambia; cuando se usa otro, queda ese servicio con las respuestas vacías y no se guarda nada.
- [ ] AC-14 (RN-07) Dado el resultado de una admisión en pantalla, cuando se usa un servicio desde «Precios», entonces empieza una atención nueva con ese servicio pendiente.
- [ ] AC-15 (RN-08, negativo) Dado un servicio de pareja o familia, entonces se ve su precio y «Usar en esta admisión» está deshabilitado con «Disponible más adelante»; en el campo «Servicio» del formulario sigue sin poder elegirse.
- [ ] AC-16 (RN-12, negativo) Dado cualquiera de los dos caminos, entonces la URL sigue siendo `/dashboard` y no se escribe nada en el almacenamiento del navegador.
- [ ] AC-17 (RN-02, negativo) Dado un `user` o `psychologist`, entonces no ve «Precios».

### Fase 2

- [ ] AC-18 (RN-09) Dado Inicio sin paciente ni documento, cuando recepción abre «Psicólogos», escribe parte de un nombre y elige a un profesional, entonces ve su horario de lunes a domingo, con «Sin horario» en los días vacíos.
- [ ] AC-19 (RN-07) Dada una admisión a medio responder, cuando se abre el panel, se consulta y se cierra, entonces paciente, servicio y respuestas se conservan.
- [ ] AC-20 (RN-02, RN-09, negativo) Dado un `user`, `psychologist` o alguien sin sesión, cuando abre Inicio, entonces no hay botón ni se llama a `listProfessionals`; y si llama a `getWeeklyScheduleAction`, incluso con su propio id, recibe el error genérico y no se lee ningún horario.
- [ ] AC-21 (RN-09, negativo) Dado un id mal formado o que no es profesional, o un campo extra, entonces la acción rechaza sin devolver horario.
- [ ] AC-22 (RN-10, negativo) Dado el panel, entonces muestra el aviso de RN-10 y no contiene «libre», «disponible» ni «reservar», ni botones o enlaces sobre un intervalo.
- [ ] AC-23 (RN-12, negativo) Dada una consulta, correcta o fallida, entonces la URL sigue siendo `/dashboard` y el log solo tiene operación y código; dado el fallo, se ve el error con «Reintentar» y la admisión sigue utilizable.

### Fase 2B

- [ ] AC-24 (RN-11) Dadas admisiones de los últimos 30 días, cuando se abre «Precios», entonces se ven como máximo 4 frecuentes, ordenados por cantidad, y al elegir uno se ve su precio.
- [ ] AC-25 (RN-11, negativo) Dadas admisiones de hace más de 30 días, finalizadas sin contratación o de servicios inactivos, entonces no cuentan o no aparecen; sin ninguna que cuente, no hay bloque «Frecuentes».
- [ ] AC-26 (RN-02, RN-12, negativo) Dado un actor sin `patients:manage`, entonces `listFrequentServiceIds` no se llama; dado un fallo de esa lectura, el panel sirve para buscar precios y el log solo tiene operación y código.

## Trazabilidad

| RN | Contrato o tabla | AC | Prueba |
|---|---|---|---|
| RN-01 | composición de `/dashboard` | AC-01, AC-02 | `app/dashboard/page.test.tsx`, `NewAttention.test.tsx` |
| RN-02 | permisos en página y acciones | AC-03, AC-04, AC-17, AC-20, AC-26 | `app/dashboard/page.test.tsx`, `availability.actions.test.ts` |
| RN-03 | `NAV_ITEMS`, `redirects()` | AC-05, AC-06 | `lib/navigation.test.ts`, `next.config.test.ts` |
| RN-04 | `modules/reception` | AC-07 | `app/dashboard/page.test.tsx`, `AgendaView.test.tsx`, `findPeople.test.ts` |
| RN-05 | `listAdmissionCatalog` | AC-08, AC-09 | `PriceSheet.test.tsx` |
| RN-06 | `PriceSheet`, `AdmissionForm` | AC-11 | `NewAttention.test.tsx` |
| RN-07 | estado de `NewAttention` | AC-10 a AC-14, AC-19 | `NewAttention.test.tsx`, `AdmissionForm.test.tsx` |
| RN-08 | `participants` | AC-15 | `PriceSheet.test.tsx`, `AdmissionForm.test.tsx` |
| RN-09 | `getWeeklyScheduleAction` | AC-18, AC-20, AC-21 | `availability.actions.test.ts`, `ScheduleSheet.test.tsx` |
| RN-10 | textos del panel | AC-22 | `ScheduleSheet.test.tsx` |
| RN-11 | `admissions.service_id`, `created_at` | AC-24, AC-25 | `admissions.service.test.ts`, `PriceSheet.test.tsx` |
| RN-12 | URL, almacenamiento y logs | AC-16, AC-23, AC-26 | tests de acciones y servicio; UAT |

## Matriz de pruebas

| Cambio | Unit | Integración | E2E / manual (datos de prueba) | Seguridad | Migración / rollback |
|---|---|---|---|---|---|
| F1: admisión en Inicio | Sí | No | UAT escritorio y 390 px: AC-01, AC-02, AC-05 a AC-07, más los casos pendientes de UI-03 (abajo) | AC-03, AC-04 | No |
| F1B: precios | Sí | No | UAT escritorio y 390 px: AC-08, AC-10, AC-11, AC-13 a AC-16, solo teclado en AC-11 | AC-16, AC-17 | No |
| F2: psicólogos | Sí | No | UAT escritorio y 390 px: AC-18, AC-19, AC-22, AC-23 | AC-20, AC-21 | No |
| F2B: frecuentes | Sí | SQL en base local o desechable; si no hay, NO EJECUTADO | UAT: AC-24, AC-25 | AC-26 | No |

### UAT pendiente de la pantalla de admisión (PR #21)

No hay registro de UAT de la Fase 2 de `admissions-reception` en `docs/evidence/`, y AC-24 y AC-26 de esa spec siguen sin marcar. Propuesta: la UAT de la Fase 1 ejecuta en Inicio esos casos, sobre el mismo commit, y los registra en `docs/evidence/admissions-home-uat.md` identificados con su origen:

- CA-03 a CA-07, feliz y negativo.
- AC-24: DNI marcado al abrir; la marca pasa a CE; el puntero sobre DNI no lo hace parecer seleccionado. Tema claro y oscuro, escritorio y 390 px.
- AC-26 e interacción: dos atenciones seguidas solo con teclado (directa y terapéutica no habilitada con consulta previa), con foco visible, orden de Tab, buscador sin recortes, «Falta», «Al guardar» y resultado.

Requiere la migración 0012 aplicada en la base de pruebas, con orden expresa. Si eso cierra la UAT de INC-05 Fase 2 lo decide el usuario; esta spec no edita la otra.

## Tests

Fase 1:

- `app/dashboard/page.test.tsx`: se reescribe con los casos de AC-01 (incluida la ausencia del enlace «Pacientes»), AC-03, AC-04 y AC-07 y absorbe los de `attention/new/page.test.tsx` (catálogo y correo del actor, un solo `h1`), con sus mismos mocks.
- `NewAttention.test.tsx`: el título pasa a `h2`; el resto igual.
- `lib/navigation.test.ts`: lista de ítems y menú por rol sin «Nueva atención»; se retiran sus dos casos AC-13.
- `next.config.test.ts`: la redirección, con origen, destino y `permanent: false`.
- Regresión sin cambios: `AgendaView.test.tsx`, `findPeople.test.ts`, `app/dashboard/agenda/page.test.tsx`.
- Se eliminan `ReceptionHome.test.tsx`, `TodoList.test.tsx` y `attention/new/page.test.tsx`.

Fase 1B:

- `PriceSheet.test.tsx`: precio por sesión, precio total con y sin sesiones, sin selección, pareja y familia, «Usar en esta admisión», sin descuentos.
- `PatientIdentification.test.tsx`: `quickActions` entre la búsqueda y el resultado, `inputRef`; los casos actuales siguen igual.
- `AdmissionForm.test.tsx`: abre con el servicio recibido; mismo servicio conserva respuestas; otro las reinicia y renueva `request_id`.
- `NewAttention.test.tsx`: AC-10 a AC-14 y AC-16.

Fase 2:

- `availability.actions.test.ts`: cada rol, marcado, sin sesión, propio id de psicólogo, id inválido o no profesional, campo extra, error sin datos en el log.
- `ScheduleSheet.test.tsx`: búsqueda por nombre, semana y días vacíos, sin profesionales, carga, error y «Reintentar», respuesta atrasada, aviso y textos prohibidos.
- `AvailabilityView.test.tsx`: pasa sin cambios tras mover `WEEKDAYS`.
- `app/dashboard/page.test.tsx`: botón por rol, sin lectura sin permiso, fallo de la lista.
- `NewAttention.test.tsx`: AC-19.

Fase 2B:

- `admissions.service.test.ts` (base mockeada): ventana de 30 días en Lima, exclusión de sin contratación, orden y desempate, `[]` y log sin datos.
- `PriceSheet.test.tsx`: máximo 4, solo activos, sin historial.
- `app/dashboard/page.test.tsx`: sin lectura sin permiso.

## Reutilización

`NewAttention` (con `PatientIdentification` y `AdmissionForm`), `ServiceSearch`, `listAdmissionCatalog`, `filterServices`, `formatSoles`, `ReceptionNoAccess`, `requirePermission`, `getActor`, `can`, `listProfessionals`, `getProfessional`, `getSchedule`, `todayInLima`, `Sheet`, `Combobox`, `Button`, `Label`, `Skeleton`.

## Plan de tareas

La aprobación cubre solo la `Fase actual`. Cada fase posterior necesita actualizar `Fase actual` (vuelve a `borrador`) y su propia aprobación. Las fases 3 y 4 no tienen tareas aquí.

### Fase 1

17 archivos: 11 modificados o nuevos y 6 eliminaciones. Supera el orientativo de ~15 solo por las eliminaciones. 3 tareas, secuenciales.

- [x] T1 — Admisión en Inicio (AC-01 a AC-04) · archivos: `app/dashboard/page.tsx`, `app/dashboard/page.test.tsx`, `modules/admissions/components/NewAttention.tsx`, `modules/admissions/components/NewAttention.test.tsx` · depende de: — · secuencial (base)
- [x] T2 — Quitar ruta y menú, redirigir (AC-05, AC-06) · archivos: `lib/navigation.ts`, `lib/navigation.test.ts`, `next.config.ts`, `next.config.test.ts`, `app/dashboard/attention/new/page.tsx` (eliminar), `app/dashboard/attention/new/page.test.tsx` (eliminar) · depende de: T1 · secuencial
- [x] T3 — Quitar «Por hacer» y sus datos (AC-07) · archivos: `modules/reception/index.ts`, `modules/reception/components/ReceptionHome.tsx` (eliminar), `modules/reception/components/ReceptionHome.test.tsx` (eliminar), `modules/reception/components/TodoList.tsx` (eliminar), `modules/reception/components/TodoList.test.tsx` (eliminar), `modules/reception/data/sample.ts`, `modules/reception/types/reception.types.ts` · depende de: T1 · secuencial

### Fase 1B

10 archivos, 4 tareas (AC-08 a AC-17).

- [ ] T1 — Panel de precios · archivos: `modules/catalog/index.ts`, `modules/admissions/components/ServiceSearch.tsx`, `modules/admissions/components/PriceSheet.tsx`, `modules/admissions/components/PriceSheet.test.tsx` · depende de: Fase 1 · paralelo (con T2, T3)
- [ ] T2 — Huecos en la identificación · archivos: `modules/patients/components/PatientIdentification.tsx`, `modules/patients/components/PatientIdentification.test.tsx` · depende de: Fase 1 · paralelo (con T1, T3)
- [ ] T3 — Servicio preelegido en el formulario · archivos: `modules/admissions/components/AdmissionForm.tsx`, `modules/admissions/components/AdmissionForm.test.tsx` · depende de: Fase 1 · paralelo (con T1, T2)
- [ ] T4 — Unir los dos caminos · archivos: `modules/admissions/components/NewAttention.tsx`, `modules/admissions/components/NewAttention.test.tsx` · depende de: T1, T2, T3 · secuencial

### Fase 2

12 archivos, 3 tareas, secuenciales (AC-18 a AC-23).

- [ ] T1 — Lectura del horario · archivos: `modules/availability/utils/weekdays.ts`, `modules/availability/components/AvailabilityView.tsx`, `modules/availability/schemas/availability.schema.ts`, `modules/availability/actions/availability.actions.ts`, `modules/availability/actions/availability.actions.test.ts` · depende de: Fase 1B · secuencial (base)
- [ ] T2 — Panel de psicólogos · archivos: `modules/availability/components/ScheduleSheet.tsx`, `modules/availability/components/ScheduleSheet.test.tsx`, `modules/availability/index.ts` · depende de: T1 · secuencial
- [ ] T3 — Componer en Inicio · archivos: `modules/admissions/components/NewAttention.tsx`, `modules/admissions/components/NewAttention.test.tsx`, `app/dashboard/page.tsx`, `app/dashboard/page.test.tsx` · depende de: T2 · secuencial

### Fase 2B

9 archivos, 3 tareas (AC-24 a AC-26).

- [ ] T1 — Lectura de frecuentes · archivos: `modules/admissions/services/admissions.service.ts`, `modules/admissions/services/admissions.service.test.ts`, `modules/admissions/server.ts` · depende de: Fase 2 · paralelo (con T2)
- [ ] T2 — Bloque en el panel · archivos: `modules/admissions/components/PriceSheet.tsx`, `modules/admissions/components/PriceSheet.test.tsx` · depende de: Fase 2 · paralelo (con T1)
- [ ] T3 — Componer en Inicio · archivos: `app/dashboard/page.tsx`, `app/dashboard/page.test.tsx`, `modules/admissions/components/NewAttention.tsx`, `modules/admissions/components/NewAttention.test.tsx` · depende de: T1, T2 · secuencial

## Preguntas abiertas

Cada una tiene un comportamiento provisional arriba; aprobar la spec sin cambios lo acepta para la fase correspondiente.

1. ¿Confirmas el orden de fases (admisión y precios; psicólogos y frecuentes; descuentos; citas y «Hoy»)? No está confirmado expresamente. Provisional: sí, con las divisiones 1/1B y 2/2B, así que la Fase 1 aprobada ahora no incluye todavía «Precios».
2. «Quién brinda el servicio» no tiene lugar en el orden propuesto. ¿Se prioriza la asignación de servicios (`availability-schedule`, Fase 2) y en qué momento entra? Provisional: diferido.
3. `psychologist` y `user` siguen viendo en Inicio solo el mensaje sin acceso. ¿Debe el psicólogo ver algo más? Provisional: no; sería otro cambio.

## Definition of Done

AC de la fase con evidencia en el veredicto del reviewer; lo no ejecutado de la matriz figura como NO EJECUTADO con su motivo.
