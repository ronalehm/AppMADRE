# Detección de secretos con gitleaks

La versión fijada y los checksums oficiales están solo en [`scripts/gitleaks/gitleaks.env`](../../scripts/gitleaks/gitleaks.env).

## Qué cubre y qué no

| Capa | Qué revisa | Límite |
|---|---|---|
| Hook pre-commit | Los cambios en stage, antes de cada commit | Se omite con `git commit --no-verify` y no existe en un clon sin activar |
| Job `secrets` de CI | Los commits del PR (`base..head`) | Detecta después del push |

Se usan las reglas por defecto de gitleaks. Que un formato concreto del proyecto se detecte solo está probado si la autoprueba lo informa como `COVERAGE ... detected`. Las excepciones están en [`.gitleaks.toml`](../../.gitleaks.toml).

Un comentario `gitleaks:allow` en la línea o una entrada en `.gitleaksignore` silencian un hallazgo, también en CI. Quien revisa el PR debe tratar cualquiera de los dos como una excepción nueva y exigir su motivo.

Plataformas fijadas: Linux x64 y Windows x64. En otra, la instalación falla.

## Instalar

Lo ejecuta una persona, desde la raíz del repositorio. La instalación descarga la release oficial, compara su SHA-256 antes de extraer y deja el binario en el directorio común de Git, fuera del árbol de trabajo (lo comparten los worktrees del clon).

Git Bash o Linux:

```bash
bash scripts/gitleaks/install.sh
```

PowerShell 5.1 (con el `bash.exe` de Git for Windows, no el de WSL):

```powershell
$b="$env:ProgramFiles\Git\bin\bash.exe"
& $b scripts/gitleaks/install.sh
```

Sin red, descargar antes el archivo de la release e indicar su ruta:

```bash
export GITLEAKS_ARCHIVE=<ruta-al-archivo>
bash scripts/gitleaks/install.sh
```

Si falta el binario o no pasa la verificación, el commit se rechaza.

## Activar el hook

Opcional y manual, una vez por clon, en un checkout que ya tenga `scripts/hooks/pre-commit`:

```bash
git config core.hooksPath scripts/hooks
git config --get core.hooksPath
```

`core.hooksPath` sustituye a `.git/hooks/`: los hooks locales que hubiera allí dejan de ejecutarse.

El hook se versiona con modo `100755`; sin él, Git en Linux lo ignora y la autoprueba del CI falla. Al añadirlo desde Windows, una persona lo fija en el índice:

```bash
git update-index --chmod=+x scripts/hooks/pre-commit
```

## Ejecutar a mano

```bash
bash scripts/gitleaks/run.sh dir .
bash scripts/gitleaks/run.sh git .
bash scripts/gitleaks/selftest.sh
```

`dir` incluye archivos ignorados, como un `.env` local. El ejecutor oculta siempre los valores (`--redact`) y no admite el argumento `--`.

La autoprueba crea repositorios desechables con `--object-format=sha256`, por lo que requiere un Git que lo admita. No cambia el formato de este repositorio.

## Actualizar la versión

1. Una persona obtiene el tag y los checksums de la release oficial:

   ```bash
   r=gitleaks/gitleaks
   gh api repos/$r/releases/latest -q .tag_name
   t=<tag>
   gh release download $t -R $r -p '*sums.txt'
   grep -E '_(linux|windows)_x64\.' *sums.txt
   ```

2. Edita solo `scripts/gitleaks/gitleaks.env`, en un PR.
3. Reinstala y ejecuta la autoprueba. Debe terminar con `FAIL=0`.
4. Registra comando, fecha y salida en la evidencia.

## Excepciones

No ampliar la allowlist a directorios completos ni desactivar reglas. Cada excepción nueva lleva `description`, `paths` y `regexes` acotados.

## Desactivar

```bash
git config --unset core.hooksPath
```

El job de CI sigue revisando los PR.

## Protecciones de GitHub

Consulta de solo lectura, ejecutada por una persona (`<owner>/<repo>` del proyecto):

```bash
r=repos/<owner>/<repo>
gh api $r -q .visibility
gh api $r -q .security_and_analysis
```

Los campos de interés son `secret_scanning` y `secret_scanning_push_protection`. En un repositorio privado sin esa función, la API no los devuelve. Estado: **NO VERIFICADO** hasta que una persona registre comando, fecha y salida en la evidencia.

## Si se detecta una credencial real

1. Detener el commit o el PR.
2. Una persona abre un issue `incidente` en `mentec-governance`: qué pasó, impacto, acción y quién.
3. Una persona con acceso rota la credencial.

No copiar nunca el valor a la evidencia, al issue ni a un prompt de agente.
