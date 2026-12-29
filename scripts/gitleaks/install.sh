#!/usr/bin/env bash
# Installs the pinned gitleaks release. The checksum is verified before the
# archive is extracted.
# Optional: GITLEAKS_ARCHIVE (already downloaded release file),
# GITLEAKS_TOOLS_DIR (alternative install directory).
set -euo pipefail

# shellcheck source=scripts/gitleaks/run.sh
. "$(dirname "${BASH_SOURCE[0]}")/run.sh"

load_config

if (verify_binary) >/dev/null 2>&1; then
  echo "gitleaks $VERSION already installed"
  exit 0
fi

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
archive=gitleaks_${VERSION}_${PLATFORM}.${EXT}

if [ -n "${GITLEAKS_ARCHIVE:-}" ]; then
  cp "$GITLEAKS_ARCHIVE" "$tmp/$archive" || die "cannot read GITLEAKS_ARCHIVE"
else
  curl -fsSL -o "$tmp/$archive" \
    "https://github.com/gitleaks/gitleaks/releases/download/v$VERSION/$archive" ||
    die "download failed"
fi

actual=$(sha256_of "$tmp/$archive")
printf 'expected sha256: %s\nactual sha256:   %s\n' "$EXPECTED" "$actual"
[ "$actual" = "$EXPECTED" ] || die "checksum mismatch; nothing was extracted"

if [ "$EXT" = tar.gz ]; then
  tar -xzf "$tmp/$archive" -C "$tmp" "$BINARY"
elif command -v unzip >/dev/null 2>&1; then
  unzip -q -o "$tmp/$archive" "$BINARY" -d "$tmp"
else
  # Git for Windows may lack unzip; the Windows tar reads zip files.
  /c/Windows/System32/tar.exe -xf "$(cygpath -w "$tmp/$archive")" \
    -C "$(cygpath -w "$tmp")" "$BINARY"
fi

mkdir -p "$TOOLS_DIR"
rm -f "$TOOLS_DIR/binary.sha256" "$TOOLS_DIR/archive.sha256"
cp "$tmp/$BINARY" "$TOOLS_DIR/$BINARY"
chmod +x "$TOOLS_DIR/$BINARY"
sha256_of "$TOOLS_DIR/$BINARY" >"$TOOLS_DIR/binary.sha256"
printf '%s\n' "$EXPECTED" >"$TOOLS_DIR/archive.sha256"
verify_binary
echo "gitleaks $VERSION installed"
