# INC-03: Administración del catálogo (Fase 2)

- Módulo: catalog
- Estado: aprobado
- ID: SPEC-catalog-services-admin
- Riesgo: medio-alto (cambia precios que se cobran; escritura en base y migración; autorización)
- Ruta: SDD-ADVANCED (disparadores: esquema de base de datos y migración, autorización)
- Fase actual: Fase 3
- Fase 1: implementada (2026-12-29). RN-03 y AC-07 quedaron reemplazados por `docs/specs/catalog-codes.md`.
- Depende de: `docs/specs/catalog-services.md` (implementada)

## Objetivo

Que Administración cree y actualice servicios y categorías desde la pantalla «Servicios», sin pedir cambios de código.

Decidido por el responsable (2026-12-29): Administración puede crear servicios y categorías y actualizar los existentes; las 32 opciones son la carga inicial, no un tope.

Decidido por el responsable (2026-12-29): recepción no ve los servicios desactivados (RN-02).

Decidido por el responsable (2026-12-29): los códigos se generan automáticamente, Administración puede editarlos y no puede haber dos iguales (RN-03).

Decidido por el responsable (2026-12-29): siempre hay trazabilidad, no solo de precios sino de servicios y atenciones (RN-09). Las atenciones son de otros incrementos y su spec debe incluirla; aquí se cubre el catálogo.

Decidido por el responsable (2026-12-29): Administración debe ver el historial en la pantalla (RN-10).

Decidido por el responsable (2026-12-29): cada servicio tiene nombres cortos y abreviados para la búsqueda rápida (RN-11).

## Alcance

Incluye:
- Crear y renombrar categorías.
- Crear servicios y editar nombre, categoría, precio y texto «Incluye».
- Activar y desactivar servicios.
- Nombres cortos y abreviados por servicio (Fase 2).
- Historial de cambios en pantalla (Fase 3).
- Confirmación que muestra el precio anterior y el nuevo.

No incluye:
- Borrar servicios o categorías.
- Ofertas y promociones (Fase 3 de INC-03).
- Trazabilidad de atenciones (otros incrementos).
- Cambios en `lib/roles.ts`, `lib/auth.ts` o el menú.

## Requisitos

- RN-01: solo `catalog:manage` (`admin`, `superadmin`) puede escribir, verificado en el servidor en cada acción.
- RN-02: recepción sigue en solo consulta: no ve botones de edición ni servicios desactivados.
- RN-03: el código se genera del nombre (minúsculas, sin tildes ni espacios). Si ya existe, se le suma la categoría y, si aún existe, letras. Administración puede editarlo al crear y después. Es obligatorio, solo letras minúsculas y único; la base de datos impide el duplicado aunque dos personas guarden a la vez.
- RN-04: el precio es mayor que cero, con dos decimales como máximo, en soles e incluye IGV.
- RN-05: el tipo de cobro (`per_session` o `fixed_total`) se elige al crear y no se cambia.
- RN-06: no puede haber dos categorías con el mismo nombre, sin distinguir mayúsculas ni tildes.
- RN-07: un cambio de precio pide confirmación con el precio anterior y el nuevo.
- RN-08: textos visibles en español y sin tecnicismos.
- RN-09: cada alta, edición, activación o desactivación de un servicio o categoría guarda quién, cuándo y los valores anteriores y nuevos, en la misma transacción que el cambio. La aplicación nunca edita ni borra ese registro.
- RN-10: con `catalog:manage` se ve el historial de cada servicio y categoría, del cambio más reciente al más antiguo: fecha, persona, qué cambió, antes y ahora, en palabras sencillas. Recepción no lo ve.
- RN-11: cada servicio puede tener varios nombres cortos o abreviados, que Administración edita y el buscador reconoce. Cambiarlos queda en el historial. La migración solo carga los dos ya confirmados: «habilidades cognitivas» (`estimulacioncognitiva`) y «habilidades motrices» (`estimulacionmotriz`); no se inventan otros.

## Criterios de aceptación

- [ ] AC-01 (RN-01) Dado un `reception`, `psychologist` o `user`, cuando invoca cualquier acción de escritura, entonces se rechaza y no se escribe nada.
- [ ] AC-02 (RN-02) Dado un servicio desactivado, cuando recepción abre «Servicios», entonces no aparece; `admin` lo ve marcado «Desactivado» y puede activarlo.
- [ ] AC-03 (RN-03, 04) Dado un código repetido o inválido, o un precio menor o igual a cero, cuando se guarda, entonces se muestra el error junto al campo y no se escribe nada.
- [ ] AC-04 (RN-06) Dada la categoría «Estimulación», cuando se crea «estimulacion», entonces se rechaza.
- [ ] AC-05 (RN-07) Dado un cambio de precio, cuando se guarda, entonces se muestra «Antes» y «Ahora» y solo se escribe al confirmar.
- [ ] AC-06 Dado un servicio creado, cuando se vuelve a la pantalla, entonces aparece en su categoría con sus precios de paquete si es por sesión.
- [ ] AC-07 (RN-03) Dado el nombre de un servicio cuyo código ya existe, cuando se abre el formulario, entonces se propone un código distinto y libre.
- [ ] AC-08 (RN-09) Dado un cambio en un servicio o categoría, cuando se guarda, entonces queda un registro con autor, fecha, antes y después; si el registro falla, el cambio tampoco se guarda.
- [ ] AC-09 (RN-10) Dado un servicio con dos cambios, cuando `admin` abre su historial, entonces ve ambos, el más reciente primero; `reception` no tiene esa opción y el servidor rechaza su lectura.
- [ ] AC-10 (RN-11) Dado un nombre corto guardado en un servicio, cuando cualquiera con `catalog:read` lo escribe en el buscador, entonces aparece ese servicio.

## Diseño técnico

- Migración `0009`: columna `active boolean not null default true` en `catalog_services`, y un `id` interno como clave primaria; `code` pasa a ser único. Así cambiar un código no rompe lo que se registre después (contrataciones, INC-06).
- Misma migración: tabla `catalog_changes` (entidad, identificador, acción, autor, fecha, `before` y `after` en `jsonb`).
- Misma migración: columna `search_terms text[] not null default '{}'` en `catalog_services`.
- Server Actions en `modules/catalog/actions/`, con sesión, permiso y schema estricto en cada llamada, como `modules/users/actions/users.actions.ts`.
- Un servicio o categoría nuevos van al final del orden.
- Dos ediciones simultáneas del mismo servicio: queda la última (supuesto).
- Errores: mensaje genérico al usuario, sin detalles de la base.

## Contratos y datos

```ts
type ServiceInput = { name: string; categoryId: number; code: string; billing: "per_session" | "fixed_total"; priceCents: number; scope: string | null };
type CategoryInput = { name: string };
// Acciones: createServiceAction, updateServiceAction, setServiceActiveAction, createCategoryAction, renameCategoryAction
// Resultado: { ok: true } | { ok: false; error: string; field?: string }
```

`billing` solo se acepta al crear. Los schemas de entrada rechazan claves de más.

`catalog_changes`: `id`, `entity` (`service` o `category`), `entity_id`, `action`, `actor_id`, `changed_at`, `before` (`jsonb`, vacío al crear), `after` (`jsonb`).

## Detalle de la Fase 3: historial en pantalla

- Cada servicio y cada categoría tienen un botón «Historial», solo con `catalog:manage`, que abre un panel lateral.
- Cada cambio muestra fecha y hora (hora de Lima), persona, qué pasó («Creó», «Editó», «Activó», «Desactivó») y, por cada dato que cambió, «Antes» y «Ahora».
- Datos que se muestran: nombre, categoría, código, precio, «Incluye», tipo de cobro y estado. No se muestran identificadores internos ni el orden.
- Persona: nombre y apellido de `app_users`; si no tiene, su correo; si el usuario ya no existe, «Usuario eliminado»; la renumeración (`migration-0010`) aparece como «Sistema».
- Se muestran los últimos 50 cambios (supuesto).
- La lectura es una Server Action que verifica sesión y `catalog:manage`; no escribe nada. No requiere migración.

```ts
type CatalogChange = {
  id: number; at: string; actor: string;
  action: "create" | "update" | "activate" | "deactivate";
  fields: { label: string; before: string | null; after: string | null }[];
};
// getCatalogHistoryAction({ entity: "service" | "category", id })
//   → { ok: true; changes: CatalogChange[] } | { ok: false; error: string }
```

## Fallos, seguridad y recuperación

| Fallo o amenaza | Respuesta | Recuperación |
|---|---|---|
| Acción invocada sin permiso | Mensaje genérico; no se escribe | — |
| Datos inválidos | Error junto al campo; no se escribe | Corregir y guardar |
| Código o categoría duplicados a la vez | La base lo impide; se muestra que ya existe | Elegir otro |
| Falla el registro del historial | Se deshace también el cambio | Reintentar |
| Migración no aplicada | Pantalla de error existente | Aplicar `0009` con orden expresa |
| Precio mal escrito | Confirmación con «Antes» y «Ahora» | Editar de nuevo; queda en el historial |

Rollback manual de `0009` (solo base local o desechable): devolver `code` como clave primaria, quitar `id`, `active`, `search_terms` y la tabla `catalog_changes`. Aplicar `0009` requiere una orden expresa indicando la base.

## Tests

Schemas (incluida la generación del código), servicio con base simulada, acciones por rol, formularios, vista y página. La migración se prueba en una base desechable antes de aplicarla.

## Reutilización

`Dialog`, `AlertDialog`, `Input`, `Label`, `Select`, `Switch` y `Button`, ya instalados; `requirePermission`, `can`, `formatSoles` y `catalogRowSchema`. Sin paquetes nuevos.

## Archivos sensibles

Ninguno en la Fase 3.

## Plan de tareas
### Fase 1

5 tareas, 16 archivos.

- [ ] T1 — Migración y schemas de entrada · archivos: `db/migrations/0009_catalog_service_active.sql`, `modules/catalog/schemas/catalog.schema.ts`, `modules/catalog/schemas/catalog.schema.test.ts`, `modules/catalog/types/catalog.types.ts` (la generación del código va en `catalog.schema.ts`)
- [ ] T2 — Escritura en base · archivos: `modules/catalog/services/catalog.service.ts`, `modules/catalog/services/catalog.service.test.ts` · depende de: T1
- [ ] T3 — Acciones con permiso · archivos: `modules/catalog/actions/catalog.actions.ts`, `modules/catalog/actions/catalog.actions.test.ts` · depende de: T2
- [ ] T4 — Formularios y vista · archivos: `modules/catalog/components/ServiceFormDialog.tsx`, `modules/catalog/components/ServiceFormDialog.test.tsx`, `modules/catalog/components/CategoryFormDialog.tsx`, `modules/catalog/components/CategoryFormDialog.test.tsx`, `modules/catalog/components/CatalogView.tsx`, `modules/catalog/components/CatalogView.test.tsx` · depende de: T3
- [ ] T5 — Página · archivos: `app/dashboard/services/page.tsx`, `app/dashboard/services/page.test.tsx` · depende de: T4

### Fase 2: nombres cortos

3 tareas, 8 archivos. Requiere su propia aprobación y firma.

- [ ] T6 — Schema y guardado · archivos: `modules/catalog/schemas/catalog.schema.ts`, `modules/catalog/schemas/catalog.schema.test.ts`, `modules/catalog/services/catalog.service.ts`, `modules/catalog/services/catalog.service.test.ts`
- [ ] T7 — Buscador · archivos: `modules/catalog/utils/catalogRules.ts`, `modules/catalog/utils/catalogRules.test.ts` · depende de: T6
- [ ] T8 — Campo en el formulario · archivos: `modules/catalog/components/ServiceFormDialog.tsx`, `modules/catalog/components/ServiceFormDialog.test.tsx` · depende de: T6

### Fase 3: historial en pantalla

4 tareas, 11 archivos. Requiere su propia aprobación y firma.

- [ ] T9 — Lectura del historial · archivos: `modules/catalog/services/catalog.service.ts`, `modules/catalog/services/catalog.service.test.ts`, `modules/catalog/schemas/catalog.schema.ts`, `modules/catalog/schemas/catalog.schema.test.ts`, `modules/catalog/types/catalog.types.ts`
- [ ] T10 — Acción con permiso · archivos: `modules/catalog/actions/catalog.actions.ts`, `modules/catalog/actions/catalog.actions.test.ts` · depende de: T9
- [ ] T11 — Panel de historial · archivos: `modules/catalog/components/CatalogHistorySheet.tsx`, `modules/catalog/components/CatalogHistorySheet.test.tsx` · depende de: T10
- [ ] T12 — Botón «Historial» en la vista · archivos: `modules/catalog/components/CatalogView.tsx`, `modules/catalog/components/CatalogView.test.tsx` · depende de: T11

## Preguntas abiertas

Ninguna.
