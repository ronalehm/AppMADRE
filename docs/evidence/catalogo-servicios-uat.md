# Hoja de UAT: catálogo de servicios

Formato: `docs/forms/uat.md`. Reglas: `docs/SETUP.md`, «UAT y cambios solicitados».

## Antes de empezar

- PR: #17 · https://github.com/ronalehm/AppMADRE/pull/17
- Rama: `feat/madre-catalog` · Commit: `da57e7f`
- URL: http://localhost:3002/dashboard/services
- Validador de Producto (nombre): `ronalehm` (usuario de GitHub) · Fecha: `29/12/2026`

Lo que debes tener a mano: una cuenta de prueba de **Administrador**, una de **Recepción**, una de **Psicólogo** y una de **Usuario**. Las entrega el equipo técnico.

**No hay botón para borrar.** Lo que crees en las pruebas se queda guardado. Los servicios de prueba se **desactivan** al final y siguen en el historial. Las categorías no se borran ni se desactivan: la categoría de prueba seguirá visible para Administrador. Por eso, usa siempre nombres que empiecen con «Prueba UAT» y no cambies servicios reales.

## Cómo responder

En cada prueba marca una opción: **pasa**, **no pasa** o **con observación**. Si no es «pasa», escribe qué viste. Si no pudiste probar, escríbelo: no cuenta como «pasa».

## Pruebas

Hazlas en orden. De CAT-01 a CAT-07 entra como **Administrador**, en «Servicios».

### CAT-01 · Crear una categoría

**Qué hacer**
1. Pulsa «Nueva categoría».
2. En «Nombre» escribe `Prueba UAT`. Mira la «Abreviatura».
3. Cambia la «Abreviatura» a `Uat` y pulsa «Guardar».
4. Pulsa «Renombrar categoría», cambia el nombre a `Prueba UAT Uno` y guarda.

**Qué debe pasar**
- La abreviatura se propone sola (`Pru`) y se puede cambiar.
- La categoría queda seleccionada y muestra un código como `009-Uat`. El número se asigna solo, a continuación del último (como en `001-Con`).
- Dice «Esta categoría todavía no tiene servicios.»
- Al renombrar, el número no cambia.

**¿Pasa?** [x] pasa · [ ] no pasa · [ ] con observación:

### CAT-02 · Crear un servicio (depende de CAT-01)

**Qué hacer**
1. Con `Prueba UAT Uno` seleccionada, pulsa «Nuevo servicio».
2. «Nombre»: `Prueba UAT Precio`. «Cómo se cobra»: «Por sesión». «Precio (S/)»: `100`.
3. Mira la «Abreviatura», cámbiala a `UatPre` y pulsa «Guardar».

**Qué debe pasar**
- La abreviatura se propone sola (`UatPru`) y se puede cambiar.
- El servicio aparece con un código como `033-UatPre`, asignado solo (como en `002-ConAdu`).
- Se ve: 1 sesión `S/ 100.00`, 4 sesiones `S/ 380.00`, 8 sesiones `S/ 720.00`, 12 sesiones `S/ 1,020.00`, 24 sesiones `S/ 1,968.00`.

**¿Pasa?** [x] pasa · [ ] no pasa · [ ] con observación:

### CAT-03 · Editar un servicio y moverlo de categoría (depende de CAT-02)

**Qué hacer**
1. En `Prueba UAT Precio` pulsa «Editar».
2. Cambia «Incluye (opcional)» a `Dato de prueba`, cambia «Categoría» a «Otros servicios» y guarda.
3. Abre «Otros servicios», busca el servicio, pulsa «Editar», regrésalo a `Prueba UAT Uno` y guarda.

**Qué debe pasar**
- El servicio cambia de categoría y vuelve.
- Su código **no cambia** en ningún momento.
- No aparece la pregunta de cambio de precio.

**¿Pasa?** [x] pasa · [ ] no pasa · [ ] con observación:

### CAT-04 · Cambiar un precio (depende de CAT-02)

**Qué hacer**
1. Pulsa «Editar», cambia «Precio (S/)» a `120` y pulsa «Guardar».
2. Pulsa «Volver». Pulsa «Guardar» otra vez y luego «Confirmar cambio».

**Qué debe pasar**
- Antes de guardar, dice «Vas a cambiar el precio de «Prueba UAT Precio».», «Antes: S/ 100.00» y «Ahora: S/ 120.00».
- «Volver» regresa al formulario sin guardar.
- Al confirmar, 1 sesión muestra `S/ 120.00` y 4 sesiones `S/ 456.00`.

**¿Pasa?** [x] pasa · [ ] no pasa · [ ] con observación:

### CAT-05 · Buscar (depende de CAT-02)

**Qué hacer**
1. En «Buscar servicio» escribe `adultos`.
2. Escribe `002-ConAdu`.
3. Escribe `prueba precio`.
4. Escribe `zzzz` y después borra el texto.

**Qué debe pasar**
- `adultos`: muestra servicios de varias categorías.
- `002-ConAdu`: muestra solo «Adultos» de «Consulta psicológica».
- `prueba precio`: muestra tu servicio de prueba.
- `zzzz`: dice «No hay servicios con ese nombre.» Al borrar, vuelven las categorías.

**¿Pasa?** [x] pasa · [ ] no pasa · [ ] con observación:

### CAT-06 · Desactivar y activar (depende de CAT-02)

**Qué hacer**
1. En `Prueba UAT Precio` pulsa «Desactivar».
2. Pulsa «Activar».
3. Pulsa «Desactivar» otra vez y **déjalo así**.

**Qué debe pasar**
- Al desactivar aparece la etiqueta «Desactivado» y el botón cambia a «Activar». El servicio no se borra.
- Al activar, la etiqueta desaparece.

**¿Pasa?** [x] pasa · [ ] no pasa · [ ] con observación:

### CAT-07 · Historial (depende de CAT-01 a CAT-06)

**Qué hacer**
1. En `Prueba UAT Precio` pulsa «Historial». Revisa y pulsa «Cerrar».
2. En la categoría `Prueba UAT Uno` pulsa «Historial» (el de arriba, junto a «Renombrar categoría»).

**Qué debe pasar**
- Cada cambio dice quién (tu nombre o correo), cuándo (fecha y hora de Lima) y qué hizo: «Creó», «Editó», «Activó» o «Desactivó». El más reciente va arriba.
- Cada dato cambiado muestra «Antes:» y «Ahora:». El cambio de precio muestra `S/ 100.00` y `S/ 120.00`.
- El historial de la categoría muestra su creación y el cambio de nombre.

**¿Pasa?** [x] pasa · [ ] no pasa · [ ] con observación:

### CAT-08 · Recepción solo consulta (depende de CAT-06)

**Qué hacer**
1. Cierra sesión y entra como **Recepción**. Abre «Servicios».
2. Revisa varias categorías y busca `prueba`.

**Qué debe pasar**
- Dice «Precios del centro. Solo consulta.» y se ven los precios y códigos.
- No hay «Nuevo servicio», «Nueva categoría», «Renombrar categoría», «Editar», «Desactivar», «Activar» ni «Historial».
- No aparece `Prueba UAT Precio` (está desactivado) ni su categoría de prueba. La búsqueda dice «No hay servicios con ese nombre.»

**¿Pasa?** [x] pasa · [ ] no pasa · [ ] con observación:

### CAT-09 · Psicólogo y Usuario no entran

**Qué hacer**
1. Entra como **Psicólogo**. Mira el menú y escribe la URL de «Servicios» en la barra del navegador.
2. Repite como **Usuario**.

**Qué debe pasar**
- El menú no muestra «Servicios».
- Al escribir la URL, te saca de esa pantalla y no ves ningún precio.

**¿Pasa?** [x] pasa (ambos) · [ ] no pasa · [ ] con observación:

## Cierre (lo completa Producto)

- Aceptación: [x] sí · [ ] no — «si, acepto la funcionalidad» (chat, 29/12/2026)
- Pendientes o bloqueados: `ninguno`

| ID de observación | Prueba | Qué se esperaba | Qué ocurrió | Prioridad (P0 a P3) | Decisión (incluir en este ciclo, backlog, rechazar, reformular) |
|---|---|---|---|---|---|
| CAT-ADJ-01 | | | | | |

Esta aceptación no autoriza cambios.

---

## Para el equipo técnico (el validador no necesita leerlo)

### Preparar el entorno

En la copia del commit `da57e7f`: `npm install` y `npm run dev -- -p 3002`, contra la base de desarrollo.

### Gate de inicio de ronda

- gate: obligatorio
- Justificación: pantalla nueva con permisos por rol y cambios de precios.
- alcance: PR
- PR: #17 · Rama: `feat/madre-catalog` · Commit exacto: `da57e7f`
- Anotación del entorno: `docs/evidence/environment.md`

| # | Condición | Estado |
|---|---|---|
| 1 | PR identificable, con rama y commit exacto | Cumplida |
| 2 | Verificaciones técnicas previas a UAT aprobadas por el reviewer | APROBADO del reviewer por fase y CI en verde (`checks`, `audit`, `secrets`), según lo informado; veredicto no archivado aquí |
| 3 | Copia local o entorno de pruebas del commit del PR | Pendiente |
| 4 | Cuentas y bases de datos de prueba aisladas de producción | Cumplida: base de prueba declarada en `environment.md` y confirmada «solo desarrollo» por el responsable (29/12/2026) |
| 5 | Alcance funcional y casos UAT disponibles | CAT-01 a CAT-09 |
| 6 | Instrucciones sencillas para el usuario funcional | Esta hoja |

**Antes de iniciar** falta la condición 3: preparar la copia local del commit del PR (`npm install` y `npm run dev -- -p 3002`).

### Registro UAT

Entorno verificado: copia local contra la base de prueba de `environment.md`; CAT-01 a CAT-09 ejecutadas. alcance: PR.

Verificación de código: catálogo de servicios · `modules/catalog`, `app/dashboard/services`, `lib/roles.ts` · `da57e7f` (lectura de código, sin ejecutar la app).

| Prueba | Tipo | Estado de resultado | Commit exacto | Qué validó el usuario | Impacto ante commit nuevo |
|---|---|---|---|---|---|
| CAT-01 | manual | PASS | `da57e7f` | Crear y renombrar una categoría (respuesta del responsable: «PASA», 29/12/2026) | `f34b49c` integra `main` (Pacientes): ajena → PASS vigente |
| CAT-02 | manual | PASS | `da57e7f` | Crear un servicio por sesión, con su código y precios de paquete (respuesta del responsable: «pasa», 29/12/2026) | `f34b49c` integra `main` (Pacientes): ajena → PASS vigente |
| CAT-03 | manual | PASS | `da57e7f` | Editar un servicio y moverlo de categoría sin que cambie su código (respuesta del responsable: «pasa», 29/12/2026) | `f34b49c` integra `main` (Pacientes): ajena → PASS vigente |
| CAT-04 | manual | PASS | `da57e7f` | Cambiar un precio con confirmación y la opción de volver (respuesta del responsable: «pasa», 29/12/2026) | `f34b49c` integra `main` (Pacientes): ajena → PASS vigente |
| CAT-05 | manual | PASS | `da57e7f` | Buscar por nombre y por código, y el aviso sin resultados (respuesta del responsable: «pasa», 29/12/2026) | `f34b49c` integra `main` (Pacientes): ajena → PASS vigente |
| CAT-06 | manual | PASS | `da57e7f` | Desactivar y activar un servicio (respuesta del responsable: «pasa», 29/12/2026) | `f34b49c` integra `main` (Pacientes): ajena → PASS vigente |
| CAT-07 | manual | PASS | `da57e7f` | Ver el historial de un servicio y de una categoría (respuesta del responsable: «pasa», 29/12/2026) | `f34b49c` integra `main` (Pacientes): ajena → PASS vigente |
| CAT-08 | manual | PASS | `da57e7f` | Recepción: solo consulta, sin botones y sin el servicio desactivado (respuesta del responsable: «pasa», 29/12/2026) | `f34b49c` integra `main` (Pacientes): ajena → PASS vigente |
| CAT-09 | manual | PASS | `da57e7f` | Psicólogo y Usuario no ven el menú ni entran por la URL (respuesta del responsable: «pasa», 29/12/2026) | `f34b49c` integra `main` (menú con Pacientes): afectada → revalidada en PASS sobre `c14adee` (respuesta del responsable: «pasa») |

Observaciones: ninguna todavía. Cada una se registra con los 12 campos de `docs/forms/uat.md` §6.

| ID | Prueba relacionada | Descripción | Clasificación | Prioridad | Decisión | Autorización | Implementación (PR y/o ticket) | Regresión | Aceptación | Responsable / asignado | Estado de ciclo de vida |
|---|---|---|---|---|---|---|---|---|---|---|---|
| | | | | | | | | | | | |
