#!/bin/bash
# Build APK SIGAP-GM tanpa Android SDK penuh / Gradle.
# Butuh: JDK 17+, python3, serta di folder TOOLS: android.jar, dx.jar (dalvik-dx), apksig.jar.
#   android.jar : https://raw.githubusercontent.com/Sable/android-platforms/master/android-34/android.jar
#   dx.jar      : https://repo1.maven.org/maven2/com/jakewharton/android/repackaged/dalvik-dx/16.0.1/dalvik-dx-16.0.1.jar
#   apksig.jar  : https://repo1.maven.org/maven2/com/android/tools/build/apksig/2.3.0/apksig-2.3.0.jar
# Pemakaian: WWW=../docs OUT=SIGAP-GM-v2.7.0.apk ./build.sh
set -e
cd "$(dirname "$0")"
TOOLS=${TOOLS:-../../tools}; WWW=${WWW:-../docs}; OUT=${OUT:-SIGAP-GM-v2.7.0.apk}
KS=${KS:-../private/sigapgm.keystore}; KSPASS=${KSPASS:?isi KSPASS dengan sandi keystore Anda}
J="env -u _JAVA_OPTIONS -u JAVA_TOOL_OPTIONS"
rm -rf build && mkdir -p build/classes build/dex build/signer
javac -g:none -nowarn --release 8 -cp "$TOOLS/android.jar" -d build/classes $(find src -name '*.java') 2>&1 | grep -v -E "^(Note|warning)" || true
$J java -cp "$TOOLS/dx.jar" com.android.dx.command.Main --dex --min-sdk-version=24 --output=build/dex/classes.dex build/classes
javac -nowarn -cp "$TOOLS/apksig.jar" -d build/signer signer/Sign.java
python3 -I pack_apk.py "$WWW" build/unsigned.apk
$J java --add-exports java.base/sun.security.x509=ALL-UNNAMED --add-exports java.base/sun.security.pkcs=ALL-UNNAMED --add-exports java.base/sun.security.util=ALL-UNNAMED -cp "$TOOLS/apksig.jar:build/signer" Sign "$KS" "$KSPASS" sigapgm build/unsigned.apk "$OUT"
ls -la "$OUT"
