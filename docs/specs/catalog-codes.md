# INC-03: Códigos cortos y correlativos del catálogo

- Módulo: catalog
- Estado: aprobado
- ID: SPEC-catalog-codes
- Riesgo: medio-alto (migración que renumera datos existentes y elimina una columna)
- Ruta: SDD-ADVANCED (disparadores: esquema de base de datos y migración de datos)
- Fase actual: Fase 1
- Depende de: `docs/specs/catalog-services-admin.md` (Fase 1 implementada)
- Reemplaza: RN-03 y AC-07 de `catalog-services-admin.md`

## Objetivo

Que cada categoría y cada servicio tengan un código corto, correlativo y fácil de dictar y buscar.

Decidido por el responsable (2026-12-29): el formato es «000-Abr», «así simple y correlativo».

Decidido por el responsable (2026-12-29): la categoría también tiene código.

Decidido por el responsable (2026-12-29): categoría y servicio tienen cada uno su número, y las letras del código del servicio empiezan con las de su categoría para que se entienda solo (`002-ConAdu`).

## Alcance

Incluye:
- Código propio para categorías y servicios.
- Renumerar las 8 categorías y los 32 servicios actuales.
- Abreviatura propuesta y editable en los formularios.
- Buscar por número, abreviatura, código completo o nombre.

No incluye:
- Cambios en permisos, `lib/roles.ts`, `lib/auth.ts` o el menú.
- Nombres cortos ni historial en pantalla (Fases 2 y 3 de `catalog-services-admin.md`).

## Requisitos

- RN-01: el código se muestra como número de tres cifras, guion y abreviatura: `001-Con` en una categoría y `002-ConAdu` en un servicio. Desde 1000 el número usa las cifras que necesite.
- RN-02: categorías y servicios tienen cada uno su propio correlativo. El de servicios es único para todo el catálogo.
- RN-03: el número lo asigna el sistema al crear, es el siguiente al mayor existente y no se edita. Nunca hay dos iguales, aunque dos personas guarden a la vez.
- RN-04: las letras van sin tildes ni «ñ». En una categoría son tres (`Con`); en un servicio, seis: tres de la categoría y tres del servicio (`ConAdu`), cada grupo con la primera en mayúscula. El sistema las propone y Administración puede editarlas. Pueden repetirse: el número ya distingue.
- RN-05: mover un servicio de categoría, renombrarlo o cambiar las letras de su categoría no cambia su código; conserva las letras anteriores hasta que Administración las edite.
- RN-06: la renumeración y cada cambio de abreviatura quedan en el historial, con el valor anterior y el nuevo.

## Criterios de aceptación

- [ ] AC-01 (RN-01, 02) Dado el catálogo actual, cuando se aplica la migración, entonces las categorías quedan de `001` a `008` y los servicios de `001` a `032`, en el orden de la pantalla y con las abreviaturas de esta spec.
- [ ] AC-02 (RN-03) Dado un catálogo con 32 servicios, cuando se crea otro, entonces recibe el número `033`, también si dos personas crean a la vez (uno `033` y otro `034`).
- [ ] AC-03 (RN-04) Dada una abreviatura que no sean tres letras en una categoría o seis en un servicio, cuando se guarda, entonces se muestra el error junto al campo y no se escribe nada.
- [ ] AC-04 (RN-04) Dado el nombre «Lectura» en la categoría `Con`, cuando se abre el formulario, entonces se propone `ConLec`; si se escribe `conabc`, se guarda `ConAbc`.
- [ ] AC-05 (RN-05) Dado un servicio, cuando cambia de categoría, entonces conserva su código.
- [ ] AC-06 Dado el servicio `019-EstMot`, cuando se busca `019`, `estmot` o `019-estmot`, entonces aparece.
- [ ] AC-07 (RN-06) Dada la migración aplicada, cuando se consulta el historial, entonces cada categoría y servicio tiene un registro con su código anterior y el nuevo.

## Diseño técnico

- Migración `0010`: en `catalog_services` y `catalog_categories`, columnas `number integer` (única) y `abbreviation text` (categorías `^[A-Z][a-z]{2}$`; servicios `^[A-Z][a-z]{2}[A-Z][a-z]{2}$`).
- La misma migración carga los valores de las tablas de abajo, inserta en `catalog_changes` un registro por fila (`actor_id` = `migration-0010`) y elimina `catalog_services.code`.
- El número se calcula en la misma sentencia del alta; si dos altas chocan, se reintenta una vez, como ya se hace con el orden.
- El código visible se compone en la aplicación; no se guarda.

## Contratos y datos

```ts
type ServiceInput = { name: string; categoryId: number; abbreviation: string; billing: "per_session" | "fixed_total"; priceCents: number; scope: string | null };
type CategoryInput = { name: string; abbreviation: string };
```

### Categorías

| Código | Categoría |
|---|---|
| `001-Con` | Consulta psicológica |
| `002-Psi` | Psicoterapia |
| `003-Esp` | Terapias especializadas |
| `004-Cog` | Terapia cognitivo conductual |
| `005-Est` | Estimulación |
| `006-Onl` | Atención online |
| `007-Otr` | Otros servicios |
| `008-Int` | Servicios integrales |

### Servicios

| Código | Categoría y servicio |
|---|---|
| `001-ConNin` | Consulta: Niños y adolescentes |
| `002-ConAdu` | Consulta: Adultos |
| `003-ConPar` | Consulta: Pareja |
| `004-PsiInf` | Psicoterapia: Infantil |
| `005-PsiAdo` | Psicoterapia: Adolescentes |
| `006-PsiAdu` | Psicoterapia: Adultos |
| `007-PsiPar` | Psicoterapia: Pareja |
| `008-PsiFam` | Psicoterapia: Familia |
| `009-EspCon` | Especializadas: Conducta |
| `010-EspAte` | Especializadas: Atención y concentración |
| `011-EspEmo` | Especializadas: Emocional |
| `012-EspSoc` | Especializadas: Habilidades sociales |
| `013-EspCom` | Especializadas: Habilidades comunicativas |
| `014-EspMot` | Especializadas: Psicomotriz |
| `015-EspGru` | Especializadas: Grupal |
| `016-CogNin` | Cognitivo conductual: Niños y adolescentes |
| `017-CogAdu` | Cognitivo conductual: Adultos |
| `018-EstCog` | Estimulación: Cognitiva |
| `019-EstMot` | Estimulación: Psicomotriz |
| `020-EstLen` | Estimulación: De lenguaje |
| `021-EstSoc` | Estimulación: Socioemocional y afectiva |
| `022-OnlNin` | Online: Niños y adolescentes |
| `023-OnlAdu` | Online: Adultos |
| `024-OnlPar` | Online: Pareja |
| `025-OtrPad` | Otros: Orientación para padres |
| `026-OtrTal` | Otros: Talleres |
| `027-IntNin` | Integrales: Evaluación para niños y adolescentes |
| `028-IntAdu` | Integrales: Evaluación para adultos |
| `029-IntAre` | Integrales: Evaluación por un área |
| `030-IntEvo` | Integrales: Informe evolutivo |
| `031-IntCns` | Integrales: Constancia de asistencia |
| `032-IntVis` | Integrales: Visita al colegio |

## Fallos, seguridad y recuperación

| Fallo o amenaza | Respuesta | Recuperación |
|---|---|---|
| La migración falla a medias | Se deshace completa | Corregir y volver a aplicar |
| Una fila queda sin código | La migración falla antes de eliminar `code` | Añadir la fila a la lista |
| Dos altas a la vez | La base impide el número repetido; se reintenta | Guardar de nuevo |
| Aplicación nueva sin migración, o al revés | Pantalla de error existente | Aplicar la migración junto con el cambio |

Los códigos anteriores se eliminan de la tabla y quedan solo en el historial. Rollback manual (solo base local o desechable): recrear `code` a partir del registro de `migration-0010`. Los servicios creados después no tienen código anterior. Aplicar `0010` requiere una orden expresa indicando la base.

## Tests

Schemas y propuesta de abreviatura, servicio con base simulada, acciones, formularios, vista, buscador y página. La migración se prueba en una base desechable antes de aplicarla.

## Reutilización

Los formularios, acciones y el reintento ya implementados. Sin paquetes nuevos.

## Archivos sensibles

- `db/migrations/0010_catalog_codes.sql`

## Plan de tareas
### Fase 1

5 tareas, 17 archivos.

- [ ] T1 — Migración y schemas · archivos: `db/migrations/0010_catalog_codes.sql`, `modules/catalog/schemas/catalog.schema.ts`, `modules/catalog/schemas/catalog.schema.test.ts`, `modules/catalog/types/catalog.types.ts`
- [ ] T2 — Lectura y escritura · archivos: `modules/catalog/services/catalog.service.ts`, `modules/catalog/services/catalog.service.test.ts` · depende de: T1
- [ ] T3 — Acciones · archivos: `modules/catalog/actions/catalog.actions.ts`, `modules/catalog/actions/catalog.actions.test.ts` · depende de: T2
- [ ] T4 — Formularios, vista y buscador · archivos: `modules/catalog/components/ServiceFormDialog.tsx`, `modules/catalog/components/ServiceFormDialog.test.tsx`, `modules/catalog/components/CategoryFormDialog.tsx`, `modules/catalog/components/CategoryFormDialog.test.tsx`, `modules/catalog/components/CatalogView.tsx`, `modules/catalog/components/CatalogView.test.tsx`, `modules/catalog/utils/catalogRules.ts`, `modules/catalog/utils/catalogRules.test.ts` · depende de: T3
- [ ] T5 — Datos de prueba de la página · archivos: `app/dashboard/services/page.test.tsx` · depende de: T4

## Preguntas abiertas

Ninguna.
