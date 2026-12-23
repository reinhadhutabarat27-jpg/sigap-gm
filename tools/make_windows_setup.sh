#!/bin/sh
# Membuat pemasang Windows (Setup.exe) dari ZIP hasil make_windows_zip.sh. Perlu: makensis (paket nsis), python3 + Pillow.
# Pemakaian: tools/make_windows_setup.sh <paket.zip> <keluaran.exe>
set -e
ZIP=$(realpath "$1"); OUT=$(realpath -m "$2"); ROOT=$(cd "$(dirname "$0")/.." && pwd)
VER=$(sed -n 's/.*APP_VERSION: "\([^"]*\)".*/\1/p' "$ROOT/docs/config.js"); T=$(mktemp -d)
unzip -q "$ZIP" -d "$T"
python3 -c "import sys; from PIL import Image; Image.open(sys.argv[1]).convert('RGBA').save(sys.argv[2], sizes=[(16,16),(32,32),(48,48),(64,64),(128,128),(256,256)])" "$ROOT/docs/icons/icon-512.png" "$T/sigap.ico"
makensis -V2 "-DKELUAR=$OUT" "-DISI=$T/SIGAP-GM" "-DIKON=$T/sigap.ico" "-DVERSI=$VER" "$ROOT/windows/pemasang.nsi"
rm -rf "$T"; ls -la "$OUT"
