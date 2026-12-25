# INC-01: Roles y permisos de MADRE

- Módulo: users
- Estado: aprobado
- ID: SPEC-users-madre-roles
- Riesgo: alto (autorización, roles y esquema de base de datos)
- Ruta: SDD-ADVANCED (disparadores: autorización, roles y permisos; migración)
- Fase actual: Fase 1

## Objetivo

Incorporar los perfiles de recepción, administración y psicólogo, con permisos por acción verificados en el servidor, sobre la base de usuarios existente. Es la base de INC-02 en adelante.

## Decisiones del responsable (24/12/2026, pendiente #25)

- D1: entran recepción, administración y psicólogos.
- D2: el psicólogo ve solo lo suyo y registra asistencia.
- D3: cada viernes el psicólogo carga sus horarios libres de la semana siguiente y los envía desde la app, en una pantalla simple e intuitiva (se construye en INC-04A).
- D4: recepción cobra y valida los pagos; administración es respaldo.
- D5: solo administración autoriza suspensiones y recuperaciones excepcionales; recepción registra el pedido.
- D6 (#19): el `.env.local` de este repositorio apunta a Clerk y Neon propios de MADRE (confirmado por el responsable, no verificado en los paneles).
- D7: si el psicólogo no carga sus horarios, recepción o administración pueden cargarlos por él (respuesta dada en la sesión de frontend).
- D8: la dueña del centro cumple dos funciones, administración y psicóloga. Se resuelve con un solo rol más la marca «También atiende como psicólogo».
- D9: recepción y administración también registran la asistencia de cualquier paciente.

El catálogo y los planes de cuotas los configura administración (DEC-20, 38 y 40).

## Alcance y reglas

- Incluye: roles `reception` y `psychologist`; matriz de permisos en `lib/roles.ts`; asignarlos desde la gestión de usuarios existente; la marca «También atiende como psicólogo»; migración de `app_users`.
- No incluye: pantallas de agenda, disponibilidad, pacientes, pagos o catálogo; comprobar en datos qué registro es «propio» del psicólogo (INC-04A e INC-08); avisos, PWA ni sustentos de pago; adoptar el esquema `madre` de la copia anterior.
- RN-01: hay cinco roles, de menor a mayor rango: `user`, `psychologist`, `reception`, `admin`, `superadmin`. Cada persona tiene uno.
- RN-07: una fila `reception`, `admin` o `superadmin` con la marca suma `agenda:read-own`, `availability:submit-own` y `attendance:record-own`. La marca no concede nada más y no tiene efecto en `user`.
- RN-08: la marca se cambia desde «Editar usuario», con las mismas filas y actores que el cambio de rol. Nadie cambia la suya.
- RN-02: los permisos se conceden según la matriz. Todo lo que no figura se niega.
- RN-03: admin y superadmin pueden asignar `user`, `psychologist`, `reception` y `admin` a las filas que ya gestionan según las reglas vigentes. Nadie asigna `superadmin` ni cambia su propio rol.
- RN-04: invitar sigue limitado a `assignableRoles`: un admin invita `user`, `psychologist` y `reception`.
- RN-05: el permiso se verifica en el servidor, leyendo el rol de `app_users` en cada solicitud.
- RN-06: un rol desconocido no concede acceso.

## Actores y matriz de acceso

«Sí» concede el permiso. La pantalla que lo usa llega en el incremento indicado.

| Permiso | Psicólogo | Recepción | Admin y superadmin | Incremento |
|---|---|---|---|---|
| `dashboard:view` | Sí | Sí | Sí | actual |
| `users:manage` | No | No | Sí | actual |
| `patients:manage` | No | Sí | Sí | INC-02 |
| `catalog:manage` | No | No | Sí | INC-03 |
| `availability:submit-own` | Sí | No | No | INC-04A |
| `availability:submit-any` | No | Sí | Sí | INC-04A |
| `agenda:read-own` | Sí | No | No | INC-04B |
| `agenda:read-all` | No | Sí | Sí | INC-04B |
| `payments:collect` | No | Sí | Sí | INC-07 |
| `payments:validate` | No | Sí | Sí | INC-07 |
| `attendance:record-own` | Sí | No | No | INC-08 |
| `attendance:record` | No | Sí | Sí | INC-08 |
| `exceptions:request` | No | Sí | Sí | INC-08 |
| `exceptions:authorize` | No | No | Sí | INC-08 |

`user` conserva solo `dashboard:view`. La marca de RN-07 suma los permisos del psicólogo a recepción y administración. Desde INC-04A, «psicólogo» en agenda y disponibilidad es el rol `psychologist` o una fila con la marca.

## Diseño y dependencias

- `lib/roles.ts` (existente): ampliar `ROLES`, `ROLE_LABELS` («Psicólogo», «Recepción»), `Permission` y `PERMISSIONS`.
- `modules/users/schemas/users.schema.ts` (existente): ampliar `PANEL_ROLES`.
- `lib/auth.ts` (existente): `Actor` incluye `isPsychologist`, leído de `app_users`; `requirePermission` lo aplica.
- `modules/users/components/EditUserDialog.tsx` (existente): una descripción corta por rol y la marca, con el `Switch` ya instalado.
- `modules/users/services/users.service.ts`, `types/users.types.ts` y `UserDetailSheet.tsx` (existentes): leer, guardar y mostrar la marca.
- Navegación: sin cambios; `visibleNavItems` ya filtra por permiso y no hay rutas nuevas.
- Componentes y dependencias nuevos: ninguno.
- Sustituye, solo en la lista de roles asignables, a RN-02 y D-U1b-4 de `users-admin-edit-role.md` (`user` | `admin`). Esa spec no se edita.
- La verificación de identidad al recuperar acceso sigue aplicando solo a filas `admin`.

## Contratos y datos

```ts
type Role = "user" | "psychologist" | "reception" | "admin" | "superadmin";

// Third argument defaults to false; existing callers keep their behaviour.
function can(role: Role | null, permission: Permission, isPsychologist?: boolean): boolean;
```

Migración `db/migrations/0006_app_users_madre_roles.sql`: reemplaza el `check` de `app_users.role` por los cinco valores y añade `is_psychologist boolean not null default false`. No modifica roles existentes.

Reversión manual (solo base local o desechable): comprobar que no haya filas con los roles nuevos, restaurar el `check` de tres valores, eliminar la columna y borrar el registro en `schema_migrations`.

### Matriz de esquema (#18), alcance de INC-01

Verificado el 24/12/2026 en solo lectura, en la base que indica `.env.local`: solo existen `app_users`, `user_profiles`, `user_profile_custom_fields` y `schema_migrations`, con las migraciones 0001–0005. No hay tablas de la copia anterior.

| Elemento | En el repositorio (0001–0005) | Copia sin commit (0007–0012) | Propuesta |
|---|---|---|---|
| Rol | `app_users.role`, uno por persona | `madre.access_profiles`: `admin`, `recepcion`, `psicologa`, `portal`; varios por persona | Reutilizar `app_users.role` |
| Personal y psicólogos | No existe | `madre.staff` | Decidir en INC-04A |
| Suspensión de acceso | `app_users.status = 'revoked'` | `madre.access_suspensions` | Reutilizar `status` |
| Portal de clientes | No existe | rol `portal` | Fuera de alcance (`11` §8) |

El resto de D01–D15 se compara en la spec de cada incremento. Por eso #18 queda resuelto solo para roles.

## Fallos, seguridad y recuperación

| Fallo o amenaza | Detección | Respuesta | Recuperación |
|---|---|---|---|
| Acción sin permiso | `can` en el servidor | Rechazo o redirección | No aplica |
| Escalada a `superadmin` | Schema estricto | Se rechaza sin escribir | No aplica |
| Código desplegado sin la migración | El `check` rechaza el rol nuevo | La operación falla sin asignar el rol | Aplicar la migración |
| Código revertido con roles nuevos en la base | `parseRole` devuelve `null` | Sin acceso | Restaurar el código o reasignar roles |

## Criterios de aceptación

- [ ] AC-01 (RN-01, RN-02) Cada combinación de rol y permiso devuelve lo que indica la matriz.
- [ ] AC-02 (RN-02, negativo) Un psicólogo no tiene `users:manage`, `patients:manage`, `payments:collect` ni `agenda:read-all`.
- [ ] AC-03 (RN-02, negativo) Recepción no tiene `users:manage`, `catalog:manage` ni `exceptions:authorize`.
- [ ] AC-04 (RN-03) Un admin cambia una fila `user` a `psychologist` o `reception` y la tabla muestra la etiqueta.
- [ ] AC-05 (RN-03, negativo) `superadmin` como rol nuevo se rechaza sin escribir.
- [ ] AC-06 (RN-04) Un admin puede invitar recepción y psicólogo, pero no admin.
- [ ] AC-07 (RN-05, negativo) Recepción o psicólogo que abre `/dashboard/users` o llama a sus acciones no obtiene datos ni escribe.
- [ ] AC-08 (RN-06, negativo) Un rol desconocido en la fila no da acceso.
- [ ] AC-09 (RN-07) Una fila `admin` con la marca puede cargar sus horarios y conserva `users:manage`.
- [ ] AC-10 (RN-07, negativo) La marca en una fila `user` no concede nada.
- [ ] AC-11 (RN-08, negativo) Nadie cambia su propia marca, y un admin no cambia la de otro admin.

## Trazabilidad

| RN | Contrato o tabla | AC | Prueba |
|---|---|---|---|
| RN-01 | `ROLES`, migración 0006 | AC-01 | `lib/roles.test.ts` |
| RN-02 | `PERMISSIONS` | AC-01, AC-02, AC-03 | `lib/roles.test.ts` |
| RN-03 | `PANEL_ROLES` | AC-04, AC-05 | `modules/users/services/users.service.test.ts`, `modules/users/schemas/users.schema.test.ts` |
| RN-04 | `assignableRoles` | AC-06 | `modules/users/utils/userPermissions.test.ts` |
| RN-05 | `requirePermission`, acciones | AC-07 | `modules/users/actions/users.actions.test.ts` |
| RN-06 | `parseRole` | AC-08 | `lib/auth.test.ts` |
| RN-07 | `can`, `is_psychologist` | AC-09, AC-10 | `lib/roles.test.ts`, `lib/auth.test.ts` |
| RN-08 | `editUserInputSchema`, servicio | AC-11 | `modules/users/services/users.service.test.ts` |

## Matriz de pruebas

| Cambio | Unit | Integración | E2E / manual | Seguridad | Migración / rollback |
|---|---|---|---|---|---|
| Roles y permisos | Matriz completa | Acciones de usuarios | UAT con un usuario de prueba por rol | Escalada vertical y rol revocado | En base local o desechable |

Aplicar la migración en la base de MADRE requiere una orden expresa del responsable.

## Archivos sensibles

- `lib/roles.ts`
- `lib/roles.test.ts`
- `lib/auth.ts`
- `lib/auth.test.ts`
- `db/migrations/0006_app_users_madre_roles.sql`

## Plan de tareas

### Fase 1

- [ ] T1: roles, permisos, marca y migración · archivos: `lib/roles.ts`, `lib/roles.test.ts`, `lib/auth.ts`, `lib/auth.test.ts`, `db/migrations/0006_app_users_madre_roles.sql` · depende de: — · secuencial (base)
- [ ] T2: asignación desde usuarios · archivos: `modules/users/schemas/users.schema.ts`, `modules/users/schemas/users.schema.test.ts`, `modules/users/services/users.service.ts`, `modules/users/services/users.service.test.ts`, `modules/users/types/users.types.ts`, `modules/users/actions/users.actions.test.ts`, `modules/users/utils/userPermissions.test.ts`, `modules/users/components/EditUserDialog.tsx`, `modules/users/components/UserDetailSheet.tsx` · depende de: T1 · secuencial

## Preguntas abiertas

Supuestos de esta spec, a confirmar antes de aprobarla:

- S1: la cuenta de la dueña es `admin`; un superadmin le activa la marca.
- S2: el rol `user` se mantiene, con su etiqueta actual, como cuenta sin perfil.

## Definition of Done

AC de la fase con evidencia en el veredicto del reviewer; lo no ejecutado de la matriz figura como NO EJECUTADO con su motivo.
