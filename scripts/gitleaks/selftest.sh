#!/usr/bin/env bash
# Self-test of the gitleaks hook and runner (cases S-1 to S-12).
# Requires scripts/gitleaks/install.sh to have run. Every repository is
# disposable and local. Synthetic values are random and never printed.
# KEEP_REPO=1 keeps the S-2 repository for a manual commit from PowerShell.
set -u

R=$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd) || exit 1
RUN=$R/scripts/gitleaks/run.sh
HOOKS=$R/scripts/hooks
if command -v cygpath >/dev/null 2>&1; then HOOKS=$(cygpath -m "$HOOKS"); fi
DOC=docs/security/secret-scanning.md

unset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE GIT_COMMON_DIR
unset GIT_CONFIG_PARAMETERS GIT_CONFIG_COUNT
unset GITLEAKS_TOOLS_DIR GITLEAKS_ARCHIVE GITLEAKS_CONFIG GITLEAKS_CONFIG_TOML

bash "$RUN" version >/dev/null || {
  echo "ERROR: gitleaks is not ready; run scripts/gitleaks/install.sh"
  exit 1
}
BINARY=$(. "$RUN" && load_config && printf '%s' "$BINARY") || exit 1
EXPECTED=$(. "$RUN" && load_config && printf '%s' "$EXPECTED") || exit 1

W=$(mktemp -d) || exit 1
KEPT=$(mktemp -d) || exit 1
cleanup() {
  rm -rf "$W"
  if [ "${KEEP_REPO:-0}" = 1 ] && [ -d "$KEPT/.git" ]; then
    local shown=$KEPT
    if command -v cygpath >/dev/null 2>&1; then shown=$(cygpath -m "$KEPT"); fi
    echo "KEPT repository (delete it after the manual test): $shown"
  else
    rm -rf "$KEPT"
  fi
}
trap cleanup EXIT

printf '[core]\n\tautocrlf = false\n[commit]\n\tgpgsign = false\n' >"$W/gitconfig"
export GIT_CONFIG_GLOBAL=$W/gitconfig GIT_CONFIG_NOSYSTEM=1

random() { LC_ALL=C tr -dc 'A-Za-z0-9' </dev/urandom | head -c "$1"; }
TOKEN=ghp_$(random 36)
FINGERPRINT=$(random 43)
FINGERPRINT_LINE="Good \"spec-approval\" signature for approver with ED25519 key SHA256:$FINGERPRINT"

PASSED=0
FAILED=0
ALL_OUTPUT=

check() { # id, label, condition result (0 = ok)
  if [ "$3" -eq 0 ]; then
    PASSED=$((PASSED + 1))
    echo "[$1] $2 | MATCH"
  else
    FAILED=$((FAILED + 1))
    echo "[$1] $2 | DEVIATION"
  fi
}

# Runs a command, keeping its output in OUT (without ANSI codes) and RC.
capture() {
  OUT=$("$@" 2>&1)
  RC=$?
  OUT=$(printf '%s' "$OUT" | sed $'s/\x1b\\[[0-9;]*m//g; s/\r$//')
  ALL_OUTPUT+=$OUT$'\n'
}
show() {
  case $OUT in
    *"$TOKEN"*) echo "  [output withheld: it contains the synthetic value]" ;;
    *) printf '%s\n' "$OUT" | sed 's/^/  | /' ;;
  esac
}
has() { case $OUT in *"$1"*) return 0 ;; *) return 1 ;; esac; }
has_line() { printf '%s\n' "$OUT" | grep -qE "$1"; }

new_repo() { # directory
  git init -q --object-format=sha256 "$1"
  git -C "$1" config user.name "gitleaks selftest"
  git -C "$1" config user.email "selftest@example.invalid"
  git -C "$1" commit -q --no-verify --allow-empty -m base
  git -C "$1" config core.hooksPath "$HOOKS"
}
head_of() { git -C "$1" rev-parse HEAD; }

# Commit that must be rejected by a finding in the given file.
rejected() { # id, label, repo, file, git arguments...
  local id=$1 label=$2 repo=$3 file=$4 before
  shift 4
  before=$(head_of "$repo")
  capture git -C "$repo" "$@" commit -m "synthetic secret"
  show
  check "$id" "$label: rejected" "$([ "$RC" -ne 0 ]; echo $?)"
  check "$id" "$label: HEAD unchanged" "$([ "$(head_of "$repo")" = "$before" ]; echo $?)"
  check "$id" "$label: cites github-pat and $file" "$(has github-pat && has "$file"; echo $?)"
}

echo "===== S-1 clean commit"
new_repo "$W/s1"
echo "hello" >"$W/s1/notes.txt"
git -C "$W/s1" add notes.txt
capture git -C "$W/s1" commit -m clean
show
check S-1 "clean commit passes" "$RC"

echo "===== S-2 commit with a synthetic secret"
new_repo "$KEPT"
printf 'token = %s\n' "$TOKEN" >"$KEPT/secret.txt"
git -C "$KEPT" add secret.txt
rejected S-2 "hook" "$KEPT" secret.txt

echo "===== S-11 forced git color"
git config --global color.ui always
rejected S-11 "color.ui=always" "$KEPT" secret.txt
git config --global --unset color.ui
git config --global color.diff always
rejected S-11 "color.diff=always" "$KEPT" secret.txt
git config --global --unset color.diff
rejected S-11 "git -c color.ui=always" "$KEPT" secret.txt -c color.ui=always

echo "===== S-4 .env.example"
new_repo "$W/s4"
cp "$R/.env.example" "$R/.gitleaks.toml" "$W/s4/"
git -C "$W/s4" add .env.example .gitleaks.toml
capture git -C "$W/s4" commit -m "env example"
show
check S-4 ".env.example passes" "$RC"

echo "===== S-12 scoped allowlist"
new_repo "$W/s12"
mkdir -p "$W/s12/docs/evidence"
cp "$R/.gitleaks.toml" "$W/s12/"
printf '%s\n' "$FINGERPRINT_LINE" >"$W/s12/docs/evidence/fp.md"
git -C "$W/s12" add .
capture git -C "$W/s12" commit -m fingerprint
show
check S-12 "fingerprint in docs/evidence passes" "$RC"
printf 'token = %s\n' "$TOKEN" >"$W/s12/docs/evidence/leak.md"
git -C "$W/s12" add .
rejected S-12 "token in docs/evidence" "$W/s12" docs/evidence/leak.md
printf '%s token = %s\n' "$FINGERPRINT_LINE" "$TOKEN" >"$W/s12/docs/evidence/leak.md"
git -C "$W/s12" add .
rejected S-12 "token next to a fingerprint" "$W/s12" docs/evidence/leak.md

echo "===== S-6 missing binary"
new_repo "$W/s6"
echo "hello" >"$W/s6/notes.txt"
git -C "$W/s6" add notes.txt
mkdir "$W/no-tools"
capture env GITLEAKS_TOOLS_DIR="$W/no-tools" git -C "$W/s6" commit -m clean
show
check S-6 "commit rejected" "$([ "$RC" -ne 0 ]; echo $?)"
check S-6 "message points to the document" \
  "$(has "binary not installed" && has "$DOC"; echo $?)"

# Replacement binaries: they must never pass verification.
stub() { # directory, script body
  mkdir -p "$1"
  printf '#!/bin/sh\n%s\n' "$2" >"$1/$BINARY"
  chmod +x "$1/$BINARY"
  printf '%s\n' "$EXPECTED" >"$1/archive.sha256"
}

echo "===== S-5 altered binary"
stub "$W/s5" ": >'$W/s5.executed'"
printf '%064d\n' 0 >"$W/s5/binary.sha256"
capture env GITLEAKS_TOOLS_DIR="$W/s5" bash "$RUN" version
show
check S-5 "runner fails with checksum mismatch" \
  "$([ "$RC" -ne 0 ] && has "binary checksum mismatch"; echo $?)"
check S-5 "altered binary was not executed" "$([ ! -e "$W/s5.executed" ]; echo $?)"

echo "===== S-7 different version"
stub "$W/s7" "echo 0.0.0"
sha256sum <"$W/s7/$BINARY" | cut -d' ' -f1 >"$W/s7/binary.sha256"
capture env GITLEAKS_TOOLS_DIR="$W/s7" bash "$RUN" version
show
check S-7 "runner rejects the version" \
  "$([ "$RC" -ne 0 ] && has "binary version differs"; echo $?)"

echo "===== S-8 history scan of a commit made with --no-verify"
new_repo "$W/s8"
printf 'token = %s\n' "$TOKEN" >"$W/s8/secret.txt"
git -C "$W/s8" add secret.txt
git -C "$W/s8" commit -q --no-verify -m bypass
SHA=$(head_of "$W/s8")
cd "$W/s8" || exit 1
capture bash "$RUN" git -v --no-color .
show
cd "$R" || exit 1
check S-8 "history scan fails" "$([ "$RC" -ne 0 ]; echo $?)"
check S-8 "cites github-pat and the 64-character commit" \
  "$([ "${#SHA}" -eq 64 ] && has github-pat && has "$SHA"; echo $?)"

echo "===== S-9 real .env file"
mkdir "$W/s9"
cp "$R/.gitleaks.toml" "$W/s9/"
cp "$R/.env.example" "$W/s9/.env.example"
printf '\nEXTRA_TOKEN=%s\n' "$TOKEN" >>"$W/s9/.env.example"
printf 'EXTRA_TOKEN=%s\n' "$TOKEN" >"$W/s9/.env"
cd "$W/s9" || exit 1
capture bash "$RUN" dir -v --no-color .
show
cd "$R" || exit 1
check S-9 "directory scan fails" "$([ "$RC" -ne 0 ]; echo $?)"
check S-9 "detected in .env" "$(has_line '^File: +\.env$'; echo $?)"
check S-9 "detected in .env.example" "$(has_line '^File: +\.env\.example$'; echo $?)"
cd "$W/s9" || exit 1
capture bash "$RUN" dir -v --no-color . --redact=0 -l
cd "$R" || exit 1
show
check S-3 "redaction survives a trailing flag" \
  "$([ "$RC" -ne 0 ] && has "leaks found" && ! has "$TOKEN"; echo $?)"

echo "===== S-10 installation with a wrong checksum"
head -c 4096 /dev/urandom >"$W/bad-archive"
capture env GITLEAKS_ARCHIVE="$W/bad-archive" GITLEAKS_TOOLS_DIR="$W/s10" \
  bash "$R/scripts/gitleaks/install.sh"
show
check S-10 "installation fails on checksum" \
  "$([ "$RC" -ne 0 ] && has "checksum mismatch"; echo $?)"
check S-10 "no binary installed" "$([ ! -e "$W/s10/$BINARY" ]; echo $?)"

echo "===== S-3 redaction"
case $ALL_OUTPUT in
  *"$TOKEN"*) check S-3 "synthetic value absent from every output" 1 ;;
  *) check S-3 "synthetic value absent from every output" 0 ;;
esac

echo "===== coverage of project formats (informative)"
coverage() { # name, content
  mkdir "$W/cov-$1"
  printf '%s\n' "$2" >"$W/cov-$1/config.txt"
  local out rc
  out=$(cd "$W/cov-$1" && bash "$RUN" dir . 2>&1)
  rc=$?
  case $rc:$out in
    0:*) echo "COVERAGE $1: not detected" ;;
    *"leaks found"*) echo "COVERAGE $1: detected" ;;
    *) check COVERAGE "$1: scan did not run" 1 ;;
  esac
}
coverage clerk-secret-key "CLERK_SECRET_KEY=sk_live_$(random 42)"
coverage webhook-secret "CLERK_WEBHOOK_SIGNING_SECRET=whsec_$(random 32)"
coverage postgres-url "DATABASE_URL=postgresql://app:$(random 24)@db.example.invalid/app"

echo
echo "PASS=$PASSED FAIL=$FAILED"
[ "$FAILED" -eq 0 ]
