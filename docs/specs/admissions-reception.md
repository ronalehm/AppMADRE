# INC-05: Admisión (UI-03, «Nueva atención: servicio y admisión»)

- Módulo: admissions
- Estado: aprobado
- ID: SPEC-admissions-reception
- Riesgo: alto (datos personales y de salud, incluidos menores; esquema y migración)
- Ruta: SDD-ADVANCED (disparadores: datos personales y de salud, esquema de base de datos)
- Fase actual: Fase 1
- Depende de: INC-02 (`docs/specs/patients-identification.md`) e INC-03 (`catalog-services.md`, `catalog-services-admin.md`, `catalog-codes.md`), ya en `main`. No depende de INC-04A ni de la migración 0011.

## Objetivo

Que recepción, tras identificar al paciente, elija el servicio y deje registrada la admisión: servicio directo con motivo, terapia habilitada, consulta psicológica previa aceptada o fin sin contratación. Para terapias, recepción declara lo que sabe (tratamiento vigente, última atención y sustento), sin diagnosticar, y queda quién, cuándo y qué cambió.

Fuentes: `docs/handoff/11_Roadmap_incrementos.md` INC-05; `02` B02, B02.1, B02.2; `03` §3 (B02) y §4; `04` D03 y D04; `05` UI-03 y §4; `10` DEC-09, 10, 23, 37; CA-03 a CA-07 (`APP_MADRE_Handoff_Discovery_v0.1.md`).

Decisión del usuario sobre el pendiente #2 («tratamiento vigente»), textual: «Sí, que recepción lo declare en la admisión, con trazabilidad. debe saber cuando se atendio la ultima vez y si tiene un sustento». Propuesta aceptada: recepción marca si hay tratamiento vigente (sí/no) y anota en qué se basa; la fecha de la última atención clínica se declara; queda quién, cuándo y cada cambio posterior; más adelante el dato podrá calcularse desde atenciones reales.

Requisito del usuario: «Trazabilidad obligatoria en servicios y atenciones: quien, cuando y que cambio».

## Alcance y reglas

- Incluye:
  - Fase 1: migración 0012, lectura del catálogo para admisión, reglas, servicio y Server Actions con su registro de auditoría.
  - Fase 2: pantalla UI-03 para un paciente, como segunda etapa de `/dashboard/attention/new`.
  - Fase 3: admisiones anteriores del paciente a la vista, corrección e historial de cambios.
  - Fase 4: admisión conjunta de pareja y familia.
- No incluye:
  - Condiciones comerciales, precios, ofertas, programación, Cliente/Tutor, consentimiento y pago (INC-06, INC-07).
  - Diagnóstico, historia clínica, adjuntar o guardar documentos (solo una referencia en texto).
  - Calcular la última atención o el tratamiento vigente desde asistencias o contrataciones: no existen todavía.
  - Atajo de paquete vigente (DEC-37): no hay contrataciones.
  - Administrar en el catálogo la ruta de admisión o los participantes de un servicio (no hay cambios en UI-18).
  - Borrar o anular admisiones; historial en la ficha del paciente (UI-10, INC-09).
  - Profesionales, horarios o cualquier cosa de INC-04A.
  - Importar pacientes o atenciones históricas.
  - Cambios en `lib/navigation.ts`, `lib/roles.ts`, `lib/auth.ts` y `lib/db.ts`: no hace falta ninguno (misma ruta y mismo permiso).

Reglas:

- RN-01: la admisión requiere un paciente ya identificado y un servicio activo del catálogo (no hay segunda lista de servicios).
- RN-02: la ruta de admisión depende de la categoría del servicio: `consultation` (Consulta psicológica), `therapeutic` (Psicoterapia, Terapias especializadas, Terapia cognitivo conductual), `direct` (Estimulación, Otros servicios, Servicios integrales), `online` (Atención online). Una categoría creada después queda como `therapeutic` (supuesto S1: ante la duda se exige validar).
- RN-03: en `online`, recepción indica si la atención elegida es de terapia; si lo es se aplica 02.1, si no solo motivo (supuesto S2).
- RN-04: sin validación terapéutica se pide únicamente el motivo (1 a 500 caracteres). Sin preguntas de requisitos genéricos.
- RN-05: «paciente previamente registrado» lo determina el servidor: la ficha del paciente fue creada antes de hoy (`America/Lima`). El alta hecha en esta atención no cambia la ruta. No se acepta ese dato del navegador.
- RN-06: paciente previo: recepción declara tratamiento vigente (sí/no), fecha de la última atención clínica (una fecha o «No consta») y si tiene sustento (sí/no). Se preguntan los tres siempre, haya o no tratamiento vigente.
- RN-07: paciente nuevo: recepción declara si trae referencia, documento, informe o diagnóstico preliminar (sustento sí/no). No se pregunta tratamiento ni última atención.
- RN-08: con sustento, es obligatorio anotar en qué se basa (texto, 1 a 500) y si la indicación es vigente, pertinente y válida (sí/no). Sin sustento no hay indicación válida.
- RN-09: la terapia queda habilitada solo si hay sustento e indicación válida y, además, para un paciente previo, hay tratamiento vigente o la última atención está dentro de 12 meses. La fecha no puede ser futura ni anterior a 1900. «Dentro de 12 meses» incluye el mismo día del año anterior (supuesto S3).
- RN-10: terapia habilitada pasa sin pedir motivo.
- RN-11: terapia no habilitada: se ofrece consulta psicológica previa. Si se acepta, se elige un servicio de ruta `consultation` y su motivo. Si no, la admisión termina sin contratación. Ambas decisiones se guardan.
- RN-12: el servidor recalcula ruta y resultado; no acepta del navegador el resultado ni campos que no correspondan a la rama.
- RN-13: cada alta y cada corrección escribe, en la misma sentencia, una fila en `admission_changes` con quién, cuándo, antes y después. La aplicación nunca actualiza ni borra esas filas.
- RN-14: la fecha de última atención y el tratamiento vigente son declaraciones, se muestran como «declarado» con su autor y fecha, y no se deducen de la existencia de la ficha ni de pagos.
- RN-15: en `psicopareja` y `psicofamilia` la validación 02.1 se hace una sola vez sobre la atención conjunta (DEC-23). Pareja: exactamente 2 pacientes; familia: 2 o más (DEC-09, DEC-10). Cada miembro tiene su ficha, sin contacto. La atención conjunta es «previa» solo si todos los miembros lo son (supuesto S4). Lo mismo para el registro de miembros en `consultapareja` y `onlinepareja`.
- RN-16: hasta la Fase 4, los servicios de pareja o familia se muestran deshabilitados con «Disponible más adelante» y el servidor los rechaza.
- RN-17: textos visibles en español; identificadores en inglés; colores por tokens. Ningún dato de la admisión va en la URL ni en los logs (solo operación y SQLSTATE).

## Actores y matriz de acceso

| Actor o rol | Registrar, consultar, corregir y ver historial | Condición |
|---|---|---|
| `reception`, `admin`, `superadmin` | Sí | `patients:manage` y acceso activo, verificado en servidor en cada llamada |
| `psychologist`, `user` | No | Sin `patients:manage` |
| Sin sesión o sin fila activa | No | La ruta redirige; la acción devuelve error genérico |

## Diseño y dependencias

Módulo nuevo `modules/admissions/`: la admisión (D03) es un dominio propio que consumirá INC-06. `modules/reception` solo tiene Inicio y Agenda con datos de prueba y no aporta nada a esta etapa. Solo se importa la API pública de `patients` y `catalog`. Sin paquetes nuevos. Antes de escribir rutas o acciones, leer la guía en `node_modules/next/dist/docs/` (`AGENTS.md`).

| Pieza | Origen | Fase |
|---|---|---|
| `db/migrations/0012_admissions.sql` | nuevo | 1 |
| `modules/catalog/schemas/catalog.schema.ts`, `services/catalog.service.ts`, `server.ts` | existentes: se añade `admissionRowSchema` y `listAdmissionCatalog()` (misma fila y código visible más `admissionRoute` y `participants`); las lecturas actuales no cambian | 1 |
| `modules/patients/server.ts` | existente: exporta también `todayInLima` | 1 |
| `modules/admissions/{schemas/admissions.schema.ts, types/admissions.types.ts, utils/admissionRules.ts, services/admissions.service.ts, actions/admissions.actions.ts}` | nuevos, con el patrón de `modules/patients` | 1 |
| `modules/patients/components/PatientIdentification.tsx` | existente: props opcionales `onPatientChange(patient \| null)` y `showHeading` (un solo `h1` y reutilización para miembros); sin props se comporta igual | 2 |
| `modules/patients/index.ts` | existente: exporta `type Patient` y `todayInLima` | 2 |
| `modules/admissions/components/NewAttention.tsx` | nuevo: compone identificación y admisión; el paciente y la selección quedan visibles | 2 |
| `modules/admissions/components/AdmissionForm.tsx` | nuevo: servicio, preguntas de la rama y resultado; reutilizado para corregir | 2 |
| `modules/admissions/index.ts`; `app/dashboard/attention/new/page.tsx` | nuevo; existente (carga `listAdmissionCatalog()` y renderiza `<NewAttention />`) | 2 |
| `Select` (categoría y servicio), `ToggleGroup` (sí/no), `Input`, `Label`, `Button`, `Card`, `Badge`, `Sheet`, `Skeleton` | shadcn (instalado) | 2 y 3 |
| `Textarea` (motivo y sustento) | shadcn (instalar: `npx shadcn@latest add textarea`) | 2 |
| Fecha de última atención | `<input type="date">` dentro de `Input`, más opción «No consta» | 2 |
| `modules/admissions/components/AdmissionHistory.tsx` | nuevo: admisiones del paciente e historial en `Sheet`, siguiendo `CatalogHistorySheet` (que es interno de otro módulo y solo de catálogo) | 3 |

Historial existente revisado: `catalog_changes` cubre solo servicios y categorías (su `check` de `entity` y su presentación son del catálogo); pacientes solo tiene `created_by`. Por eso se crea `admission_changes` con la misma forma que `catalog_changes`.

Pantalla (Fase 2): debajo del paciente identificado aparece «Servicio y admisión»: categoría, servicio (con su código visible, sin precio), y solo las preguntas de su ruta. En rama terapéutica se indica «Paciente ya registrado» o «Paciente nuevo» según RN-05. Cambiar de documento o de servicio limpia las respuestas. Acción principal «Guardar admisión»; el resultado dice «Admisión registrada», «Terapia habilitada», «Consulta previa registrada» o «Finalizado sin contratación», con autor y hora, sin avanzar a condiciones ni crear citas.

## Contratos y datos

```ts
type AdmissionInput = {
  requestId: string;          // uuid created by the form; a retry does not duplicate
  patientIds: string[];       // exactly 1 until phase 4
  serviceId: number;          // requested service
  isTherapy: boolean | null;  // only for route "online"
  reason: string | null;      // only without therapy check
  therapy: null | {
    activeTreatment: boolean | null;  // previously registered only
    lastAttention: { known: true; date: string } | { known: false } | null; // previously registered only
    hasSupport: boolean;
    supportReference: string | null;  // required if hasSupport
    indicationValid: boolean | null;  // required if hasSupport
  };
  consultation: null | { accepted: true; serviceId: number; reason: string } | { accepted: false };
};
type AdmissionOutcome = "enabled" | "prior_consultation" | "no_contract";
type Failure = { ok: false; error: string; fieldErrors?: Record<string, string> };
```

Schemas zod estrictos en `admissions.schema.ts`; los tipos se derivan con `z.infer`.

| Server Action | Request | Response | Fase |
|---|---|---|---|
| `getAdmissionContextAction` | `{ patientIds }` | `{ ok: true; previouslyRegistered: boolean }` | 1 |
| `registerAdmissionAction` | `AdmissionInput` | `{ ok: true; admissionId: string; outcome: AdmissionOutcome; createdAt: string }` | 1 |
| `listPatientAdmissionsAction` | `{ patientId }` | `{ ok: true; admissions: AdmissionSummary[] }` (últimas 20, más recientes primero) | 3 |
| `updateAdmissionAction` | `{ admissionId, version, data: AdmissionInput sin requestId, patientIds ni serviceId }` | `{ ok: true; outcome; version }` | 3 |
| `getAdmissionHistoryAction` | `{ admissionId }` | `{ ok: true; changes: { at, actor, action, fields: { label, before, after }[] }[] }` | 3 |

### Migración 0012 (una sola, para las cuatro fases)

- `catalog_categories.admission_route text not null default 'therapeutic'` con `check` de los cuatro valores; se asigna a las ocho categorías iniciales por `number` (1 `consultation`; 2, 3, 4 `therapeutic`; 5, 7, 8 `direct`; 6 `online`).
- `catalog_services.participants text not null default 'single'` (`single`, `couple`, `family`); por `number`: 3, 7, 24 `couple`; 8 `family`. El `number` no es editable desde la aplicación.
- `admissions`: `id uuid` PK; `request_id uuid not null unique`; `requested_service_id` y `service_id` (FK a `catalog_services`); `requested_service_label` y `service_label text` (código y nombre al registrar; el catálogo no es retroactivo); `previously_registered boolean`; `therapy_check boolean`; `active_treatment boolean null`; `last_attention_on date null`; `has_support boolean null`; `support_reference text null`; `indication_valid boolean null`; `reason text null`; `outcome text`; `version integer not null default 1`; `created_by text not null`; `created_at timestamptz default now()`.
  - Constraints: valores de `outcome`; textos entre 1 y 500; `support_reference` solo y siempre con `has_support`; `indication_valid` solo con `has_support`; `prior_consultation` exige `reason`; `no_contract` no lo tiene; `enabled` con `therapy_check` exige `indication_valid` y sin `reason`; `enabled` sin `therapy_check` exige `reason`; `last_attention_on >= 1900-01-01`.
- `admission_patients`: `(admission_id, patient_id)` PK; `patient_id` FK a `patients(person_id)`; índice por `patient_id`.
- `admission_changes`: `id bigint` identity; `admission_id` FK; `action` (`create`, `update`); `actor_id text not null`; `changed_at timestamptz default now()`; `before jsonb null`; `after jsonb not null`; índice `(admission_id, changed_at desc)`.
- `created_by` y `actor_id` guardan `app_users.id` como texto, igual que `catalog_changes`.
- Down manual comentado en el archivo (solo base local o desechable): borrar las tres tablas, las dos columnas y la fila de `schema_migrations`.
- Se aplica sin la 0011 y no toca nada de ella. Aplicarla en una base real o compartida requiere orden expresa del usuario.
- La clasificación inicial de categorías y servicios queda trazada por el propio archivo y `schema_migrations`; no escribe en `catalog_changes`.

## No funcionales

- Auditoría: RN-13. Los errores no escriben nada parcial (una sola sentencia con CTE, como el catálogo).
- Privacidad: se guarda lo mínimo; la pantalla advierte «Anota solo la referencia del sustento, no diagnósticos».
- Accesibilidad: controles con etiqueta, errores junto a su campo, resultado anunciado con `role="status"`, controles de al menos 36 px como en UI-02.
- Desktop First; usable a 390 px sin desplazamiento horizontal.

## Fallos, seguridad y recuperación

| Fallo o amenaza | Detección | Respuesta | Recuperación |
|---|---|---|---|
| Llamada sin permiso | `getActor` y `can` en cada acción | Error genérico, sin escritura | Ninguna |
| Cliente manipula ruta, resultado o «previo» | Schema estricto y recálculo en servidor | Rechazo | Reintentar desde la pantalla |
| Servicio desactivado entre carga y guardado | El servicio se relee al guardar | «Ese servicio ya no está disponible. Actualiza la página.» | Elegir otro |
| Doble envío o reintento | `request_id` único | Devuelve la admisión ya guardada | Ninguna |
| Dos correcciones simultáneas | `version` en el `where` | «Otra persona cambió esta admisión. Vuelve a abrirla.» | Recargar y reaplicar |
| Error de base | SQLSTATE en log, sin datos | Error genérico; se conservan las respuestas en pantalla | Reintentar |

## Criterios de aceptación

Fase 1 (verificables con tests y lectura de la migración):

- [x] AC-01 (RN-02, RN-15) Dado el catálogo sembrado, cuando se aplica la 0012, entonces cada categoría tiene la ruta de RN-02, los servicios 3, 7 y 24 son de pareja, el 8 de familia y el resto individuales.
- [x] AC-02 (RN-04, CA-03) Dado un servicio no terapéutico, cuando se registra con motivo, entonces el resultado es `enabled`; sin motivo o con campos terapéuticos se rechaza.
- [x] AC-03 (RN-06, RN-09, RN-10, CA-04) Dado un paciente previo con tratamiento vigente, sustento e indicación válida, cuando se registra, entonces queda `enabled` sin motivo.
- [x] AC-04 (RN-09, CA-05) Dado un paciente previo sin tratamiento, con última atención dentro de 12 meses (incluido el límite exacto) y antecedente válido, entonces queda `enabled`.
- [x] AC-05 (RN-09, RN-11, CA-06, negativo) Dado un paciente previo sin tratamiento y con última atención de hace más de 12 meses o «No consta», entonces nunca queda `enabled`, aunque se declare indicación válida.
- [x] AC-06 (RN-07, RN-09, CA-07) Dado un paciente nuevo, cuando hay sustento e indicación válida queda `enabled`; sin sustento o con indicación no válida no.
- [x] AC-07 (RN-05, negativo) Dado un paciente creado hoy, cuando se pide su contexto o se registra, entonces se trata como nuevo; creado antes de hoy, como previo; un «previo» enviado por el navegador se rechaza.
- [x] AC-08 (RN-11) Dada una terapia no habilitada, cuando se acepta consulta previa se guarda como `prior_consultation` con un servicio de consulta y motivo, conservando la terapia pedida; si no se acepta, `no_contract`. Elegir como consulta un servicio de otra ruta se rechaza.
- [x] AC-09 (RN-13) Dado un registro correcto, entonces existe la admisión, su paciente y una fila `create` con autor, fecha y datos; si algo falla no queda nada.
- [x] AC-10 (RN-12, RN-17, negativo) Dado un actor sin `patients:manage`, un campo extra, un servicio inactivo o de pareja/familia (RN-16), entonces se rechaza sin escribir, y ningún log contiene motivo, sustento ni documento.

Fase 2:

- [ ] AC-11 (RN-01) Dado un paciente identificado, cuando se muestra UI-03, entonces se ven paciente, categoría y servicio, sin precio, condiciones, contacto, Cliente/Tutor ni pago; sin paciente no aparece.
- [ ] AC-12 (RN-03, RN-04) Dado cada tipo de ruta, entonces solo se muestran sus controles; en online aparece la pregunta de terapia.
- [ ] AC-13 (RN-06, RN-07, RN-14) Dado un servicio terapéutico, entonces el paciente previo ve las tres preguntas y el nuevo solo la de sustento, sin preguntas de requisitos genéricos.
- [ ] AC-14 (RN-10, RN-11) Dada una terapia habilitada no se pide motivo; no habilitada, se muestra la oferta de consulta previa con aceptar y no aceptar.
- [ ] AC-15 (RN-16) Los servicios de pareja y familia aparecen deshabilitados.
- [ ] AC-16 Dado un error de guardado, entonces se conservan las respuestas; dado el éxito, se ve el resultado sin crear citas ni contratación.

Fase 3:

- [ ] AC-17 (RN-14) Dado un paciente con admisiones, cuando se identifica, entonces recepción ve la última atención declarada («No consta» si no hay), el tratamiento y el sustento, con quién y cuándo, y la lista de admisiones.
- [ ] AC-18 (RN-09, RN-13) Dada una corrección, entonces el servidor recalcula el resultado y añade una fila `update` con antes y después; el paciente, el servicio pedido, el «previo» y la fecha de alta no cambian, y la regla de 12 meses se evalúa contra la fecha de la admisión.
- [ ] AC-19 (RN-13) Dado el historial, entonces muestra quién, cuándo y cada campo cambiado, del más reciente al más antiguo.
- [ ] AC-20 (negativo) Dada una versión desactualizada o un actor sin permiso, entonces no se cambia nada.

Fase 4:

- [ ] AC-21 (RN-15) Dado `psicopareja` o `psicofamilia`, cuando se identifican los miembros, entonces se registra una sola admisión con todos, con una única validación.
- [ ] AC-22 (RN-15, negativo) Pareja con 1 o 3 pacientes, familia con 1, o un paciente repetido se rechazan.
- [ ] AC-23 (RN-15) La rama es «previa» solo si todos los miembros estaban registrados antes de hoy.

## Trazabilidad

| RN | Contrato o tabla | AC | Prueba |
|---|---|---|---|
| RN-01 | `listAdmissionCatalog`, `admissions` | AC-11 | `catalog.service.test.ts`, `NewAttention.test.tsx` |
| RN-02, RN-03 | `admission_route` | AC-01, AC-12 | `catalog.service.test.ts`, `admissionRules.test.ts`, `AdmissionForm.test.tsx` |
| RN-04, RN-10 | `AdmissionInput`, constraints | AC-02, AC-03, AC-14 | `admissions.schema.test.ts`, `admissionRules.test.ts` |
| RN-05 | `getAdmissionContextAction` | AC-07 | `admissions.service.test.ts` |
| RN-06 a RN-09 | `therapy`, `admissions` | AC-03 a AC-06, AC-13 | `admissionRules.test.ts`, `AdmissionForm.test.tsx` |
| RN-11 | `consultation`, `outcome` | AC-08, AC-14 | `admissionRules.test.ts`, `admissions.service.test.ts` |
| RN-12, RN-17 | acciones | AC-10 | `admissions.actions.test.ts` |
| RN-13 | `admission_changes` | AC-09, AC-18 a AC-20 | `admissions.service.test.ts` |
| RN-14 | `listPatientAdmissionsAction` | AC-13, AC-17 | `AdmissionHistory.test.tsx` |
| RN-15 | `admission_patients`, `participants` | AC-01, AC-21 a AC-23 | `admissionRules.test.ts`, `NewAttention.test.tsx` |
| RN-16 | `participants` | AC-10, AC-15 | `admissions.service.test.ts`, `AdmissionForm.test.tsx` |

## Matriz de pruebas

| Cambio | Unit | Integración | E2E / manual | Seguridad | Migración / rollback |
|---|---|---|---|---|---|
| Admisión (formulario y acciones) | Sí | DB local o desechable si hay | UAT con datos de prueba: CA-03 a CA-07, feliz y negativo | Acciones sin permiso y campos manipulados | — |
| Esquema 0012 | Lectura del SQL (como `0007` y `0008`) | Constraints en base local o desechable | — | — | Aplicar y revertir solo en base local o desechable; si no hay, NO EJECUTADO |

## Tests

- `modules/admissions/utils/admissionRules.test.ts`: todas las ramas de 02.1, límite de 12 meses (día exacto, un día antes, 29 de febrero), «No consta», fecha futura, online, pareja y familia (Fase 4).
- `modules/admissions/schemas/admissions.schema.test.ts`: estrictos, textos (vacío, 500, 501), campos condicionales, lectura de la migración.
- `modules/admissions/services/admissions.service.test.ts` (base mockeada): una sola sentencia con auditoría, contexto «previo», `request_id` repetido, servicio inactivo, versión desactualizada (Fase 3).
- `modules/admissions/actions/admissions.actions.test.ts`: permisos, errores genéricos y logs sin datos.
- `modules/catalog/services/catalog.service.test.ts`: `listAdmissionCatalog` y la asignación de rutas en la 0012; las pruebas actuales siguen pasando.
- `modules/patients/components/PatientIdentification.test.tsx`: aviso de cambio de paciente y sin encabezado; comportamiento actual intacto.
- `AdmissionForm.test.tsx`, `NewAttention.test.tsx`, `AdmissionHistory.test.tsx` y `app/dashboard/attention/new/page.test.tsx` (mockea acciones y catálogo).

## Reutilización

`PatientIdentification` y `PatientSummary` (identificación), el permiso `patients:manage` que ya usa la ruta, `listAdmissionCatalog` sobre el catálogo existente, `todayInLima`, el patrón de acciones de `patients` y el de escritura con historial de `catalog`.

## Archivos sensibles

- `db/migrations/0012_admissions.sql`

## Plan de tareas

### Fase 1
datos, reglas y servidor (sin cambio visible; 15 archivos)

- [x] T1 — Migración 0012 · archivos: `db/migrations/0012_admissions.sql` · depende de: — · secuencial (base)
- [x] T2 — Lectura de catálogo para admisión y export de `todayInLima` · archivos: `modules/catalog/schemas/catalog.schema.ts`, `modules/catalog/services/catalog.service.ts`, `modules/catalog/services/catalog.service.test.ts`, `modules/catalog/server.ts`, `modules/patients/server.ts` · depende de: T1 · paralelo
- [x] T3 — Contratos y reglas de admisión · archivos: `modules/admissions/schemas/admissions.schema.ts` y `.test.ts`, `modules/admissions/types/admissions.types.ts`, `modules/admissions/utils/admissionRules.ts` y `.test.ts` · depende de: T1 · paralelo
- [x] T4 — Servicio con auditoría · archivos: `modules/admissions/services/admissions.service.ts` y `.test.ts` · depende de: T2, T3 · secuencial
- [x] T5 — Server Actions · archivos: `modules/admissions/actions/admissions.actions.ts` y `.test.ts` · depende de: T4 · secuencial

### Fase 2
pantalla UI-03 (un paciente; ~11 archivos)

- [ ] T1 — Instalar `textarea` · archivos: `components/ui/textarea.tsx` · depende de: Fase 1 · secuencial (base)
- [ ] T2 — Identificación reutilizable · archivos: `modules/patients/components/PatientIdentification.tsx` y `.test.tsx`, `modules/patients/index.ts` · depende de: — · paralelo
- [ ] T3 — Formulario de admisión · archivos: `modules/admissions/components/AdmissionForm.tsx` y `.test.tsx` · depende de: T1 · paralelo
- [ ] T4 — Composición y ruta · archivos: `modules/admissions/components/NewAttention.tsx` y `.test.tsx`, `modules/admissions/index.ts`, `app/dashboard/attention/new/page.tsx` y `page.test.tsx` · depende de: T2, T3 · secuencial

### Fase 3
antecedentes, corrección e historial (~13 archivos)

- [ ] T1 — Contratos y servicio de consulta, corrección e historial · archivos: `admissions.schema.ts`, `admissions.types.ts`, `admissions.service.ts` y sus tests · depende de: Fase 2 · secuencial (base)
- [ ] T2 — Acciones · archivos: `admissions.actions.ts` y `.test.ts` · depende de: T1 · secuencial
- [ ] T3 — Antecedentes, historial y modo corrección · archivos: `AdmissionHistory.tsx`, `AdmissionForm.tsx`, `NewAttention.tsx` y sus tests · depende de: T2 · secuencial

### Fase 4
pareja y familia (~8 archivos)

- [ ] T1 — Reglas y servidor para varios pacientes · archivos: `admissionRules.ts`, `admissions.schema.ts`, `admissions.service.ts` y sus tests · depende de: Fase 3 · secuencial (base)
- [ ] T2 — Miembros en pantalla · archivos: `NewAttention.tsx`, `AdmissionForm.tsx` y sus tests · depende de: T1 · secuencial

## Preguntas abiertas

Cada una tiene un comportamiento provisional ya escrito arriba; aprobar la spec sin cambios lo acepta.

1. «Paciente previamente registrado»: se determina por la ficha del sistema (RN-05). Un paciente antiguo del centro que aún no está cargado se trata como nuevo (solo se le pide sustento y no se anota su última atención), y alguien registrado otro día que nunca se atendió se trata como previo. ¿Debe recepción poder declarar «ya se atendía en el centro» (o lo contrario)?
2. ¿Quién puede afirmar que la indicación es válida? `04` D03 pide «personal autorizado». Provisional: recepción registra el resultado que consta en el sustento. ¿Hace falta anotar además el nombre de quien lo verificó?
3. Atención online: el catálogo no dice si es terapia. Provisional: lo indica recepción (RN-03).
4. Una categoría nueva queda como terapéutica y un servicio nuevo como individual, sin forma de cambiarlo desde la aplicación. ¿Se necesita administrarlo en el catálogo (otro incremento)?
5. ¿En servicios no terapéuticos también debe declararse la última atención y el sustento? Provisional: no se preguntan (CA-03); desde la Fase 3 sí se ven los antecedentes registrados.
6. Pareja o familia con miembros nuevos y previos: provisional, rama de «nuevo» (RN-15). ¿Es correcto? ¿Familia tiene un máximo de miembros?
7. ¿Puede corregir una admisión cualquier persona de recepción, sin motivo de la corrección ni plazo? Provisional: sí.

## Definition of Done

AC de la fase con evidencia en el veredicto del reviewer; lo no ejecutado de la matriz figura como NO EJECUTADO con su motivo. INC-05 se cierra al terminar las cuatro fases y su UAT (`docs/SETUP.md`, «UAT y cambios solicitados»).
