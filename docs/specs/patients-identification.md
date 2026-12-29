# INC-02: Pacientes (identificación, listado y ficha)

- Módulo: patients
- Estado: aprobado
- ID: SPEC-patients-identification
- Riesgo: alto (datos personales, incluidos menores, en un centro de salud; autorización; esquema y migración)
- Ruta: SDD-ADVANCED (disparadores: datos personales y de salud, esquema de base de datos, permisos)
- Fase actual: Fase 3
- Depende de: `docs/specs/users-madre-roles.md` (INC-01, en `main`, UAT aceptada según `docs/evidence/users-madre-roles-uat.md`; aporta `patients:manage`)

## Objetivo

Que recepción busque por DNI o CE a la persona que será atendida y recupere o registre un único paciente, con clasificación automática y sin datos de contacto, y que después pueda listar los pacientes y ver su identificación. Es la primera etapa del flujo continuo de recepción (DEC-08), con persistencia real.

Fuentes: `docs/handoff/11_Roadmap_incrementos.md` §2 e INC-02; `10` DEC-02, 03, 04, 07, 09 y 10, reglas RN-PAC y §10 (#18, #19); `01` §4 y §6; `02` B01; `03` §3 y §8; `04` §2 y D01/D02; `05` UI-02, UI-09, UI-10 y §4; `06`; CA-01 y CA-02 (`APP_MADRE_Handoff_Discovery_v0.1.md`, «Criterios observables de aceptación»).

Esta spec reemplaza al borrador anterior `patients-registry.md` (sin commit, solo en el checkout principal, anterior a que `main` tuviera INC-01 y las pantallas de recepción). Ese borrador no debe aprobarse ni integrarse.

## Alcance y reglas

- Incluye:
  - Fase 1: tablas de persona y paciente; «Nueva atención: paciente» (UI-02): buscar, recuperar o registrar.
  - Fase 2: listado (UI-09) y ficha de identificación en panel lateral (UI-10).
  - Fase 3: retirar del Inicio el buscador con datos ficticios y enlazar al real.
- No incluye:
  - Servicio, admisión y etapas siguientes (UI-03 a UI-08). No se persiste «paciente previo o nuevo» (D03, INC-05).
  - Cliente/Tutor, celular, correo y consentimiento (INC-07). No se crean sus tablas.
  - Vínculo entre pacientes de pareja o familia (DEC-09, DEC-10): cada miembro se registra por separado; el vínculo llega con la contratación.
  - Editar, borrar, fusionar o importar pacientes, incluida la matriz histórica.
  - En la ficha: contrataciones, agenda, antecedentes, saldos y última atención (INC-08, INC-09).
  - Acceso del psicólogo a pacientes.
  - Búsqueda por nombre dentro de «Nueva atención» (`05` UI-02 y DEC-07 la definen por documento; por nombre se busca en el listado).
  - Agenda, «Por hacer» y sus datos de prueba: siguen ficticios.
  - Cambios en `lib/roles.ts`, `lib/auth.ts` o `lib/db.ts`.

Reglas:

- RN-01: un paciente se identifica por tipo (`DNI` o `CE`) y número, ambos obligatorios. No hay dos personas con el mismo tipo y número (DEC-07, RN-PAC-02).
- RN-02: antes de registrar se busca. El alta aparece solo tras una búsqueda sin resultado y usa el tipo y número buscados, sin permitir cambiarlos en el formulario.
- RN-03: el número se normaliza (sin espacios, en mayúsculas), se guarda como texto y conserva los ceros a la izquierda (`04` D01).
- RN-04 (validación por tipo, **supuestos S1 y S2**): DNI son exactamente 8 dígitos; CE son de 8 a 12 letras o números. El tipo lo elige recepción; no se deduce por la longitud.
- RN-05: nombres, apellidos y fecha de nacimiento son obligatorios; la fecha es real y no futura (`02` B01, `04` D01). No se bloquea por edad mínima. Supuesto S3: nombres y apellidos se normalizan a Unicode NFC antes de recortar y validar (una tilde descompuesta quedaría en `search_name`); después se recortan, con espacios simples, sin caracteres de control y hasta 100 caracteres; fecha desde 1900-01-01 (convención de `0002`).
- RN-06: la clasificación se calcula, no se elige ni se guarda: «Adulto» desde los 18 años; antes, «Niño o adolescente» (`02` B01). Supuesto S4: «hoy» es la fecha en `America/Lima` y quien nació un 29 de febrero cumple años el 1 de marzo en años no bisiestos.
- RN-07: el paciente no tiene celular ni correo: no se piden, no se muestran, no viajan en ningún contrato de paciente y no hay columnas para ellos (DEC-02, 03, 04).
- RN-08: si el documento ya existe al guardar, no se crea ni modifica nada; se devuelve el paciente existente. Vale también para dos altas simultáneas.
- RN-09: tras buscar o registrar se indica «Paciente ya registrado» o «Paciente nuevo».
- RN-10: toda lectura y escritura exige `patients:manage`, verificado en el servidor en cada solicitud.
- RN-11: términos de búsqueda, nombres, documentos y fechas no van en la URL ni en los logs (`03` §8). Incluye el log de desarrollo de Next: `next.config.ts` fija `logging: { serverFunctions: false }`.
- RN-12: en el listado, el término se normaliza primero a Unicode NFC (después, espacios simples y recorte; hasta 100 caracteres, contados tras normalizar) y solo entonces se interpreta y compara. Con algún dígito busca el número de documento exacto (normalizado como en RN-03, de cualquier tipo). Sin dígitos devuelve quien coincida por nombre (todas las palabras, sin distinguir mayúsculas ni tildes) **o** por número de documento exacto normalizado como en RN-03 (cubre el CE formado solo por letras). Sin término, lista todos por apellidos y nombres, de 8 en 8.
- RN-13: textos visibles en español; identificadores en inglés; colores solo por tokens.

## Actores y matriz de acceso

Según la matriz de `docs/specs/users-madre-roles.md` y `lib/roles.ts`.

| Actor o rol | Buscar, registrar, listar y ver ficha | Condición |
|---|---|---|
| `reception`, `admin`, `superadmin` | Sí | `patients:manage` y acceso activo |
| `psychologist` | No | No tiene `patients:manage` |
| `user` | No | No tiene `patients:manage` |
| Sin sesión | No | La ruta va a `/sign-in`; la acción devuelve error genérico |
| Sesión sin fila activa (invitada o revocada) | No | La ruta va a `/`; la acción devuelve error genérico |

La marca «También atiende como psicólogo» no quita ni añade permisos aquí.

## Diseño y dependencias

Módulo nuevo `modules/patients/`. Motivo: el paciente (D01) es un dominio propio que consumirán INC-05 a INC-09; `modules/reception` contiene hoy Inicio y Agenda con datos ficticios. Ningún módulo importa archivos internos del otro (SETUP §1); la futura atención continua usará la API pública de `patients`.

Se sigue el patrón de `modules/users`: página de servidor, Server Actions y componente de navegador. Sin paquetes nuevos, TanStack Query ni TanStack Table. Antes de escribir rutas, leer la guía correspondiente en `node_modules/next/dist/docs/` (`AGENTS.md`).

| Pieza | Origen | Fase |
|---|---|---|
| `Button`, `Input`, `Label`, `Card`, `Badge`, `ToggleGroup` (tipo de documento) | shadcn (instalado) | 1 |
| `Table`, `Sheet` | shadcn (instalado) | 2 |
| Fecha de nacimiento | `<input type="date">` nativo dentro de `Input` | 1 |
| `modules/patients/components/PatientIdentification.tsx` | nuevo: búsqueda, resultado y alta en una vista | 1 |
| `modules/patients/components/PatientSummary.tsx` | nuevo: datos de identificación; lo usan UI-02 y la ficha | 1 |
| `modules/patients/components/PatientsView.tsx` | nuevo: tabla, búsqueda y paginación, siguiendo `modules/users/components/UsersView.tsx` sin parámetros en la URL (RN-11) y sin filtros de usuarios | 2 |
| `modules/patients/components/PatientDetailSheet.tsx` | nuevo: panel lateral según `05` §4, siguiendo `UserDetailSheet.tsx` (que es de otro módulo) | 2 |
| `lib/db.ts` (`getDb`), `lib/auth.ts` (`requirePermission`, `getActor`), `lib/roles.ts` (`can`) | existente, sin cambios | 1 a 3 |
| `buttonVariants` sobre `Link` de `next/link` (enlaces del Inicio, como `UsersNoAccess.tsx`) | shadcn (instalado) | 3 |
| `modules/reception/components/ReceptionHome.tsx` | existente, se modifica | 3 |
| `modules/reception/components/ReceptionHome.test.tsx` | nuevo: prueba la rama sin `patients:manage`, que ningún rol actual alcanza | 3 |
| `lib/navigation.ts`, `lib/navigation.test.ts` | existente, se modifica | 1 y 2 |
| `next.config.ts`, `next.config.test.ts` | existente, se modifica: solo añade `logging` | 1 |

Log de Server Actions (RN-11): Next 16 trae `logging.serverFunctions: true` (`node_modules/next/dist/server/config-shared.js`) y en desarrollo imprime los argumentos de cada Server Action, aquí documento y fecha de nacimiento. `next.config.ts` añade `logging: { serverFunctions: false }`. Es un ajuste global: apaga ese log para todas las Server Actions, también las de `users`. `getSecurityHeaders` y `headers()` no cambian.

Rutas y menú:

- `app/dashboard/attention/new/page.tsx` (nuevo, Fase 1): `requirePermission("patients:manage")` y `<PatientIdentification />`.
- `app/dashboard/patients/page.tsx` (nuevo, Fase 2): `requirePermission("patients:manage")`, primera página desde `modules/patients/server.ts` y `<PatientsView />`. No hay ruta por paciente: la ficha usa los datos de la fila.
- `NAV_ITEMS` queda así: Inicio, «Nueva atención» (`/dashboard/attention/new`, `patients:manage`, Fase 1), «Pacientes» (`/dashboard/patients`, `patients:manage`, Fase 2), Usuarios, Agenda. En Fase 2 «Pacientes» sale de `UPCOMING_MODULES`.

Qué pasa con `modules/reception/`:

| Elemento | Decisión |
|---|---|
| `PatientSearch`, `searchPatients` y sus pruebas | Se eliminan en Fase 3: buscan en datos ficticios y no encontrarían a un paciente real registrado |
| `ReceptionHome` | Se mantiene; en Fase 3 cambia el buscador por enlaces a «Nueva atención» y «Pacientes» |
| `findPeople`, `data/sample.ts`, `types/reception.types.ts`, `TodoList`, `AgendaView`, `AppointmentCard` | Se mantienen sin cambios hasta que haya citas y saldos reales (INC-04B, INC-08). Su tipo `Patient` es de datos de prueba y no se usa como contrato de `patients` |

Inicio en la Fase 3 (con `agenda:read-all`), en este orden:

1. Título «Inicio».
2. Solo con `patients:manage`: dos enlaces en una fila que puede partirse (`flex flex-wrap gap-2`), primero «Nueva atención» (`/dashboard/attention/new`, variante `default`) y después «Pacientes» (`/dashboard/patients`, variante `outline`). Cada uno es un `Link` con `buttonVariants` y al menos 44 px de alto (`h-11`). Sin componente, icono ni constante nuevos.
3. La insignia «Datos de prueba», justo encima de «Por hacer» y después de los enlaces: rotula solo los datos ficticios, nunca los enlaces reales.
4. «Por hacer» (`TodoList`), sin cambios.

Permiso de los enlaces: `app/dashboard/page.tsx` calcula `can(actor.role, "patients:manage", actor.isPsychologist)` y lo pasa como `<ReceptionHome canManagePatients={…} />` (`canManagePatients: boolean`). La elección entre `ReceptionHome` y `ReceptionNoAccess` sigue dependiendo de `agenda:read-all`. Hoy `patients:manage` y `agenda:read-all` son el mismo conjunto (`STAFF`, `lib/roles.ts`): un actor sin `patients:manage` recibe `ReceptionNoAccess`, sin enlaces, y así se cumple AC-22. El permiso se pasa igualmente para que los enlaces no dependan de esa coincidencia.

Lo que esta spec sustituye, sin editar las specs firmadas. Lo que no se nombra aquí sigue vigente.

- `reception-home.md`:
  - Desde Fase 2, «Pacientes» en RN-08.
  - Desde Fase 3, el buscador: en «Alcance y reglas», RN-01 (también su orden, por el de arriba), RN-02, AC-01 a AC-04, «No funcionales» (filtrado en el navegador y accesibilidad del buscador), «Diseño y dependencias», trazabilidad y «Tests» (`searchPatients`, `PatientSearch`).
  - Desde Fase 3, la exclusión de «Atender a alguien» (Nueva atención) del Inicio, solo en cuanto al enlace. RN-03 y AC-05 siguen vigentes para «Por hacer».
- `reception-data-access.md`, desde Fase 3:
  - «Incluye», solo «incluido el buscador».
  - RN-05, solo «El buscador no se renderiza» (ya no existe). No enviar datos sin permiso sigue vigente, igual que AC-07 y AC-08.
  - RN-06: en Inicio, «igual que hoy» y el filtrado del buscador. La parte de Agenda sigue vigente.
  - Matriz de acceso, «Buscador y "Por hacer"»: pasa a ser enlaces y «Por hacer».
  - AC-05: se retira «buscador»; «Por hacer» y Agenda siguen igual.
  - «Contratos y datos»: se elimina `PatientSearchProps`; también en la trazabilidad de RN-06.
  - «Diseño y dependencias»: `PatientSearch.tsx` se elimina y `ReceptionHome` solo entrega datos de prueba a «Por hacer».
  - «Tests»: se eliminan los casos de `PatientSearch.test.tsx`, y en `app/dashboard/page.test.tsx` «contenido y orden actuales» pasa a ser el orden de arriba.
  - RN-04 no cambia: `ReceptionNoAccess` sigue sin buscador, «Por hacer», datos ni enlaces.
- `reception-home-calls-per-day.md`: nada; «Por llamar» no cambia.
- `reception-agenda.md`: desde Fase 2, «Pacientes» en la lista «Próximamente» de RN-08.
- `auth-clerk-neon.md`, CA-52: desde Fase 1, «Usuarios» deja de ir justo después de «Inicio».

Coordinación: `reception-data-access.md` ya está en el código (`lib/navigation.ts`, `app/dashboard/page.tsx`, datos solo de servidor y `ReceptionNoAccess`). La Fase 3 toca archivos que esa spec también cambió; revisado contra el código al preparar esta fase, lo que se sustituye figura arriba. `data/sample.ts` sigue siendo solo de servidor.

## Contratos y datos

```ts
type DocumentType = "DNI" | "CE";

type Patient = {
  id: string;            // persons.id
  docType: DocumentType;
  docNumber: string;
  firstNames: string;
  lastNames: string;
  birthDate: string;     // YYYY-MM-DD
  age: number;           // derived
  classification: "minor" | "adult"; // derived
};

// Zod strict objects, validated again on the server.
type FindPatientInput = { docType: DocumentType; docNumber: string };
type RegisterPatientInput = FindPatientInput & { firstNames: string; lastNames: string; birthDate: string };
type ListPatientsInput = { q: string; page: number }; // Phase 2; q: NFC, up to 100 chars; page: integer >= 1
type PatientsPage = { rows: Patient[]; total: number; page: number; pageCount: number }; // Phase 2

type Failure = { ok: false; error: string; fieldErrors?: Partial<Record<keyof RegisterPatientInput, string>> };

findPatientAction(input: unknown): Promise<{ ok: true; patient: Patient | null } | Failure>;
registerPatientAction(input: unknown): Promise<{ ok: true; patient: Patient; existed: boolean } | Failure>;
listPatientsAction(input: unknown): Promise<({ ok: true } & PatientsPage) | Failure>; // Phase 2

// Phase 2 service, also exported by modules/patients/server.ts for the page's first load.
listPatients(input: ListPatientsInput): Promise<PatientsPage>;
```

Listado (Fase 2):

- `listPatientsSchema` (zod estricto) normaliza `q` según RN-12: `normalize("NFC")`, espacios simples, recorte y después el máximo de 100.
- `listPatientsAction` reutiliza el `handle` existente de `patients.actions.ts`; `listPatients` reutiliza `toPatient` (edad y clasificación).
- Nombre: cada palabra debe estar en `persons.search_name`. A la palabra se le aplica en SQL el mismo `lower` y `translate` de la columna (mismos caracteres que `0007`), con `%`, `_` y `\` escapados. Todo va por parámetros.
- Documento: `doc_number` igual al término sin espacios y en mayúsculas. Sin dígitos se combina con el nombre mediante `or`; un nombre que coincida además con un CE de letras solo añade esa fila.
- Sin migración, índice ni cambios en el alta.
- Una sola sentencia devuelve el total y la página, que se ajusta a la última válida (patrón de `listUsers`, `modules/users/services/users.service.ts`). Orden: apellidos, nombres e `id`.

Cada acción: actor activo con `can(actor.role, "patients:manage")`, después schema estricto y después servicio. Una entrada o actor no válido no llega a la base. Los logs llevan solo el nombre de la operación y el SQLSTATE si tiene 5 caracteres alfanuméricos.

### Matriz de esquema (#18)

Comparación de archivos: `db/migrations/0001`–`0006` del repositorio y `0007`–`0012` de la copia sin commit (solo lectura). No se conectó a ninguna base.

| Dato lógico | Repositorio 0001–0006 | Copia sin commit | Propuesta (`0007`) | Acción |
|---|---|---|---|---|
| D01/D02 `persona_id` | No existe | No existe | `persons.id uuid` | Crear |
| D01 `paciente_id` | No existe | `madre.patients.id` | `patients.person_id` (PK y FK) | Crear, comparte identidad |
| D01/D02 nombres y apellidos | Solo de operadores (`app_users`) | `name`, un solo campo | `persons.first_names`, `last_names` | Crear |
| D01 tipo de documento | No existe | No existe (solo DNI) | `persons.doc_type` `DNI`/`CE` | Crear |
| D01 número, D02 `dni` | No existe (`madre.account_details.dni_last4` es del operador) | `dni text unique`, 8 dígitos, en `patients` y `clients` | `persons.doc_number`, único con `doc_type` | Adaptar: admite CE y una sola identidad por persona |
| D01 `fecha_nacimiento` | `user_profiles.birthday` es del operador | `birth_date` opcional | `patients.birth_date date not null` | Crear obligatorio |
| D01 `edad` | No existe | No existe | Calculada | No guardar |
| D01 `clasificacion` | No existe | `category` guardada, 4 valores | Calculada, 2 valores | No adoptar |
| D01 `ultima_atencion_clinica` | No existe | No existe (deducible de `appointments`) | — | INC-08 |
| D01 exclusión de contacto | — | `patients` no tiene contacto | `persons` y `patients` sin contacto | Cumple |
| D02 `cliente_id` | No existe | `madre.clients.id` | Tabla futura que referencia `persons.id` | INC-07, no crear ahora |
| D02 celular y correo | Solo de operadores | `clients.phone` obligatorio, `email` opcional | En la tabla futura del Cliente/Tutor | INC-07, nunca en `persons` |
| Vínculo cliente-paciente | No existe | `madre.client_patients` | — | INC-07 |
| Búsqueda por nombre (soporte) | No existe | No existe | `persons.search_name` generado | Crear |
| Auditoría del alta (soporte) | No existe | `madre.audit` | `patients.created_by`, `created_at` | Crear |

No se adopta el esquema `madre` de la copia: su identidad duplica persona entre paciente y cliente, no admite CE y sus tablas posteriores dependen de `madre.patients`. Persona y paciente quedan separados para que INC-07 reutilice la identidad (DEC-06, `04` §2). Se usa el esquema `public`, como las migraciones actuales.

### DDL propuesto

Para `db/migrations/0007_persons_patients.sql`. Lo crea el developer en T1; esta spec no crea ni aplica el archivo.

```sql
create table persons (
  id uuid primary key default gen_random_uuid(),
  doc_type text not null constraint persons_doc_type_check check (doc_type in ('DNI', 'CE')),
  doc_number text not null,
  first_names text not null constraint persons_first_names_check check (
    char_length(first_names) between 1 and 100 and first_names = btrim(first_names)
    and first_names !~ '[[:cntrl:]]' and first_names !~ '\s\s'
  ),
  last_names text not null constraint persons_last_names_check check (
    char_length(last_names) between 1 and 100 and last_names = btrim(last_names)
    and last_names !~ '[[:cntrl:]]' and last_names !~ '\s\s'
  ),
  search_name text not null generated always as (
    translate(lower(first_names || ' ' || last_names),
      'áàäâãéèëêíìïîóòöôõúùüûñç', 'aaaaaeeeeiiiiooooouuuunc')
  ) stored,
  created_at timestamptz not null default now(),
  constraint persons_document_key unique (doc_type, doc_number),
  constraint persons_doc_number_check check (
    (doc_type = 'DNI' and doc_number ~ '^[0-9]{8}$')
    or (doc_type = 'CE' and doc_number ~ '^[A-Z0-9]{1,12}$')
  )
);

create table patients (
  person_id uuid primary key references persons (id),
  birth_date date not null constraint patients_birth_date_check check (birth_date >= date '1900-01-01'),
  created_by uuid references app_users (id) on delete set null,
  created_at timestamptz not null default now()
);
```

- El `check` de CE es más amplio que RN-04 para ajustar la regla en zod sin otra migración. «No futura» se valida en zod.
- `created_by` con `on delete set null` no impide la eliminación definitiva de usuarios.
- Sin índice de texto hasta que el volumen lo requiera.
- Alta: una sola sentencia (CTE) inserta `persons` con `on conflict do nothing` y, desde su resultado, `patients`. Si no devuelve fila, una **segunda** sentencia lee por documento (la primera no ve con seguridad la fila confirmada en paralelo).
- `birth_date` se lee como texto (`birth_date::text`) para evitar desfases de zona horaria.
- INC-07 deberá contemplar una persona sin fila de paciente (un Cliente/Tutor que luego sea paciente); en INC-02 no puede ocurrir.
- Reversión manual, solo en base local o desechable: eliminar `patients`, luego `persons` y su registro en `schema_migrations`.

**Colisión de numeración.** Hoy ninguna rama ni worktree tiene un `0007`, pero INC-03 e INC-04A pueden usar el mismo número en paralelo. `scripts/db-migrate.mjs` registra por nombre completo: dos `0007_*` se aplicarían ambas, en orden alfabético. Regla propuesta: la primera en integrarse conserva el número; las demás se renombran antes de integrar. Renombrar cambia `## Archivos sensibles` y obliga a volver a aprobar, y en una base desechable ya migrada hay que recrearla. Revisar las ramas otra vez antes de T1.

### Clerk y Neon (#19)

| Punto | Estado |
|---|---|
| Cuentas y base de **prueba** aisladas de producción y DEV Beta, Clerk en instancia Development, host de Neon distinto, datos inventados | Declarado por Oztacen el 29/12 (`docs/evidence/environment.md`) |
| `.env.local` apunta a Clerk y Neon **propios de MADRE** | Declarado por el responsable (`users-madre-roles.md`, D6); no verificado en los paneles |
| Qué migraciones tiene la base de prueba | `0001`–`0007`; `0007` la aplicó el usuario el 29/12 (`docs/evidence/environment.md`). La Fase 2 no añade migraciones |
| Cuentas y base de producción y de DEV Beta | Sin dato; fuera de esta spec |

No se abrió ni copió ningún `.env*`. Aplicar `0007` requiere una orden expresa del responsable, indicando la base. El driver de Neon no conecta a un PostgreSQL local sin proxy: la opción prevista es una rama desechable de Neon.

## No funcionales

- Privacidad: solo datos inventados en pruebas y UAT; nada de la matriz histórica ni de los cronogramas de ejemplo.
- Auditoría: `created_by` y `created_at` del alta.
- Rendimiento y límites: búsqueda por documento exacto y listado paginado en el servidor.
- Accesibilidad: etiquetas visibles, error junto a cada campo, resultado anunciado con `role="status"`, uso completo con teclado. Desktop First, sin desplazamiento horizontal a 390 px.
- Liberación: entregable de desarrollo. «Nueva atención» no se habilita a usuarios reales hasta completar UI-02 a UI-08 (`11` §2, «Gate de liberación a DEV Beta»).

## Fallos, seguridad y recuperación

| Fallo o amenaza | Detección | Respuesta | Recuperación |
|---|---|---|---|
| Ruta o acción sin permiso | `requirePermission` / `can` en servidor | Redirige o error genérico, sin consultar pacientes | No aplica |
| Dos altas simultáneas del mismo documento | Restricción única | Una crea; la otra recibe el existente | No aplica |
| Campos extra (`phone`, `email`, `createdBy`) | Schema estricto | Se rechaza sin escribir | No aplica |
| Error de base o migración sin aplicar | Excepción en el servicio | Mensaje genérico; se conserva el formulario | Reintentar o aplicar la migración autorizada |
| Comodines en la búsqueda por nombre | Parámetros y escape de `%`, `_`, `\` | Se tratan como texto | No aplica |
| Datos personales en URL o logs | Pruebas y revisión del diff | Bloquea la aceptación | Corregir antes de integrar |
| Next imprime en desarrollo los argumentos de las Server Actions | `next.config.test.ts` | `logging.serverFunctions: false` | Reiniciar `npm run dev` si estaba en marcha |
| Nombre con tildes descompuestas (NFD) | `patients.schema.test.ts` | Se normaliza a NFC antes de validar y guardar | No aplica |
| Término de búsqueda con tildes descompuestas (NFD) | `patients.schema.test.ts` | Se normaliza a NFC antes de interpretar y comparar | No aplica |
| Respuesta de una búsqueda anterior que llega tarde | `PatientsView.test.tsx` | Se descarta; se muestra la del último término | No aplica |
| Documento o nombre mal digitado | Recepción lo nota | Sin edición en este alcance (S6) | Spec posterior |
| Misma persona con DNI y con CE | No se detecta | Quedan dos fichas | Spec posterior de fusión |

## Criterios de aceptación

### Fase 1

- [x] AC-01 (RN-01, RN-09; CA-01) Dado un DNI o CE existente, cuando recepción lo busca, entonces ve el paciente, «Paciente ya registrado» y no hay formulario de alta.
- [x] AC-02 (RN-02; CA-01) Dado un documento sin ficha, cuando lo busca y completa nombres, apellidos y nacimiento, entonces se crea un único paciente y aparece «Paciente nuevo».
- [x] AC-03 (RN-03; DEC-07) Dado un número con espacios, minúsculas o ceros iniciales, entonces se busca y guarda normalizado sin perder ceros, y el mismo número con otro tipo es otra identidad.
- [x] AC-04 (RN-04, negativo; DEC-07) Dado un DNI que no tiene 8 dígitos, un CE fuera de 8–12 alfanuméricos u otro tipo de documento, entonces hay error de campo y no se busca ni escribe.
- [x] AC-05 (RN-05, negativo) Dado un campo vacío, más largo de 100 caracteres o una fecha futura, inexistente o anterior a 1900, entonces no se guarda y los datos válidos se conservan. Dados nombres o apellidos con tildes descompuestas, se normalizan a NFC antes de recortar y validar: se guardan compuestos, el máximo de 100 se cuenta después y `search_name` queda sin tildes.
- [x] AC-06 (RN-06; CA-02) Dada una persona que cumple 18 hoy, es «Adulto»; si los cumple mañana, «Niño o adolescente». La clasificación no se puede elegir.
- [x] AC-07 (RN-07; CA-01, CA-02; DEC-03, DEC-04) Dado un menor o un adulto, cuando se busca o registra, entonces no se pide ni muestra celular, correo ni ningún dato del Cliente/Tutor.
- [x] AC-08 (RN-07, negativo; DEC-02, DEC-03) Dada una entrada con `phone` o `email`, se rechaza sin escribir; y ni los contratos de paciente ni las tablas `persons` y `patients` tienen campos de contacto.
- [x] AC-09 (RN-08, negativo; CA-01) Dado un documento que ya existe al guardar, entonces no se crea otra persona ni cambian sus datos, y se muestra el existente.
- [x] AC-10 (RN-08, negativo, concurrencia) Dadas dos altas simultáneas del mismo tipo y número, entonces queda una sola persona y un solo paciente, una respuesta dice `existed: false` y la otra `existed: true`, sin error para el usuario.
- [x] AC-11 (RN-01; DEC-09, DEC-10) Dados dos miembros de una pareja o familia, cuando se registran, entonces cada uno tiene su propia ficha sin contacto.
- [x] AC-12 (RN-10, negativo) Dado un `psychologist` (con o sin marca), un `user`, una fila revocada o alguien sin sesión, cuando abre la ruta o llama directamente a una acción, entonces no obtiene datos ni escribe.
- [x] AC-13 (RN-10) Dados `reception`, `admin` o `superadmin`, ven «Nueva atención» en el menú; `psychologist` y `user`, no.
- [x] AC-14 (RN-11, negativo) Dado un error de base de datos, el usuario ve un mensaje genérico, el log no contiene nombres, documentos ni fechas y la URL no cambia al buscar o guardar. Además, `next.config.ts` fija `logging.serverFunctions` en `false`, de modo que el servidor de desarrollo no imprime los argumentos de las Server Actions.

### Fase 2

- [x] AC-15 (RN-12) Dado el listado, cuando se escribe parte del nombre sin tildes o el documento completo, entonces aparece el paciente.
- [x] AC-16 (RN-12) Dados más de 8 pacientes, se pagina; sin coincidencias aparece «Sin resultados»; `%` y `_` se buscan como texto.
- [x] AC-17 (RN-07; CA-02) Dada la ficha, muestra documento, nombres, apellidos, nacimiento, edad y clasificación, sin celular ni correo.
- [x] AC-18 (RN-10, negativo) Dado un actor sin `patients:manage`, cuando abre `/dashboard/patients` o llama a la acción de listado, no obtiene datos.
- [x] AC-19 (RN-10) Dados `reception`, `admin` o `superadmin`, «Pacientes» es un enlace del menú y ya no figura como «Pronto»; `psychologist` y `user` no ven el enlace.
- [x] AC-20 (RN-11, negativo) Dado un término de búsqueda o una ficha abierta, ni el término, ni el documento, ni el nombre aparecen en la URL.
- [x] AC-23 (RN-12) Dado un nombre guardado con tildes o «ñ», cuando se busca con el término en NFD (tildes descompuestas), entonces aparece igual que con el término en NFC.
- [x] AC-24 (RN-04, RN-12) Dado un CE formado solo por letras, cuando se escribe completo en el listado (también en minúsculas o con espacios), entonces aparece ese paciente; la búsqueda por nombre con términos sin dígitos sigue funcionando.

### Fase 3

- [x] AC-21 (RN-02) Dado un actor con `patients:manage` en `/dashboard`, no hay buscador de datos ficticios y hay enlaces a «Nueva atención» y «Pacientes»; «Por hacer» sigue igual, con «Datos de prueba» debajo de los enlaces, de modo que no los rotula.
- [x] AC-22 (RN-10, negativo) Dado un actor sin `patients:manage` en `/dashboard`, no ve esos enlaces.

## Trazabilidad

| RN | Contrato o tabla | AC | Prueba |
|---|---|---|---|
| RN-01 | `persons_document_key` | AC-01, AC-03, AC-11 | `patients.service.test.ts`, verificación M2 |
| RN-02 | `PatientIdentification` | AC-02, AC-21 | `PatientIdentification.test.tsx`, `app/dashboard/page.test.tsx` |
| RN-03, RN-04, RN-05 | schemas zod, `check` de la tabla | AC-03 a AC-05 | `patients.schema.test.ts`, verificación M3 y M4 |
| RN-06 | `patientRules` | AC-06 | `patientRules.test.ts` |
| RN-07 | schema estricto, DDL | AC-07, AC-08, AC-17 | `patients.schema.test.ts` (incluye lectura del SQL), componentes |
| RN-08 | alta atómica | AC-09, AC-10 | `patients.service.test.ts`, verificación M5 |
| RN-09 | `existed` | AC-01, AC-02 | `PatientIdentification.test.tsx` |
| RN-10 | acciones, páginas, `NAV_ITEMS`, `canManagePatients` | AC-12, AC-13, AC-18, AC-19, AC-22 | `patients.actions.test.ts`, tests de página, `lib/navigation.test.ts`, `ReceptionHome.test.tsx` |
| RN-11 | logs, Server Actions, `next.config.ts` (`logging.serverFunctions`) | AC-14, AC-20 | `patients.actions.test.ts`, `next.config.test.ts`, `PatientsView.test.tsx` |
| RN-12 | `listPatientsSchema`, `listPatients`, `listPatientsAction` | AC-15, AC-16, AC-23, AC-24 | `patients.schema.test.ts`, `patients.service.test.ts`, `patients.actions.test.ts`, `PatientsView.test.tsx` |

## Matriz de pruebas

| Cambio | Unit | Integración | E2E / manual | Seguridad | Migración / rollback |
|---|---|---|---|---|---|
| Tablas | Lectura estática del SQL | Restricciones y concurrencia (M1–M7) | No | No | Aplicar, revertir y reaplicar solo en base desechable |
| Búsqueda y alta | Sí | Acciones con servicio y base mockeados | Feliz y negativo | Rol, sin sesión, campos extra | No |
| Listado y ficha | Sí | Acciones | Escritorio y 390 px | Rol, datos fuera de URL | No |
| Inicio (Fase 3) | Página y `ReceptionHome` | No | UAT-09 y UAT-11, escritorio y 390 px | Rol sin permiso; `.next/static` sin datos de prueba | No |

## Tests

Unit tests (base y Clerk mockeados; ninguno se conecta a una base):

- `patients.schema`: DNI y CE válidos e inválidos (7, 8 y 9 dígitos; CE de 7, 8, 12 y 13), espacios, minúsculas, ceros, tipo desconocido, campos vacíos y largos, caracteres de control, fecha futura, hoy, inexistente y anterior a 1900, campos extra (`phone`, `email`), nombres y apellidos en NFD que salen en NFC (incluido uno de 100 caracteres tras normalizar, que se acepta). Lee `0007_persons_patients.sql` y comprueba que no declara columnas de celular, teléfono ni correo.
- `patientRules`: 18 años hoy y mañana, 29 de febrero, fecha de Lima cerca de la medianoche UTC.
- `patients.service`: encontrado y no encontrado, alta, conflicto que relee sin escribir, `created_by`. Fase 2 (`listPatients`): término con dígitos solo por documento (con espacios y minúsculas); sin dígitos, nombre `or` documento (CE `ABCDEFGH`); varias palabras; término vacío lista todos; escape de `%`, `_` y `\`; mismos caracteres de `translate` que `0007`; orden, total, 8 por página, página fuera de rango y resultado vacío.
- `patients.schema`, Fase 2 (`listPatientsSchema`): término en NFD que sale en NFC (con tilde y con «ñ»), incluido uno de 100 caracteres tras normalizar; espacios sobrantes; vacío; 101 caracteres; `page` 0, negativa o decimal; campo extra.
- `patients.actions`: cada rol (incluida la marca), sin sesión, fila revocada, entrada inválida sin llamar al servicio, mensaje genérico y log sin datos personales; Fase 2: lo mismo para `listPatientsAction`, sin el término en el log.
- `PatientIdentification`, `PatientsView`: flujos de los AC con las acciones mockeadas. `PatientsView`: primera página, búsqueda con espera (como `UsersView`), vuelta a la página 1 al cambiar el término, respuesta atrasada descartada, paginación, «Sin resultados», error genérico, ficha sin contacto con foco devuelto al cerrar y URL sin cambios.
- Páginas `attention/new`, `patients` y `dashboard`: permiso exigido y nada renderizado si redirige.
- `lib/navigation.test.ts`: orden, filtrado por rol y `UPCOMING_MODULES`.
- Fase 3, `app/dashboard/page.test.tsx`: `reception`, `admin` y `superadmin` ven, en este orden, «Inicio», el enlace «Nueva atención», el enlace «Pacientes» (con sus `href`), «Datos de prueba» y «Por hacer», sin `searchbox`; `user` y `psychologist` ven solo «Inicio» y el mensaje sin acceso, sin ningún enlace. Se conservan los casos de redirección y de datos de prueba ausentes.
- Fase 3, `modules/reception/components/ReceptionHome.test.tsx` (con `vi.mock("server-only", () => ({}))`): `canManagePatients={true}` muestra los dos enlaces; `false` no muestra ninguno y conserva «Datos de prueba» y «Por hacer». Junto con la página cubre AC-22, porque ningún rol actual tiene `agenda:read-all` sin `patients:manage`.
- Fase 3, regresión: `TodoList.test.tsx`, `AgendaView.test.tsx` y `findPeople.test.ts` pasan sin cambios.
- `next.config.test.ts` (existente, en la raíz): añade que `logging.serverFunctions` es `false`; los casos de cabeceras no cambian.

`PatientSummary` y `PatientDetailSheet` son presentacionales; se cubren desde las pruebas anteriores.

Verificación de la migración, solo en base desechable y **con orden expresa** del responsable (si no se autoriza, figura NO EJECUTADO y bloquea la UAT):

- M1: `0001`–`0007` se aplican desde cero; repetir muestra `SKIP`.
- M2: documento duplicado rechazado; mismo número con otro tipo aceptado.
- M3: DNI de 7 o 9 dígitos, CE con minúsculas o espacios y tipo desconocido rechazados.
- M4: nombres vacíos, con espacios sobrantes o de más de 100 caracteres rechazados; `search_name` sin tildes.
- M5: dos altas simultáneas dejan una persona y un paciente.
- M6: `persons` y `patients` no tienen columnas de contacto.
- M7: borrar el usuario creador deja `created_by` nulo; la reversión manual y la reaplicación funcionan.

## Casos UAT

Se rigen por «UAT y cambios solicitados» (`docs/SETUP.md`) y `docs/forms/uat.md`. El «Gate de inicio de pruebas» exige, antes de la ronda: PR con commit exacto, APROBADO del reviewer, copia local de ese commit con `0007` aplicada en la base de prueba (orden expresa), anotación de entorno vigente con aislamiento declarado, casos entregados e instrucciones sencillas. Si cambia la conexión o la rama de base de datos, se revalida el entorno antes.

Datos inventados: DNI `00000001` (menor, «Prueba Uno Ejemplo»), DNI `00000002` (adulto, «Prueba Dos Ejemplo»), CE `000000003` («Prueba Tres Ejemplo»). Usuarios de prueba: recepción, admin y psicólogo.

| Caso | Fase | Pasos resumidos | Esperado |
|---|---|---|---|
| UAT-01 | 1 | Recepción busca `00000001` y lo registra con fecha de menor | «Paciente nuevo», «Niño o adolescente», sin campos de contacto |
| UAT-02 | 1 | Vuelve a buscar `00000001` | «Paciente ya registrado», sin formulario |
| UAT-03 | 1 | Registra `00000002` (adulto) y CE `000000003` | «Adulto»; ceros conservados |
| UAT-04 | 1 | DNI de 7 dígitos, campos vacíos y fecha futura | Errores junto al campo, nada guardado |
| UAT-05 | 1 | Dos sesiones registran a la vez el DNI `00000004` | Un solo paciente; la segunda lo ve como existente |
| UAT-06 | 1 | Psicólogo mira el menú y escribe `/dashboard/attention/new` | Sin entrada; no accede |
| UAT-07 | 2 | Admin busca «prueba dos», «PRUEBA Dós» y `00000001`; abre la ficha | Encuentra en los tres; ficha sin contacto; URL sin datos |
| UAT-08 | 2 | Psicólogo escribe `/dashboard/patients` | No accede |
| UAT-10 | 2 | Recepción registra el CE inventado `ABCDEFGH` («Prueba Cuatro Ejemplo») y en «Pacientes» escribe `abcdefgh` | Aparece ese paciente |
| UAT-09 | 3 | Recepción abre Inicio en escritorio y a 390 px, usa los dos enlaces y abre «Ver N más» en «Por hacer» | Sin buscador ficticio; los enlaces funcionan; «Datos de prueba» aparece debajo de ellos, sobre «Por hacer», que sigue igual; sin desplazamiento horizontal |
| UAT-11 | 3 | Psicólogo abre Inicio | Solo «Inicio» y el mensaje sin acceso: sin enlaces, buscador, «Datos de prueba» ni «Por hacer» |

Los pacientes de prueba quedan en la base desechable: no hay borrado en este alcance.

## Archivos sensibles

Ninguno en la Fase 3: no toca migraciones, `lib/db.ts`, `lib/roles.ts`, `lib/auth.ts` ni otra ruta sensible.

## Cambios de gobierno

Ninguno.

## Plan de tareas

### Fase 1

Identificación del paciente (UI-02). 5 tareas, 20 archivos (8 son pruebas; supera la guía de ~15 sin partir la entrega de UI-02). Todas en secuencia: cada una usa el contrato de la anterior.

Estado al 29/12/2026: integrada en `main` (PR #14; verificación de la migración registrada con el PR #15). Fuentes: `docs/evidence/patients-identification.md` y `docs/evidence/patients-identification-uat.md` (posterior).

- Migración: M2 a M6 en PASS (M5 ejecutó las dos sentencias SQL del servicio, no `registerPatient` ni el driver HTTP). M1 y la reversión y reaplicación de M7, que la primera evidencia daba por NO EJECUTADO, figuran en PASS en el registro UAT (base desechable `madre_m1`, commit `9f2f5f7`); `created_by` nulo, PASS previo.
- UAT de la Fase 1: aceptada por Producto en el commit `9f2f5f7` (UAT-01 a UAT-06 en PASS; UAT-05 no prueba concurrencia estricta; el caso adicional con admin, NO EJECUTADO). El PR #14 se integró antes de la UAT, anotado como desviación.

- [x] T1 — Migración, schemas y reglas · archivos: `db/migrations/0007_persons_patients.sql`, `modules/patients/schemas/patients.schema.ts`, `modules/patients/schemas/patients.schema.test.ts`, `modules/patients/types/patients.types.ts`, `modules/patients/utils/patientRules.ts`, `modules/patients/utils/patientRules.test.ts` · depende de: — · secuencial (base)
- [x] T2 — Buscar y registrar · archivos: `modules/patients/services/patients.service.ts`, `modules/patients/services/patients.service.test.ts` · depende de: T1 · secuencial
- [x] T3 — Acciones con permiso · archivos: `modules/patients/actions/patients.actions.ts`, `modules/patients/actions/patients.actions.test.ts` · depende de: T2 · secuencial
- [x] T4 — Vista de identificación · archivos: `modules/patients/components/PatientIdentification.tsx`, `modules/patients/components/PatientIdentification.test.tsx`, `modules/patients/components/PatientSummary.tsx` · depende de: T3 · secuencial
- [x] T5 — API pública, ruta y menú · archivos: `modules/patients/index.ts`, `app/dashboard/attention/new/page.tsx`, `app/dashboard/attention/new/page.test.tsx`, `lib/navigation.ts`, `lib/navigation.test.ts`, `next.config.ts`, `next.config.test.ts` · depende de: T4 · secuencial (archivos compartidos)

### Fase 2

Listado y ficha (UI-09, UI-10). 5 tareas, 16 archivos (6 son pruebas). Requiere aprobar de nuevo la spec. No instala paquetes ni componentes.

Estado al 29/12/2026: integrada en `main` (PR #16). Aceptada por Producto en el commit `d599700` (UAT-07 y UAT-08 en PASS; UAT-10 en PASS CON OBSERVACIÓN, INC-02-ADJ-02, pospuesta al backlog). Fuente: `docs/evidence/patients-identification-uat.md`.

- [x] T6 — Listado en el servidor · archivos: `modules/patients/schemas/patients.schema.ts`, `modules/patients/schemas/patients.schema.test.ts`, `modules/patients/types/patients.types.ts`, `modules/patients/services/patients.service.ts`, `modules/patients/services/patients.service.test.ts` · depende de: T5 · secuencial (base)
- [x] T7 — Acción de listado · archivos: `modules/patients/actions/patients.actions.ts`, `modules/patients/actions/patients.actions.test.ts` · depende de: T6 · paralelo con T8
- [x] T8 — Ficha en panel lateral · archivos: `modules/patients/components/PatientDetailSheet.tsx` · depende de: T5 · paralelo con T6 y T7
- [x] T9 — Vista de listado · archivos: `modules/patients/components/PatientsView.tsx`, `modules/patients/components/PatientsView.test.tsx` · depende de: T7, T8 · secuencial
- [x] T10 — Ruta, API pública y menú · archivos: `modules/patients/index.ts`, `modules/patients/server.ts`, `app/dashboard/patients/page.tsx`, `app/dashboard/patients/page.test.tsx`, `lib/navigation.ts`, `lib/navigation.test.ts` · depende de: T9 · secuencial (archivos compartidos)

En T10, `lib/navigation.test.ts` actualiza el orden de `NAV_ITEMS`, las listas por rol (`reception`: Inicio, Nueva atención, Pacientes, Agenda; `admin` y `superadmin`: Inicio, Nueva atención, Pacientes, Usuarios, Agenda) y `UPCOMING_MODULES` sin «Pacientes». `AppSidebar.tsx` no cambia.

### Fase 3

Inicio sin búsqueda ficticia. 1 tarea, 8 archivos (2 son pruebas que se crean o cambian y 2 que se eliminan). Requiere aprobar de nuevo la spec. No instala paquetes ni componentes.

- [x] T11 — Sustituir el buscador del Inicio · archivos: `modules/reception/components/ReceptionHome.tsx`, `modules/reception/components/ReceptionHome.test.tsx` (nuevo), `modules/reception/components/PatientSearch.tsx` (eliminar), `modules/reception/components/PatientSearch.test.tsx` (eliminar), `modules/reception/utils/searchPatients.ts` (eliminar), `modules/reception/utils/searchPatients.test.ts` (eliminar), `app/dashboard/page.tsx`, `app/dashboard/page.test.tsx` · depende de: T10 · secuencial

`ReceptionHome` recibe `canManagePatients` desde la página; orden y enlaces, en «Diseño y dependencias».

## Preguntas abiertas

Aprobar la spec acepta la propuesta de cada una. Para cambiar alguna, se edita antes de aprobar.

1. **Formato de documento (S1, S2).** El handoff solo dice «DNI o CE». Propuesta: DNI de 8 dígitos (coincide con la copia sin commit) y CE de 8 a 12 letras o números (sin fuente; confirmar con la norma vigente o un carné).
2. **Sin DNI ni CE no hay registro (S5),** por ejemplo un extranjero con pasaporte o un menor sin documento a mano. Propuesta: aplicar DEC-07 tal cual.
3. **Sin edición de fichas (S6).** Un error de digitación no se puede corregir desde la app. Propuesta: aceptarlo en este entregable de desarrollo y resolverlo con spec propia antes de usar datos reales.
4. **Esquema (#18).** Propuesta: tablas `persons` y `patients` en `public` según la matriz y el DDL, sin adoptar el esquema `madre`.
5. **Entorno (#19).** ¿Confirmas que las cuentas de Clerk y la base de Neon de prueba son propias de MADRE? Cuál base desechable se usa y la orden para migrarla se piden aparte.
6. **Inicio (Fase 3).** Propuesta: retirar el buscador ficticio. Alternativa: conservarlo y omitir la Fase 3, con dos búsquedas que dan resultados distintos.

7. **CE solo con letras (RN-12).** Propuesta: un término sin dígitos busca por nombre o por documento exacto. Alternativa: exigir al menos un dígito en el CE (cambia RN-04 y la validación del alta).

## Definition of Done

AC de la fase con evidencia en el veredicto del reviewer; lo no ejecutado de la matriz (incluidas M1–M7) figura como NO EJECUTADO con su motivo.
