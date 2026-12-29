# Evidencia: template-v0, seguridad de CI (Fase 1)

- Spec: `docs/specs/template-v0-security-uat.md`, Fase 1, T5 (solo evidencia)
- Fecha: 2026-12-29 (hora local, -05:00)
- Base de las ejecuciones locales: `2675963`, rama `chore/template-v0-mejoras`, con los cambios de la fase entonces sin commit
- PR: https://github.com/ronalehm/AppMADRE/pull/13 (commit de la fase `bcece3d`; cabeza `6f542e8`, merge de `main` en `fd2e67c`)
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
- La prueba local es en Windows; la de Linux es la ejecución en CI (ver "PR y CI").
- En CI el escaneo de `base..head` informó `1 commits scanned` y el rango tiene 2 commits (`git rev-list --count fd2e67c..6f542e8`). Inferencia no comprobada: el no contado es el merge `6f542e8`, porque `git log -p` no muestra parches de merges; en ese caso, el contenido de la resolución del conflicto no se escaneó.

## Verificación del reviewer (T1 a T4, reportada por el orquestador)

Veredicto: **APROBADO**. El agente de T5 no la repitió.

| Comando | Resultado |
|---|---|
| `npm run lint` | PASS |
| `npx vitest run` | PASS: 1205 pasan, 7 omitidos |
| `npm run build` | PASS |
| `npm ls vite` | PASS: `vite@8.4.6` |
| `npm audit` | Sale con 1 por avisos ajenos a `vite` |

## Commit, fin de línea y modo (AC-05)

La persona hizo el commit y reportó `100755` en `git ls-tree HEAD scripts/hooks/`. Comprobado por el agente con consultas de lectura sobre `6f542e8`:

- `git ls-files --eol scripts/gitleaks scripts/hooks`: los cinco archivos (`gitleaks.env`, `install.sh`, `run.sh`, `selftest.sh`, `pre-commit`) muestran `i/lf w/lf attr/text eol=lf`.
- `git ls-files -s scripts/hooks`: `100755 95cd3630e7b83dd14d045dec36e4f10f140a73ce 0 scripts/hooks/pre-commit`.

## PR y CI

Según la persona, un conflicto en `docs/specs/approvals.jsonl` con `main` (PR #12) impidió que corriera el CI; lo resolvió con un merge (`6f542e8`, cuyo mensaje registra ese conflicto).

`gh pr checks 13`: `secrets` PASS (14 s), `checks` PASS (1 min 57 s), `audit` PASS (5 s), Vercel PASS. Ejecución [52575127464](https://github.com/ronalehm/AppMADRE/actions/runs/52575127464), evento `pull_request`, sobre `6f542e8`, conclusión `success`.

Log del job `secrets` (`gh run view`):

- `install.sh`: SHA-256 esperado y real coinciden; `gitleaks 8.30.1 installed`.
- `selftest.sh`: `PASS=35 FAIL=0`; `clerk-secret-key` y `webhook-secret` detectados, `postgres-url: not detected`. Hubo avisos `tr: write error: Broken pipe` sin ningún caso fallido.
- Escaneo `fd2e67c..6f542e8`: `1 commits scanned`, `no leaks found`.

Job `checks`: `npm ci --ignore-scripts`, `npm run lint`, `npx vitest run` (32 archivos pasan, 1 omitido) y `npm run build` en `success`.

## Lockfile (AC-09)

`git diff fd2e67c 6f542e8` sobre `package-lock.json`: los cambios de versión o paquetes nuevos son `vite` (8.3.6 a 8.4.6), `rolldown` y sus bindings, `@rolldown/pluginutils`, `@oxc-project/types`, `postcss`, `source-map-js` y `napi-windows-process-start-time` (dependencia opcional de `vite` 8.4.6). `package.json` no cambia.

## Criterios de aceptación

| AC | Estado | Evidencia o motivo |
|---|---|---|
| AC-01 | Cumplido | Job `secrets` del PR #13 en PASS: gitleaks 8.30.1, `FAIL=0` y `base..head` sin hallazgos (con la salvedad del commit no contado, ver Limitaciones). |
| AC-02 | Cumplido en local | S-2, S-8, S-10 y S-3 en MATCH. |
| AC-03 | Cumplido | `.gitleaks.toml` solo tiene `useDefault` y la allowlist de huellas; `run.sh git .` informa `no leaks found`. |
| AC-04 | Cumplido en local | S-12 en MATCH. |
| AC-05 | Cumplido | Los cinco archivos tienen `i/lf` y `pre-commit` tiene modo `100755`. |
| AC-06 | Cumplido | Cinco líneas `uses:` con los SHA de la spec y su comentario de versión; no queda `@v7`. |
| AC-07 | Cumplido | El diff de `ci.yml` añade `secrets` y cambia solo los `uses:` de `checks` y `audit`; `permissions` y `concurrency` sin cambios. `.gitattributes` conserva su línea y añade dos. |
| AC-08 | Cumplido según el reviewer | `vite@8.4.6`; los avisos restantes de `npm audit` no son de `vite`. |
| AC-09 | Cumplido en CI; local con salvedad | `checks` en PASS con los cuatro comandos; diff del lockfile limitado a `vite` y sus dependencias. En local, `lint`, `vitest` y `build` en PASS según el reviewer; el resultado de `npm ci --ignore-scripts` local no está registrado en esta evidencia. |

## NO EJECUTADO

| Paso | Motivo |
|---|---|
| `npm ci --ignore-scripts` local tras el reviewer (salvo lo hecho en T1) | No se repitió en T5; en CI sí pasó. |
