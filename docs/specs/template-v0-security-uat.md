# Mejoras de template-v0: seguridad de CI y UAT con navegador

- Módulo: template-v0
- Estado: aprobado
- ID: SPEC-template-v0-security-uat
- Riesgo: alto (CI/CD, dependencia con aviso crítico, hooks y agentes)
- Ruta: SDD-ADVANCED (disparadores: CI/CD, credenciales y secretos, dependencias críticas, hooks, agentes y `docs/SETUP.md`)
- Fase actual: 1

## Objetivo

Traer a MADRE mejoras de la plantilla `template-v0` (origen, solo lectura) sin perder lo propio de MADRE: detectar secretos en cada PR, fijar las acciones de CI por SHA, corregir `vite` y, después, UAT con navegador.

### Pedido del usuario (textual)

"Traé a esta app mejoras de la plantilla (...). Fase 1, seguridad: "secrets" de .github/workflows/ci.yml. 2. Acciones de CI fijadas por SHA, como en la plantilla. 3. Dependencia vite: tu base tiene 8.3.6 y la plantilla 8.4.6; confirmá la alerta y actualizá. Fase 2, UAT con navegador: 4. Agente product-navegador con .claude/hooks/uat-control.mjs, uat-guardia-pagina.js, scripts/uat-subir-imagen.mjs, scripts/uat.test.mjs y los cambios relacionados en product.md y la documentación. Restricciones: no sobrescribas archivos enteros; compará y conservá lo propio de MADRE (roles, identidad, specs y evidencias). No copies approvals.jsonl, firmas .sig ni secretos. No incluye migrar el repo a SHA-256. Listá los "Cambios de gobierno" para que los autorice."

### Supuestos

- **S1:** el punto 1 llegó truncado. Se interpreta como portar el job `secrets` (gitleaks) del `ci.yml` de la plantilla, con los archivos que ese job necesita para funcionar.
- **S2:** `scripts/gitleaks/selftest.sh` crea repositorios desechables con `--object-format=sha256`. Se porta sin cambios: no migra MADRE, que sigue en SHA-1.
- **S3:** DEV Beta es propio de MADRE y se conserva; la plantilla lo sustituyó por "producción" (ver Pregunta 3).

## Alcance y reglas

- Incluye (Fase 1): job `secrets`, scripts y configuración de gitleaks, hook pre-commit versionado (sin activarlo), documento de uso, acciones fijadas por SHA y `vite` sin el aviso crítico.
- Incluye (Fase 2): ayudante `product-navegador`, control `uat-control.mjs`, guardia de página, subida de imagen a Linear, tests y la fusión de agentes, hook de aprobaciones y documentación.
- No incluye: migrar a SHA-256; copiar `approvals.jsonl`, `.sig`, parches, specs o evidencias de la plantilla, ni su `uat-entorno.md`; "Validación única" y herencia de UAT (`governance-uat-inheritance` de la plantilla); `INSTALACION.md`, generador de apps ni el resto del roadmap; `dependabot.yml`; corregir otras vulnerabilidades (`cross-spawn`, `axios` y demás; ver Pregunta 1); protecciones de rama en GitHub; activar `core.hooksPath`; código de la aplicación.
- RN-01: todo PR a `main` escanea sus commits con una versión fija de gitleaks, verificada por checksum antes de extraerla. Falla cerrado.
- RN-02: las excepciones de gitleaks se acotan por regla, ruta y expresión. No se excluyen carpetas completas.
- RN-03: cada `uses:` del workflow apunta a un SHA de 40 caracteres con la versión en comentario.
- RN-04: el lockfile no contiene una versión de `vite` afectada por GHSA-p4f5-76q4-ffq7.
- RN-05: se fusiona cambio por cambio; ningún archivo existente se sustituye entero y lo propio de MADRE se conserva.
- RN-06 (Fase 2): nada se registra en Linear sin que la persona escriba "sí, apruebo" sobre lo mostrado.
- RN-07 (Fase 2): el navegador del ayudante solo abre orígenes de prueba registrados; DEV Beta y producción nunca.

## Actores y matriz de acceso

| Actor | Recurso o acción | Permitido | Condición |
|---|---|---|---|
| CI | Leer historial del PR y escanear | Sí | `contents: read`, sin secretos del repo |
| Persona | Instalar gitleaks, activar el hook, `chmod` en el índice, commit y PR | Sí | Nunca lo hace un agente |
| `product` | Lanzar `product-navegador` | Sí | Solo ese ayudante |
| `product` | Crear o comentar en Linear, subir imagen | Sí | "sí, apruebo", un solo uso |
| `product-navegador` | Navegar y probar | Sí | Lista cerrada de acciones y orígenes registrados |
| `product-navegador` | Eliminar, invitar, cambiar accesos, escribir contraseñas | No | Controles de apoyo, no barrera de seguridad |

## Diseño y dependencias

No hay rutas en `app/`, componentes, hooks de React, services, schemas ni stores. No cambia `package.json`.

### Fase 1

| Archivo | Acción | Detalle |
|---|---|---|
| `.gitattributes` | Fusionar | Conservar la línea actual; añadir `scripts/gitleaks/* text eol=lf` y `scripts/hooks/* text eol=lf`. Va antes de crear los scripts (`core.autocrlf=true`). |
| `scripts/gitleaks/gitleaks.env` | Nuevo (copia) | gitleaks 8.30.1 y los dos SHA-256 oficiales (Linux x64 y Windows x64). |
| `scripts/gitleaks/install.sh`, `run.sh`, `selftest.sh` | Nuevo (copia) | `run.sh` fuerza `--redact` y rechaza `--`. |
| `scripts/hooks/pre-commit` | Nuevo (copia) | Necesario aunque no se active: `selftest.sh` (S-1, S-2, S-11) lo usa. Debe quedar con modo `100755`, o Git en Linux lo ignora y la autoprueba del CI falla. |
| `.gitleaks.toml` | Nuevo (adaptado) | `useDefault` y solo la allowlist de huellas `SHA256:` en `docs/evidence/*.md`. La allowlist de la evidencia SHA-256 de la plantilla no se copia. |
| `docs/security/secret-scanning.md` | Nuevo (adaptado) | `run.sh` remite a él. Sin referencias a evidencias ni historial de la plantilla. |
| `.github/workflows/ci.yml` | Fusionar | Añadir el job `secrets` (checkout con `fetch-depth: 0`, `install.sh`, `selftest.sh`, escaneo de `base..head`). Fijar en los tres jobs: `actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1` y `actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0`. Ambos SHA coinciden con su tag en la API de GitHub (consultada al redactar). |
| `package-lock.json` | Actualizar | Solo lockfile (ver "Aviso de vite"). |

`dependabot.yml` ya cubre `github-actions` cada semana y actualiza el SHA y el comentario de versión: no cambia.

### Aviso de vite (verificado en este repositorio)

- `npm ls vite`: `vitest@5.1.0` -> `vite@8.3.6` (también vía `@vitest/mocker`). Es transitiva y de desarrollo.
- `npm audit`: crítica, [GHSA-p4f5-76q4-ffq7](https://github.com/vitejs/vite/security/advisories/GHSA-p4f5-76q4-ffq7) (ejecución remota de código si el servidor de desarrollo de Vite se expone a la red; CVSS v4 9.1). Rango 8.3.0 a 8.3.6; corregida en 8.3.7.
- `npm audit --omit=dev --audit-level=high` sale con 0: el job `audit` no la detecta.
- Actualización: `npm update vite --package-lock-only` y `npm ci --ignore-scripts`. El rango de `vitest` (`^6 || ^7 || ^8`) lo permite sin `overrides`. Con las versiones publicadas al redactar resuelve 8.4.6, la de la plantilla; es válida cualquier 8.x >= 8.3.7. No usar `npm audit fix`: cambiaría otros paquetes.

### Falsos positivos en MADRE (evaluado al redactar)

`gitleaks git --redact --log-opts="--all"` (8.30.1, instalado por winget, sin verificar su checksum) sobre 19 commits:

- Sin configuración: 1 hallazgo `generic-api-key` en `docs/evidence/account-profile-contact.md:16`, una huella pública de clave SSH.
- Con el `.gitleaks.toml` de la plantilla: "no leaks found".

No se escaneó el árbol con `dir` ni se ejecutó la autoprueba (incluye `.env.example`, casos S-4 y S-9). El CI solo escanea los commits del PR.

### Fase 2: fusión

| Archivo | Acción | Qué entra y qué se conserva |
|---|---|---|
| `.claude/hooks/uat-control.mjs`, `uat-guardia-pagina.js` | Nuevo (copia) | Modos `product`, `navegador`, `servidor`; Playwright MCP `0.0.88`. |
| `.claude/agents/product-navegador.md` | Nuevo | Copia; adaptar la lista de "no tocar" a datos de MADRE. |
| `scripts/uat-subir-imagen.mjs`, `scripts/uat.test.mjs` | Nuevo (copia) | Vitest ya los recoge; no cambia su configuración. |
| `.claude/hooks/spec-approval.mjs` | Fusionar | Solo tres cambios: comentario, permitir `Agent` -> `product-navegador` y `uploadAllowed()`. |
| `.claude/hooks/spec-approval.test.mjs` | Fusionar | Añadir AC32 y AC33; sustituir AC-C21 y `DEMO-ADJ-01`. La expresión nueva prohíbe "DEV Beta": adaptarla (S3). |
| `.claude/agents/product.md` | Fusionar | `tools`, hook de cabecera y comportamiento nuevo; conservar DEV Beta y minimización de datos. |
| `.claude/agents/orchestrator.md` | Fusionar | §6: brief de cuatro secciones, resumen y registro; conservar el gate de DEV Beta y todo lo demás. |
| `docs/uat/product-agent.md` | Fusionar | Contrato nuevo (reescritura casi completa, revisada por secciones), sin "Validación única" y con DEV Beta. |
| `docs/SETUP.md` | Fusionar | Solo §3: tabla de agentes y "UAT y cambios solicitados" (lo propio del navegador). Sin RN-01 a RN-06 de herencia; no se toca "Autorizaciones", "Rutas de trabajo" ni §1 y §2. |
| `CLAUDE.md` | Fusionar | Solo la fila `product`. |
| `docs/forms/uat.md` | Fusionar | Card, ficha de siete datos, aprendizajes y entorno; conservar el gate y los 12 campos; sin "Aceptación y huella". |
| `docs/evidence/uat-entorno.md` | Nuevo | Valores de MADRE (Preguntas 4 y 5). Origen de DEV Beta y de producción en "URL de producción". `docs/evidence/environment.md` se conserva. |

`settings.json`, `package.json`, `vitest.config.mts`, `spec.md`, `developer.md` y `reviewer.md` son iguales en ambos repos (salvo fin de línea): no cambian.

Dependencia externa: Playwright MCP se instala a mano (`npm install -g @playwright/mcp@0.0.88`) con visto bueno de la persona; además Google Chrome y acceso a Linear.

**Specs firmadas de MADRE que la Fase 2 sustituye parcialmente, sin editarlas:** `docs/specs/governance-uat-simple.md` (distinta de la spec homónima de la plantilla), `docs/specs/governance-product-uat-commands.md` y `docs/specs/governance-product-uat-agent.md`. Cambian: datos para empezar y card, alcance de `product` (prueba con ayudante y registra en Linear), destino de observaciones (Linear en vez de comentario en el PR) y archivo del entorno. Siguen: gate de inicio, gate de liberación a DEV Beta, roles humanos, evidencias y aprobaciones.

## No funcionales

- El job `secrets` tiene `timeout-minutes: 10` y corre en paralelo con `checks` y `audit`.
- Ningún valor detectado se imprime ni se copia a evidencias o prompts.
- Las capturas de UAT no incluyen secretos ni datos de pacientes o usuarios reales.

## Fallos, seguridad y recuperación

| Fallo o amenaza | Detección | Respuesta | Recuperación |
|---|---|---|---|
| Release de gitleaks alterada o descarga fallida | Checksum en `install.sh` | El job falla sin extraer | Reintentar; actualizar `gitleaks.env` solo en un PR |
| `pre-commit` sin bit de ejecución | S-2 de la autoprueba en CI | El job falla | La persona ejecuta `git update-index --chmod=+x scripts/hooks/pre-commit` |
| Scripts con CRLF | `bash` falla en CI | El job falla | `.gitattributes` primero; renormalizar |
| Falso positivo futuro | Job rojo | Revisar y añadir excepción acotada | Revertir la excepción |
| Secreto real detectado | Job rojo (después del push) | Detener el PR y rotar la credencial | Según `secret-scanning.md` |
| Lockfile pierde binarios de Linux | `npm ci` falla en CI | No integrar | Restaurar el lockfile y repetir |
| El hook del checkout principal difiere del worktree (Fase 2) | Bloqueo por integridad | La persona alinea el hook en los checkouts y reinicia la sesión | Revertir el commit del hook (`docs/SETUP.md`, riesgos residuales) |
| El ayudante modifica datos en la app de prueba | Reporte y revisión | Los controles de UAT no son barrera de seguridad | Solo cuentas y datos de prueba aislados |

## Criterios de aceptación

### Fase 1

- [x] AC-01 (RN-01) Dado un PR a `main`, cuando corre CI, entonces el job `secrets` instala gitleaks 8.30.1, la autoprueba termina con `FAIL=0` y escanea `base..head` sin hallazgos.
- [x] AC-02 (RN-01, negativo) Dado un archivo de instalación con otro contenido (S-10) o un token sintético en un commit desechable (S-2, S-8), cuando se ejecuta la autoprueba, entonces se rechazan y el valor no aparece en la salida (S-3).
- [x] AC-03 (RN-02) Dado `.gitleaks.toml`, cuando se lee, entonces solo tiene `useDefault` y la allowlist de huellas; `run.sh git .` sobre el historial de MADRE informa "no leaks found".
- [x] AC-04 (RN-02, negativo) Dado un token junto a una huella en `docs/evidence/`, cuando se escanea (S-12), entonces se detecta.
- [x] AC-05 (RN-01) Dados los archivos nuevos, cuando se ejecuta `git ls-files --eol scripts/gitleaks scripts/hooks` y `git ls-files -s scripts/hooks`, entonces tienen `i/lf` y `pre-commit` tiene modo `100755`.
- [x] AC-06 (RN-03) Dado `ci.yml`, cuando se buscan las líneas `uses:`, entonces las cinco llevan uno de los dos SHA indicados con su comentario de versión y no queda `@v7`.
- [x] AC-07 (RN-05) Dado el diff de `ci.yml` y `.gitattributes`, entonces `checks` y `audit` conservan sus pasos, `permissions` y `concurrency` no cambian y la línea previa de `.gitattributes` sigue.
- [x] AC-08 (RN-04) Dado el lockfile nuevo, cuando se ejecuta `npm ls vite` y `npm audit`, entonces `vite` es >= 8.3.7 y no aparece GHSA-p4f5-76q4-ffq7; `package.json` no cambia.
- [x] AC-09 (RN-04) Dado el lockfile nuevo, cuando se ejecutan `npm ci --ignore-scripts`, `npm run lint`, `npx vitest run` y `npm run build`, entonces salen con 0 (en local y en `checks`), y el diff de `package-lock.json` solo toca `vite` y sus dependencias.

### Fase 2

- [ ] AC-10 (RN-05) Dado el código fusionado, cuando se ejecuta `npx vitest run .claude/hooks scripts/uat.test.mjs`, entonces todo pasa, incluidos AC32 y AC33.
- [ ] AC-11 (RN-06, negativo) Dado un último mensaje distinto de "sí, apruebo", cuando `product` intenta registrar o subir, entonces se bloquea.
- [ ] AC-12 (RN-07, negativo) Dado un origen de DEV Beta o producción registrado, cuando el ayudante intenta abrirlo, entonces se bloquea.
- [ ] AC-13 (negativo) Dado `product`, cuando intenta lanzar otro agente o escribir un archivo, entonces se bloquea.
- [ ] AC-14 (RN-05) Dado el diff, entonces `SETUP.md`, `product.md`, `orchestrator.md`, `product-agent.md` y `forms/uat.md` conservan el gate de DEV Beta y los roles de Producto, Developers y DevOps; ninguna spec firmada, `.sig`, `approvals.jsonl` ni evidencia existente cambia.
- [ ] AC-15 (negativo) Dada la búsqueda de "Validación única", SHA-256 como formato de repo o identificadores de la plantilla (host de Clerk, equipo, proyecto y tickets de Linear) en las líneas añadidas por la fase, entonces no hay resultados.
- [ ] AC-16 (manual) Dada una ronda real en la app de prueba, cuando `product` delega un caso sencillo, entonces el ayudante navega, informa lo visto y no registra nada sin aprobación; lo no ejecutado figura como NO EJECUTADO.

## Trazabilidad

| RN | Contrato o archivo | AC | Prueba |
|---|---|---|---|
| RN-01 | `scripts/gitleaks/`, job `secrets` | AC-01, AC-02, AC-05 | `selftest.sh`, ejecución del PR |
| RN-02 | `.gitleaks.toml` | AC-03, AC-04 | `run.sh git .`, S-12 |
| RN-03 | `ci.yml` | AC-06 | Búsqueda de `uses:` |
| RN-04 | `package-lock.json` | AC-08, AC-09 | `npm audit`, regresión |
| RN-05 | Archivos fusionados | AC-07, AC-10, AC-14, AC-15 | Revisión del diff, tests |
| RN-06 | `uat-control.mjs` | AC-11, AC-13 | `scripts/uat.test.mjs` |
| RN-07 | `uat-control.mjs`, `uat-entorno.md` | AC-12, AC-16 | `scripts/uat.test.mjs`, ronda manual |

## Tests

- Fase 1: no hay unidades nuevas de la app. `selftest.sh` (S-1 a S-12) lo ejecuta una persona en local (requiere descargar el binario fijado) y el CI en Linux; regresión con `lint`, `vitest` y `build`.
- Fase 2: `scripts/uat.test.mjs` (orígenes, acciones, guardia de página, aprobación y cupos, subida) y `.claude/hooks/spec-approval.test.mjs`.

## Matriz de pruebas

| Cambio | Unit | Integración | E2E / manual | Seguridad | Rollback |
|---|---|---|---|---|---|
| CI y gitleaks | `selftest.sh` | Ejecución en el PR | Autoprueba local | AC-02, AC-04 | Revertir el commit |
| Lockfile (vite) | Suite existente | `npm ci` y build | No | `npm audit` | Revertir `package-lock.json` |
| Hooks y agentes | Vitest | Hook real en terminal | Ronda con navegador | AC-11 a AC-13 | Revertir los commits |

## Archivos sensibles

- `.github/workflows/ci.yml`

## Gobierno previsto para la Fase 2 (informativo, no autoriza)

La Fase 1 no modifica archivos de gobierno: solo requiere `apruebo`. Al pasar a la Fase 2 se cambia `Fase actual`, se declaran estas rutas en la sección que lee el hook, la spec vuelve a `borrador` y requiere `apruebo` y `autorizo gobierno`.

| Ruta | Cambio |
|---|---|
| .claude/agents/product.md | Fusionar |
| .claude/agents/product-navegador.md | Nuevo |
| .claude/agents/orchestrator.md | Fusionar |
| .claude/hooks/spec-approval.mjs | Fusionar |
| .claude/hooks/spec-approval.test.mjs | Fusionar |
| .claude/hooks/uat-control.mjs | Nuevo |
| .claude/hooks/uat-guardia-pagina.js | Nuevo |
| docs/uat/product-agent.md | Fusionar |
| docs/SETUP.md | Fusionar |
| CLAUDE.md | Fusionar |

La Fase 2 no tiene rutas sensibles.

## Plan de tareas

### Fase 1

- [x] T1: actualizar `vite` en el lockfile y correr la regresión (AC-08, AC-09) · archivos: `package-lock.json` · depende de: — · secuencial (base, archivo compartido)
- [x] T2: base de gitleaks: fin de línea, versión, instalador, ejecutor y allowlist · archivos: `.gitattributes`, `scripts/gitleaks/gitleaks.env`, `scripts/gitleaks/install.sh`, `scripts/gitleaks/run.sh`, `.gitleaks.toml` · depende de: T1 · secuencial
- [x] T3: autoprueba, hook pre-commit y documento · archivos: `scripts/gitleaks/selftest.sh`, `scripts/hooks/pre-commit`, `docs/security/secret-scanning.md` · depende de: T2 · paralelo con T4
- [x] T4: job `secrets` y acciones por SHA · archivos: `.github/workflows/ci.yml` · depende de: T2 · paralelo con T3
- [x] T5: verificación y evidencia (la persona instala gitleaks, corre la autoprueba, fija `100755`, hace commit y abre el PR) · archivos: `docs/evidence/template-v0-security-phase-1.md` · depende de: T3, T4 · secuencial

### Fase 2

- [ ] T6: control del navegador, guardia, subida y sus tests · archivos: `.claude/hooks/uat-control.mjs`, `.claude/hooks/uat-guardia-pagina.js`, `scripts/uat-subir-imagen.mjs`, `scripts/uat.test.mjs` · depende de: Fase 1 integrada · secuencial (base)
- [ ] T7: hook de aprobaciones, `product`, ayudante y contrato (juntos: los tests leen esos textos) · archivos: `.claude/hooks/spec-approval.mjs`, `.claude/hooks/spec-approval.test.mjs`, `.claude/agents/product.md`, `.claude/agents/product-navegador.md`, `docs/uat/product-agent.md` · depende de: T6 · secuencial
- [ ] T8: reglas, orquestador y formato · archivos: `docs/SETUP.md`, `CLAUDE.md`, `.claude/agents/orchestrator.md`, `docs/forms/uat.md` · depende de: T7 · paralelo con T9
- [ ] T9: registro del entorno de MADRE · archivos: `docs/evidence/uat-entorno.md` · depende de: T6 · paralelo con T8
- [ ] T10: tests, ESLint, instalación del navegador con visto bueno y ronda real · archivos: `docs/evidence/template-v0-security-phase-2.md` · depende de: T8, T9 · secuencial

## Preguntas abiertas

1. Tras corregir `vite`, `npm audit` (con desarrollo) seguirá fallando por `cross-spawn` (crítica, vía `shadcn`) y hay avisos moderados, entre ellos `axios` en producción. ¿Se tratan en una spec aparte (recomendado) o se suman a la Fase 1?
2. ¿Confirmas S1 (el punto 1 es el job `secrets`)?
3. ¿Se conserva DEV Beta y su gate de liberación (recomendado, S3), o MADRE adopta los dos entornos de la plantilla (prueba y producción)?
4. Fase 2: ¿qué equipo, proyecto y ticket de ronda de Linear usa MADRE, y quién es el responsable habitual?
5. Fase 2: ¿cuáles son la URL de prueba, el origen de acceso de Clerk y las direcciones de DEV Beta y producción? Sin URL de prueba el ayudante no navega.
6. Fase 2: con la plantilla, las observaciones van solo a Linear y ya no como comentario en el PR. ¿Lo aceptas (recomendado, para no reescribir el control)?

## Definition of Done

AC de la fase con evidencia en el veredicto del reviewer; lo no ejecutado de la matriz figura como NO EJECUTADO con su motivo. AC-01 y la parte de CI de AC-09 solo se cierran con la ejecución real del PR.
