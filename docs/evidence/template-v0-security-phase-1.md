# Evidencia: template-v0, seguridad de CI (Fase 1)

- Spec: `docs/specs/template-v0-security-uat.md`, Fase 1, T5 (solo evidencia)
- Fecha: 2026-12-29 (hora local, -05:00)
- Base: `2675963`, rama `chore/template-v0-mejoras`, cambios de la fase sin commit
- Entorno local: Windows 11, Git 2.49.0.windows.1, GNU bash 5.2.37 (Git Bash)
- No se incluyen valores de secretos. Las autopruebas usan valores sintéticos aleatorios.

## Instalación y ejecuciones previas (reportadas por la persona)

- `install.sh`: `gitleaks 8.30.1 already installed`.
- Autoprueba, primer intento: quedó colgada en el encabezado S-4. **Causa no determinada.**
- Autoprueba, segundo intento, con `timeout 120 bash -x`: `exit=0`, `PASS=35 FAIL=0`, con `COVERAGE postgres-url: not detected`.

## Autoprueba ejecutada por el agente

Comando: `timeout 300 bash scripts/gitleaks/selftest.sh` (inicio 12:09:35).

Resultado: `exit=0`, `PASS=35 FAIL=0`, duración 1 min 54,6 s. No se reprodujo el cuelgue en S-4. La duración queda cerca del límite de 120 s del intento de la persona; no se ha establecido que eso explique el primer cuelgue.

| Caso | Qué comprueba | Resultado |
|---|---|---|
| S-1 | Commit limpio pasa | MATCH |
| S-2 | Token sintético rechazado por el hook | MATCH |
| S-11 | Color de Git forzado no evita la detección | MATCH |
| S-4 | `.env.example` pasa | MATCH |
| S-12 | Huella permitida; token en `docs/evidence/`, solo o junto a una huella, rechazado | MATCH |
| S-6 | Binario ausente: falla cerrado | MATCH |
| S-5 | Binario alterado: rechazado y no ejecutado | MATCH |
| S-7 | Versión distinta: rechazada | MATCH |
| S-8 | Escaneo de historial detecta un commit con `--no-verify` | MATCH |
| S-9 | `dir` detecta en `.env` y `.env.example` | MATCH |
| S-3 | Valor sintético ausente de toda la salida, también con un flag final | MATCH |
| S-10 | Archivo con checksum incorrecto: nada se extrae | MATCH |

En S-3 aparece `WRN unknown log level: --no-banner`: el `-l` final de la prueba consume el primer `--no-banner` añadido por `run.sh`; la redacción se mantiene.

Cobertura informativa:

```text
COVERAGE clerk-secret-key: detected
COVERAGE webhook-secret: detected
COVERAGE postgres-url: not detected
```

## Escaneo del historial (AC-03)

Comando: `timeout 300 bash scripts/gitleaks/run.sh git .` (12:11:35).

```text
24 commits scanned.
scanned ~3112216 bytes (3.11 MB) in 3.92s
no leaks found
exit=0
```

`git rev-list --count` da 23 para `HEAD` y 31 con `--all`. Los cambios sin commit y los archivos sin seguimiento no entran en este escaneo.

## Limitaciones

- **Cadenas de conexión de Postgres no detectadas** (`COVERAGE postgres-url: not detected`, única línea `not detected`). MADRE usa Neon/Postgres: ni el hook ni el job `secrets` avisarían de una `DATABASE_URL` con contraseña con el formato probado. "no leaks found" no descarta ese tipo de secreto.
- `docs/security/secret-scanning.md` no menciona esta limitación de forma explícita. Solo dice que un formato está probado si la autoprueba informa `COVERAGE ... detected`. No se editó (fuera del alcance de esta tarea).
- La cobertura probada se limita a los tres formatos de la tabla anterior y a `github-pat` de los casos S.
- El cuelgue del primer intento sigue sin causa determinada. El job `secrets` tiene `timeout-minutes: 10`.
- La prueba local es en Windows; Linux solo se comprobará en CI.

## Verificación del reviewer (T1 a T4, reportada por el orquestador)

Veredicto: **APROBADO**. El agente de T5 no la repitió.

| Comando | Resultado |
|---|---|
| `npm run lint` | PASS |
| `npx vitest run` | PASS: 1205 pasan, 7 omitidos |
| `npm run build` | PASS |
| `npm ls vite` | PASS: `vite@8.4.6` |
| `npm audit` | Sale con 1 por avisos ajenos a `vite` |

## Criterios de aceptación

| AC | Estado | Evidencia o motivo |
|---|---|---|
| AC-01 | **NO EJECUTADO** | Requiere el PR y la ejecución real del job `secrets` en CI. La autoprueba local no lo sustituye. |
| AC-02 | Cumplido en local | S-2, S-8, S-10 y S-3 en MATCH. |
| AC-03 | Cumplido | `.gitleaks.toml` solo tiene `useDefault` y la allowlist de huellas; `run.sh git .` informa `no leaks found`. |
| AC-04 | Cumplido en local | S-12 en MATCH. |
| AC-05 | **NO EJECUTADO** | Sin `git add`, los scripts siguen sin seguimiento: no se puede comprobar `i/lf` ni el modo `100755`. |
| AC-06 | Cumplido | Cinco líneas `uses:` con los SHA de la spec y su comentario de versión; no queda `@v7`. |
| AC-07 | Cumplido | El diff de `ci.yml` añade `secrets` y cambia solo los `uses:` de `checks` y `audit`; `permissions` y `concurrency` sin cambios. `.gitattributes` conserva su línea y añade dos. |
| AC-08 | Cumplido según el reviewer | `vite@8.4.6`; los avisos restantes de `npm audit` no son de `vite`. |
| AC-09 | **Parcial** | `lint`, `vitest` y `build` en PASS según el reviewer. `npm ci --ignore-scripts` tras el reviewer y `checks` en CI: NO EJECUTADOS. |

## NO EJECUTADO

| Paso | Motivo |
|---|---|
| `npm ci --ignore-scripts` tras el reviewer (salvo lo hecho en T1) | No se repitió en T5. |
| `git add` y modo `100755` de `scripts/hooks/pre-commit` (AC-05) | Lo hace la persona: `git update-index --chmod=+x scripts/hooks/pre-commit`. |
| Commit | Lo hace la persona. |
| PR | Lo hace la persona. |
| CI real (AC-01 y parte de AC-09) | Depende del PR. |
