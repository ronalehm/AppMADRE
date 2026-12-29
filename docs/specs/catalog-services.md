# INC-03: Catálogo y ofertas de MADRE (pantalla «Servicios»)

- Módulo: catalog
- Estado: aprobado
- ID: SPEC-catalog-services
- Riesgo: medio (esquema de base de datos y migración; precios que recepción y la contratación usarán después; sin datos personales)
- Ruta: SDD-ADVANCED (disparadores: esquema de base de datos y migración, autorización)
- Fase actual: Fase 1
- Depende de: INC-01 (`docs/specs/users-madre-roles.md`; `lib/roles.ts` ya tiene `catalog:manage`)

## Objetivo

Que Administración y Recepción consulten en la aplicación las 32 opciones del catálogo con sus precios, guardadas en la base de datos y sin listas fijas en el código. Es la base para editar tarifas (Fase 2), configurar ofertas (Fase 3) y para que la admisión (INC-05) y la contratación (INC-06) elijan servicios.

Fuentes: `docs/handoff/11_Roadmap_incrementos.md` (INC-03); `05` UI-18; `04` D04 y D05; `10` DEC-11, 18, 19, 20, 24, 25, 36 y 38 a 44; `docs/handoff/APP_MADRE_Handoff_Precios_v0.3/09_Tarifario_y_condiciones_comerciales_APP_MADRE_v0.3.md` (en adelante `09`) §2, §3, §5 y §8.

La columna «Estado» del roadmap está desactualizada: INC-01 ya está implementado.

## Decisiones registradas y propuestas

Ya decidido (no se vuelve a discutir):

| Tema | Decisión | Fuente |
|---|---|---|
| Catálogo | 32 códigos, 8 categorías: 26 opciones por sesión y 6 integrales, con precios cerrados | DEC-36, RN-COM-01 y 02 |
| Paquete regular | 4 = 5 %, 8 = 10 %, 12 = 15 %, 24 = 18 %; los integrales no llevan descuento | RN-COM-03 y 05 |
| Ofertas | Servicios configurados por el administrador, combinación (por defecto no), vigencia y estado; sin acumular descuentos | DEC-19, 20, 24, 25 |
| Cambios de precio | No alteran lo ya contratado | RN-COM-11 |
| Permiso de administrar | `catalog:manage`: `admin` y `superadmin` | `lib/roles.ts` (INC-01) |
| Nombres en cronogramas (#13) | «Habilidades cognitivas» = `estimulacioncognitiva`; «Habilidades motrices» = `estimulacionmotriz` (S/ 40), no `psicomotriz` (S/ 50) | Responsable, 2026-12-29 |
| Paquetes en `grupal` y `taller` | Se muestran como en los demás servicios por sesión; cobrar por persona o por sesión (#6) se define en INC-06 | Responsable, 2026-12-29 |
| Altas y cambios (Fase 2) | Administración puede crear servicios y categorías, y actualizar los existentes. Las 32 opciones son la carga inicial, no un tope (amplía DEC-36) | Responsable, 2026-12-29 |
| Carga de ofertas (Fase 3) | OF-01 a OF-04 las registra Administración en la pantalla; no van en una migración | Responsable, 2026-12-29 |
| Precio | Es el que paga el paciente e incluye IGV; no se le suma nada | Responsable, 2026-12-29 |
| Permiso de consulta | Recepción ve el catálogo, solo lectura, desde la Fase 1 | Responsable, 2026-12-29 |

Propuesto por esta spec (se aprueba con ella):

- P-05: permiso nuevo `catalog:read` para `reception`, `admin` y `superadmin`; `catalog:manage` no cambia y queda para editar.
- P-01: ruta `/dashboard/services` y entrada de menú «Servicios», al final del menú.
- P-02: dos tablas, `catalog_categories` y `catalog_services`; cada servicio apunta a su categoría, porque en la Fase 2 se crearán y actualizarán categorías.
- P-03: la carga de las 32 opciones va dentro de la migración.
- P-04: la Fase 1 es de solo consulta y muestra también el total de los paquetes regulares (4, 8, 12 y 24), calculado, no guardado.

## Alcance y reglas

- Incluye (Fase 1):
  - Tablas de categorías (8) y de servicios (32), cargadas.
  - Pantalla «Servicios» de solo consulta: agrupada por categoría, con buscador, precio por sesión o precio total y precios de paquete regular.
  - Entrada «Servicios» en el menú (sale de «Próximamente»).
  - Permiso `catalog:read` en `lib/roles.ts`.
- No incluye (Fase 1):
  - Crear, editar, desactivar o borrar servicios (Fase 2).
  - Ofertas y promociones (Fase 3).
  - Planes de cuotas (INC-06, según el roadmap), incluido el 50 % / 50 % de los integrales.
  - Calculadora de paquetes mixtos, selección de servicio en la atención (INC-05 e INC-06) y reglas de admisión, edad o modalidad por servicio.
  - Duraciones por servicio y profesionales habilitados (INC-04A, pendiente #7).
  - Orientación vocacional (sin código ni precio en `09`) y nombres alternativos de terapias (#13, ya decidido; se usa en INC-06).
  - Cambios en `lib/auth.ts`, Inicio o Agenda, ni en `lib/roles.ts` fuera de `catalog:read`.

Reglas:

- RN-01: la carga inicial tiene exactamente las 32 opciones de `09` §2 y §5, con sus códigos, categorías, nombres y precios. El código es único y el nombre de categoría no se repite, sin distinguir mayúsculas.
- RN-02: cada servicio se cobra `per_session` (26) o `fixed_total` (6). El precio es mayor que cero, en soles.
- RN-03: el total de un paquete regular es precio por sesión × cantidad menos el descuento de la escala. Solo existe para 4, 8, 12 y 24 y solo para `per_session`.
- RN-04: los importes se muestran como `S/ 1,180.80`: dos decimales y separador de miles.
- RN-05: ver la pantalla y leer el catálogo exige `catalog:read`, verificado en el servidor en cada solicitud.
- RN-06: el buscador filtra por nombre, categoría o código, sin distinguir mayúsculas ni tildes.
- RN-07: la lista de servicios sale de la base de datos; el código de la aplicación no contiene listas de servicios ni precios.
- RN-08: textos visibles en español y sin tecnicismos; identificadores en inglés; colores solo por tokens.
- RN-09: los precios cargados incluyen IGV; los totales de paquete se calculan sobre ellos y no se suma impuesto.

## Actores y matriz de acceso

| Actor o rol | Recurso o acción | Permitido | Condición |
|---|---|---|---|
| `reception`, `admin`, `superadmin` | Ver «Servicios» | Sí | `catalog:read` y acceso activo |
| `psychologist`, `user` | Ver «Servicios» | No | Sin entrada en el menú; la ruta redirige a `/` |
| Sin sesión | Ver «Servicios» | No | Redirige a `/sign-in` |

El catálogo no contiene datos de personas ni de citas, así que no cambia la restricción `agenda:read-all` de `docs/specs/reception-data-access.md`. Si en el futuro se muestra algo del catálogo en Inicio o Agenda, se respeta esa restricción.

## Diseño y dependencias

Sin paquetes ni componentes shadcn nuevos. No se usa TanStack Query ni TanStack Table: son 32 filas leídas en el servidor y filtradas en el cliente.

shadcn (instalados): `Card` (una por categoría), `Table`, `Input`, `Label`.

| Archivo | Origen |
|---|---|
| `db/migrations/0008_catalog_services.sql` | nuevo |
| `modules/catalog/schemas/catalog.schema.ts` | nuevo: valida las filas leídas de la base |
| `modules/catalog/types/catalog.types.ts` | nuevo: tipos derivados del schema |
| `modules/catalog/utils/catalogRules.ts` | nuevo: escala, total de paquete, formato en soles y filtro de búsqueda |
| `modules/catalog/services/catalog.service.ts` | nuevo: `listCatalogServices()`, con `getDb()` de `lib/db.ts` |
| `modules/catalog/server.ts` | nuevo: entrada solo de servidor, como `modules/users/server.ts` |
| `modules/catalog/components/CatalogView.tsx` | nuevo (no hay módulo de catálogo); componente cliente por el buscador |
| `modules/catalog/index.ts` | nuevo: solo lo seguro para cliente |
| `app/dashboard/services/page.tsx` | nuevo: `requirePermission("catalog:read")`, lectura y `<CatalogView />`, como `app/dashboard/agenda/page.tsx` |
| `lib/navigation.ts` | existente, se modifica |
| `lib/roles.ts` | existente, se modifica: agrega `catalog:read` a `Permission` y `PERMISSIONS` |

El filtro sin tildes es una línea igual a la de `modules/reception/utils/searchPatients.ts`, que es interna de otro módulo. Se repite en `catalogRules.ts` para no tocar archivos que otra sesión está cambiando; moverla a `lib/` queda para después.

Pantalla (pensada para personas sin experiencia técnica):

- Título «Servicios» y una frase: «Precios del centro. Solo consulta.».
- Un buscador grande con etiqueta «Buscar servicio».
- Una tarjeta por categoría, en el orden de `09`. Columnas: «Servicio», «1 sesión», «4 sesiones», «8 sesiones», «12 sesiones», «24 sesiones».
- Una categoría de precio total (`fixed_total`), hoy «Servicios integrales», usa las columnas «Servicio», «Precio total» e «Incluye». Se decide por el tipo de cobro, no por el nombre.
- El código se muestra pequeño bajo el nombre.
- Nota: «Precios de paquete regular. Incluyen IGV. Las ofertas no están incluidas.».
- Sin resultados: «No hay servicios con ese nombre.».
- En pantallas angostas la tabla se desplaza en horizontal.

Menú: `NAV_ITEMS` gana `{ title: "Servicios", href: "/dashboard/services", icon: Briefcase, permission: "catalog:read" }` al final y «Servicios» sale de `UPCOMING_MODULES`. Esto sustituye lo que las specs anteriores fijaban sobre el orden del menú y «Próximamente»; no se editan.

**Coordinación (archivo compartido).** La sesión de pacientes (`docs/specs/patients-identification.md`, rama `feat/madre-pacientes`) también modifica `lib/navigation.ts` y `lib/navigation.test.ts`: agrega «Nueva atención» y «Pacientes». Habrá conflicto de fusión. Quien se integre segundo conserva las dos entradas y actualiza las listas esperadas del test; el orden resultante es Inicio, Nueva atención, Pacientes, Usuarios, Agenda, Servicios.

## Contratos y datos

```ts
type CatalogService = {
  code: string;
  category: string;                // nombre, leído de catalog_categories
  name: string;
  billing: "per_session" | "fixed_total";
  priceCents: number;              // la base guarda numeric(10,2); se convierte al leer
  includedSessions: number | null; // 6, 5 y 3 en las evaluaciones integrales
  scope: string | null;            // texto visible de «Incluye»
};

listCatalogServices(): Promise<CatalogService[]>; // ordenado por el orden de categoría y luego por sort_order
packageTotalCents(priceCents: number, sessions: 4 | 8 | 12 | 24): number;
```

No hay Server Actions ni API en la Fase 1.

Tabla `catalog_categories` (8 filas, en el orden de `09`):

| Columna | Tipo | Restricción |
|---|---|---|
| `id` | `integer` autogenerado | clave primaria |
| `name` | `text` | obligatorio, no vacío, único sin distinguir mayúsculas (índice sobre `lower(name)`) |
| `sort_order` | `integer` | obligatorio y único |

Tabla `catalog_services`:

| Columna | Tipo | Restricción |
|---|---|---|
| `code` | `text` | clave primaria, solo letras minúsculas |
| `category_id` | `integer` | obligatorio, referencia a `catalog_categories` |
| `name` | `text` | obligatorio, no vacío |
| `billing` | `text` | `per_session` o `fixed_total` |
| `price` | `numeric(10,2)` | mayor que 0 |
| `included_sessions` | `integer` | opcional, mayor que 0, solo en `fixed_total` |
| `scope` | `text` | opcional |
| `sort_order` | `integer` | obligatorio y único; número 1 a 32 de `09` |

Valores de `scope` (de `09` §5): `integralmenor` «6 sesiones», `integraladulto` «5 sesiones», `integralarea` «3 sesiones», `informeevolutivo` «Entrega en 3 días hábiles después del pago», `constancia` «Entrega al siguiente día útil», `visitacolegio` «Una visita de 60 minutos».

**Numeración de la migración.** `0007` está tomado por pacientes (`0007_persons_patients.sql`, en otra rama). Esta usa `0008`.

**`0008` se puede aplicar sin `0007`:** no referencia ninguna tabla de `0007` (tampoco `app_users`), y `scripts/db-migrate.mjs` aplica los archivos pendientes y los registra por nombre, sin exigir números consecutivos. Si `0007` llega después, se aplicará entonces. INC-04A podría elegir también `0008`: revisar las ramas antes de T1; renombrar cambia `## Archivos sensibles` y obliga a aprobar de nuevo.

Rollback manual (solo base local o desechable): `drop table catalog_services, catalog_categories;` y borrar la fila `0008_catalog_services.sql` de `schema_migrations`. Se anota como comentario en la migración.

Aplicar `0008` a cualquier base requiere una orden expresa del responsable, indicando la base. Esta spec no la autoriza.

## Fallos, seguridad y recuperación

| Fallo o amenaza | Detección | Respuesta | Recuperación |
|---|---|---|---|
| Acceso a la ruta sin permiso | `requirePermission` | Redirección; no se lee la base | — |
| Migración no aplicada o base caída | Error de la consulta | Pantalla de error existente (`app/error.tsx`) | Aplicar `0008` con orden expresa y reintentar |
| Catálogo vacío | Lista sin filas | «Todavía no hay servicios cargados.» | Revisar la migración |
| Fila inválida en la base | Schema zod | Error, no se muestran precios a medias | Corregir el dato |
| Error al transcribir un precio | Test que lee la migración | El test falla | Corregir antes de aplicar |

El repositorio es público: la migración, los tests y la UAT usan solo datos del tarifario, sin datos personales.

## Criterios de aceptación

Fase 1:

- [ ] AC-01 (RN-01, 02) Dada la migración `0008`, cuando se revisa su carga, entonces hay 8 categorías y 32 códigos únicos, 26 `per_session` y 6 `fixed_total`, con los precios de `09` §2 y §5 (CA-COM-01).
- [ ] AC-02 (RN-01) Dado un `admin`, cuando abre «Servicios», entonces ve las 8 categorías en orden y `consultamenor` S/ 50.00, `consultaadulto` S/ 60.00, `consultapareja` S/ 70.00, `psicofamilia` S/ 80.00, `psicomotriz` S/ 50.00 y `estimulacionmotriz` S/ 40.00 (CA-COM-02 a 06).
- [ ] AC-03 (RN-03, 04) Dado un servicio por sesión, cuando se muestra, entonces sus paquetes coinciden con `09` §3.2: 4 de tarifa 40 = S/ 152.00; 8 y 12 de tarifa 50 = S/ 360.00 y S/ 510.00; 24 de tarifa 60 = S/ 1,180.80 y de tarifa 80 = S/ 1,574.40 (CA-COM-07 a 11).
- [ ] AC-04 (RN-03, negativo) Dado un servicio integral, cuando se muestra, entonces solo tiene precio total e «Incluye», sin precios de paquete (CA-COM-20 a 23 y 30).
- [ ] AC-05 (RN-06) Dado el buscador, cuando se escribe «atencion», entonces aparecen «Atención y concentración» y los servicios de «Atención online»; al borrarlo vuelven los 32; si nada coincide, se muestra «No hay servicios con ese nombre.».
- [ ] AC-06 (RN-05, negativo) Dado un usuario `psychologist` o `user`, cuando abre `/dashboard/services`, entonces es redirigido a `/` sin leer el catálogo, y no ve «Servicios» como enlace del menú.
- [ ] AC-07 (RN-05) Dado un `reception`, `admin` o `superadmin`, cuando ve el menú, entonces «Servicios» es un enlace al final y ya no aparece en «Próximamente».
- [ ] AC-08 (RN-07) Dado el código de `modules/catalog` y `app/dashboard/services`, cuando se revisa, entonces no contiene listas de servicios ni precios fuera de los tests.
- [ ] AC-09 (RN-05) Dado `lib/roles.ts`, cuando se consulta `catalog:read`, entonces lo tienen `reception`, `admin` y `superadmin`, y `catalog:manage` sigue siendo solo de `admin` y `superadmin`.

Los criterios de las Fases 2 y 3 se escriben antes de aprobarlas.

## Trazabilidad

| RN | Contrato o tabla | AC | Prueba |
|---|---|---|---|
| RN-01, RN-02 | `catalog_services` | AC-01, AC-02 | `catalog.service.test.ts` |
| RN-03, RN-04 | `packageTotalCents` | AC-03, AC-04 | `catalogRules.test.ts`, `CatalogView.test.tsx` |
| RN-05 | `PERMISSIONS`, página, `NAV_ITEMS` | AC-06, AC-07, AC-09 | `lib/roles.test.ts`, `page.test.tsx`, `lib/navigation.test.ts` |
| RN-06 | filtro | AC-05 | `catalogRules.test.ts`, `CatalogView.test.tsx` |
| RN-07 | `listCatalogServices` | AC-08 | Revisión del reviewer |
| RN-09 | `packageTotalCents`, `CatalogView` | AC-03 | `catalogRules.test.ts`, `CatalogView.test.tsx` |
| RN-08 | `CatalogView` | AC-02, AC-05 | `CatalogView.test.tsx`, revisión |

## Tests

- `catalog.service.test.ts` (base simulada): convierte `price` a céntimos, respeta el orden, rechaza una fila inválida. Además lee `0008_catalog_services.sql` y comprueba conteos, unicidad de códigos y precios de AC-01.
- `catalogRules.test.ts`: los importes de AC-03, formato con miles y filtro con y sin tildes.
- `CatalogView.test.tsx`: agrupación, integrales sin paquetes, búsqueda, sin resultados y catálogo vacío.
- `app/dashboard/services/page.test.tsx`: exige `catalog:read`; sin permiso no llama a la lectura.
- `lib/roles.test.ts`: `catalog:read` en la matriz y en la lista de permisos.
- `lib/navigation.test.ts`: orden, filtrado por rol y `UPCOMING_MODULES`.

## Matriz de pruebas

| Cambio | Unit | Integración | E2E / manual | Seguridad | Migración / rollback |
|---|---|---|---|---|---|
| Catálogo y consulta | Reglas, servicio, vista, menú | Lectura real en base desechable | Smoke como `admin` y `reception`; intento como `psychologist` | Acceso por rol | `0001`–`0006` + `0008` desde cero; repetir muestra `SKIP`; rollback, solo en base desechable y con orden expresa |

La UAT sigue «UAT y cambios solicitados» de `docs/SETUP.md` y `docs/forms/uat.md`.

## Fases siguientes (no autorizadas todavía)

- **Fase 2, administrar el catálogo:** crear servicios y categorías, actualizar los existentes (incluida la tarifa) y activar o desactivar un servicio, con confirmación que muestre precio anterior y nuevo; solo `catalog:manage`. Necesita una migración nueva.
- **Fase 3, ofertas y promociones (D05):** nombre, tipo de precio (descuento o total fijo), cantidad de sesiones, servicios aplicables, «permite combinar servicios», vigencia y estado. Sin servicios asignados no está disponible (CA-COM-31 a 35 y 39 en lo que toque a configuración). Los planes de cuotas quedan en INC-06.

## Archivos sensibles

- `db/migrations/0008_catalog_services.sql`
- `lib/roles.ts`
- `lib/roles.test.ts`

## Plan de tareas
### Fase 1

4 tareas, 17 archivos (algo por encima de la guía de ~15). Todas secuenciales: cada una usa la anterior.

- [ ] T1 — Migración, schema, tipos, reglas y permiso · archivos: `db/migrations/0008_catalog_services.sql`, `modules/catalog/schemas/catalog.schema.ts`, `modules/catalog/types/catalog.types.ts`, `modules/catalog/utils/catalogRules.ts`, `modules/catalog/utils/catalogRules.test.ts`, `lib/roles.ts`, `lib/roles.test.ts` · depende de: — · secuencial (base)
- [ ] T2 — Lectura del catálogo · archivos: `modules/catalog/services/catalog.service.ts`, `modules/catalog/services/catalog.service.test.ts`, `modules/catalog/server.ts` · depende de: T1 · secuencial
- [ ] T3 — Vista y API pública · archivos: `modules/catalog/components/CatalogView.tsx`, `modules/catalog/components/CatalogView.test.tsx`, `modules/catalog/index.ts` · depende de: T1 · paralelo con T2
- [ ] T4 — Ruta y menú · archivos: `app/dashboard/services/page.tsx`, `app/dashboard/services/page.test.tsx`, `lib/navigation.ts`, `lib/navigation.test.ts` · depende de: T2, T3 · secuencial (archivo compartido)

## Preguntas abiertas

Ninguna.
