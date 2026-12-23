#!/bin/sh
# Membuat paket Windows offline: ZIP berisi app/ + peluncur (Jalankan SIGAP-GM.bat).
# Pemakaian: tools/make_windows_zip.sh <folder_app> <file_zip_keluaran>
#   folder_app: docs/ (versi publik, data demo) atau salinan docs dengan data/ DIL (internal)
set -e
APP=$(cd "$1" && pwd); OUT=$(cd "$(dirname "$2")" && pwd)/$(basename "$2"); ROOT=$(cd "$(dirname "$0")/.." && pwd)
T=$(mktemp -d); D="$T/SIGAP-GM"; mkdir -p "$D/windows"
cp -r "$APP" "$D/app"; rm -rf "$D/app/download" "$D/app/pena-lbkb" "$D/app/_stage"* "$D/app/.nojekyll"
cp "$ROOT/windows/sigap-server.ps1" "$ROOT/windows/sigap-berhenti.ps1" "$D/windows/"; cp "$ROOT/windows/Jalankan SIGAP-GM.bat" "$ROOT/windows/BACA-SAYA.txt" "$D/"
rm -f "$OUT"; (cd "$T" && zip -qr -X "$OUT" SIGAP-GM); rm -rf "$T"; ls -la "$OUT"
