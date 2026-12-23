; Pemasang Windows SIGAP-GM (per pengguna, tanpa hak administrator). Dibangun oleh tools/make_windows_setup.sh
Unicode true
SetCompressor /SOLID lzma
Name "SIGAP-GM"
OutFile "${KELUAR}"
InstallDir "$LOCALAPPDATA\Programs\SIGAP-GM"
RequestExecutionLevel user
Icon "${IKON}"
UninstallIcon "${IKON}"
VIProductVersion "${VERSI}.0"
VIAddVersionKey "ProductName" "SIGAP-GM"
VIAddVersionKey "FileDescription" "Pemasang SIGAP-GM"
VIAddVersionKey "FileVersion" "${VERSI}"
VIAddVersionKey "ProductVersion" "${VERSI}"
VIAddVersionKey "LegalCopyright" "MIT"
!include "MUI2.nsh"
!define MUI_ICON "${IKON}"
!define MUI_UNICON "${IKON}"
!define PS "$SYSDIR\WindowsPowerShell\v1.0\powershell.exe"
!define ARG '-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File "$INSTDIR\windows\sigap-server.ps1" -Sembunyi'
!define REG "Software\Microsoft\Windows\CurrentVersion\Uninstall\SIGAP-GM"
!define MUI_FINISHPAGE_RUN
!define MUI_FINISHPAGE_RUN_TEXT "Buka SIGAP-GM sekarang"
!define MUI_FINISHPAGE_RUN_FUNCTION Buka
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Indonesian"

Function Buka
  SetOutPath "$INSTDIR"
  ExecShell "open" "$DESKTOP\SIGAP-GM.lnk"
FunctionEnd

Section
  IfFileExists "$INSTDIR\windows\sigap-berhenti.ps1" 0 +2
    nsExec::Exec '"${PS}" -NoProfile -ExecutionPolicy Bypass -File "$INSTDIR\windows\sigap-berhenti.ps1"'
  RMDir /r "$INSTDIR\app"
  SetOutPath "$INSTDIR"
  File /r "${ISI}/*"
  File "/oname=sigap.ico" "${IKON}"
  CreateShortcut "$DESKTOP\SIGAP-GM.lnk" "${PS}" '${ARG}' "$INSTDIR\sigap.ico" 0 SW_SHOWMINIMIZED
  CreateShortcut "$SMPROGRAMS\SIGAP-GM.lnk" "${PS}" '${ARG}' "$INSTDIR\sigap.ico" 0 SW_SHOWMINIMIZED
  WriteUninstaller "$INSTDIR\Hapus SIGAP-GM.exe"
  WriteRegStr HKCU "${REG}" "DisplayName" "SIGAP-GM"
  WriteRegStr HKCU "${REG}" "DisplayVersion" "${VERSI}"
  WriteRegStr HKCU "${REG}" "DisplayIcon" "$INSTDIR\sigap.ico"
  WriteRegStr HKCU "${REG}" "UninstallString" '"$INSTDIR\Hapus SIGAP-GM.exe"'
  WriteRegDWORD HKCU "${REG}" "NoModify" 1
  WriteRegDWORD HKCU "${REG}" "NoRepair" 1
SectionEnd

; data entri ada di browser (localhost:8787) dan tidak ikut dihapus
Section "Uninstall"
  nsExec::Exec '"${PS}" -NoProfile -ExecutionPolicy Bypass -File "$INSTDIR\windows\sigap-berhenti.ps1"'
  Delete "$DESKTOP\SIGAP-GM.lnk"
  Delete "$SMPROGRAMS\SIGAP-GM.lnk"
  RMDir /r "$INSTDIR\app"
  RMDir /r "$INSTDIR\windows"
  Delete "$INSTDIR\sigap.ico"
  Delete "$INSTDIR\Jalankan SIGAP-GM.bat"
  Delete "$INSTDIR\BACA-SAYA.txt"
  Delete "$INSTDIR\Hapus SIGAP-GM.exe"
  RMDir "$INSTDIR"
  DeleteRegKey HKCU "${REG}"
SectionEnd
