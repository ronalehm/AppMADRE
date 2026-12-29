#!/usr/bin/env bash
# Runs the pinned gitleaks binary after verifying it. Fails closed.
# Also sourced by install.sh to share configuration loading and verification.
# Usage: run.sh <gitleaks arguments>
set -euo pipefail

DOC=docs/security/secret-scanning.md

die() {
  printf 'gitleaks: %s\nSee %s\n' "$1" "$DOC" >&2
  exit 1
}

# Reads KEY=value from gitleaks.env without executing the file.
read_value() {
  local line value=
  while IFS= read -r line || [ -n "$line" ]; do
    line=${line%$'\r'}
    case $line in "$1="*) value=${line#*=} ;; esac
  done <"$ENV_FILE"
  printf '%s' "$value"
}

sha256_of() {
  sha256sum <"$1" | cut -d' ' -f1
}

load_config() {
  local sum_key common_dir
  SCRIPT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
  ENV_FILE=$SCRIPT_DIR/gitleaks.env
  [ -f "$ENV_FILE" ] || die "missing $ENV_FILE"

  case "$(uname -s):$(uname -m)" in
    Linux:x86_64)
      PLATFORM=linux_x64 EXT=tar.gz BINARY=gitleaks
      sum_key=GITLEAKS_SHA256_LINUX_X64
      ;;
    MINGW*:x86_64 | MSYS*:x86_64)
      PLATFORM=windows_x64 EXT=zip BINARY=gitleaks.exe
      sum_key=GITLEAKS_SHA256_WINDOWS_X64
      ;;
    *) die "platform not pinned in gitleaks.env" ;;
  esac

  VERSION=$(read_value GITLEAKS_VERSION)
  EXPECTED=$(read_value "$sum_key")
  [[ $VERSION =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || die "invalid version in gitleaks.env"
  [[ $EXPECTED =~ ^[0-9a-f]{64}$ ]] || die "invalid checksum in gitleaks.env"

  if [ -n "${GITLEAKS_TOOLS_DIR:-}" ]; then
    TOOLS_DIR=$GITLEAKS_TOOLS_DIR
  else
    # Git exports GIT_DIR to hooks; clear it so the path is resolved from this
    # script's checkout, not from the repository being committed to.
    common_dir=$(
      unset GIT_DIR GIT_COMMON_DIR GIT_WORK_TREE GIT_INDEX_FILE
      git -C "$SCRIPT_DIR" rev-parse --path-format=absolute --git-common-dir
    ) || die "cannot resolve the git directory"
    TOOLS_DIR=$common_dir/gitleaks/$VERSION
  fi
}

# The binary is only executed once its recorded checksums match.
verify_binary() {
  local bin=$TOOLS_DIR/$BINARY reported
  [ -f "$bin" ] || die "binary not installed (run scripts/gitleaks/install.sh)"
  [ -f "$TOOLS_DIR/binary.sha256" ] || die "missing binary checksum record"
  [ -f "$TOOLS_DIR/archive.sha256" ] || die "missing archive checksum record"
  [ "$(sha256_of "$bin")" = "$(cat "$TOOLS_DIR/binary.sha256")" ] ||
    die "binary checksum mismatch"
  [ "$(cat "$TOOLS_DIR/archive.sha256")" = "$EXPECTED" ] ||
    die "installation does not match gitleaks.env"
  reported=$("$bin" version) || die "binary failed to report its version"
  [ "${reported%$'\r'}" = "$VERSION" ] || die "binary version differs from gitleaks.env"
}

main() {
  local arg
  # A "--" would turn the enforced flags below into positional arguments.
  for arg in "$@"; do
    [ "$arg" != "--" ] || die "the -- argument is not allowed"
  done

  load_config
  verify_binary

  # An ambient config would silently replace the project rules.
  unset GITLEAKS_CONFIG GITLEAKS_CONFIG_TOML

  # With forced color, gitleaks parses no diff and exits 0 (RN-15).
  unset GIT_CONFIG_PARAMETERS
  export GIT_CONFIG_COUNT=2
  export GIT_CONFIG_KEY_0=color.ui GIT_CONFIG_VALUE_0=false
  export GIT_CONFIG_KEY_1=color.diff GIT_CONFIG_VALUE_1=false

  # Appended last so they override earlier values. A trailing flag that expects
  # a value consumes the first --no-banner, never --redact.
  exec "$TOOLS_DIR/$BINARY" "$@" --no-banner --redact --no-banner
}

if [ "${BASH_SOURCE[0]}" = "$0" ]; then
  main "$@"
fi
