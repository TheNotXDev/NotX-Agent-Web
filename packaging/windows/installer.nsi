Unicode true
RequestExecutionLevel user
ManifestDPIAware true
VIProductVersion "${FILEVERSION}"
VIAddVersionKey /LANG=1033 "ProductName" "NotX Agent Web"
VIAddVersionKey /LANG=1033 "FileDescription" "NotX Agent Web offline setup for Windows x64"
VIAddVersionKey /LANG=1033 "FileVersion" "${VERSION}"
VIAddVersionKey /LANG=1033 "ProductVersion" "${VERSION}"
VIAddVersionKey /LANG=1033 "LegalCopyright" "NotX Agent Web and its contributors"
Name "NotX Agent Web"
OutFile "notx-win-x64.exe"
InstallDir "$LOCALAPPDATA\Programs\NotX Agent Web"
SetCompressor /SOLID lzma
SetCompressorDictSize 16
ShowInstDetails nevershow
!include "MUI2.nsh"
!include "x64.nsh"
!define REGKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\NotXAgentWeb"
!define MUI_ICON "payload\NotX.ico"
!define MUI_UNICON "payload\NotX.ico"
!define MUI_ABORTWARNING
!define MUI_WELCOMEFINISHPAGE_BITMAP "welcome.bmp"
!define MUI_WELCOMEPAGE_TITLE "Welcome to NotX Agent Web"
!define MUI_WELCOMEPAGE_TEXT "Set up the local workspace for your Windows account. This preview includes its own Node.js runtime.$\r$\n$\r$\nYou can use local tools immediately. Connect your own model or messaging services later.$\r$\n$\r$\nNo administrator access or automatic startup is required."
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_TITLE "Welcome to NotX Agent Web"
!define MUI_FINISHPAGE_TEXT "Installation is 100% complete.$\r$\n$\r$\nRun NotX now? Your private link will appear in a console window. Keep that window open and do not share the link.$\r$\n$\r$\nThe Start menu also offers Local only mode."
!define MUI_FINISHPAGE_RUN
!define MUI_FINISHPAGE_RUN_TEXT "Run NotX and open Chrome or my default browser"
!define MUI_FINISHPAGE_RUN_FUNCTION Launch
!define MUI_FINISHPAGE_RUN_NOTCHECKED
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"

Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_ICONSTOP|MB_OK "This installer requires 64-bit Windows." /SD IDOK
    Abort
  ${EndIf}
FunctionEnd

Function Launch
  SetOutPath "$INSTDIR"
  Exec '"$INSTDIR\runtime\node.exe" "$INSTDIR\server.mjs" --open'
FunctionEnd

Section "NotX Agent Web"
  SetShellVarContext current
  StrCpy $INSTDIR "$LOCALAPPDATA\Programs\NotX Agent Web"
  IfFileExists "$SMPROGRAMS\NotX Agent Web.lnk" exists
  IfFileExists "$SMPROGRAMS\NotX Agent Web (Local only).lnk" exists
  ClearErrors
  ReadRegStr $0 HKCU "${REGKEY}" "InstallLocation"
  IfErrors +2
    Goto exists
  IfFileExists "$INSTDIR\*.*" exists clean
  exists:
    MessageBox MB_ICONSTOP|MB_OK "A NotX installation or shortcut already exists. Close NotX and uninstall the previous version. Move any remaining personal files to a safe place before retrying. Your separate profile is preserved." /SD IDOK
    Abort
  clean:
  SetOutPath "$INSTDIR"
  File /r "payload\*.*"
  nsExec::ExecToStack /TIMEOUT=30000 '"$INSTDIR\runtime\node.exe" "$INSTDIR\server.mjs" --check'
  Pop $0
  Pop $1
  StrCmp $0 "0" checked
    !include "remove.nsh"
    SetOutPath "$TEMP"
    RMDir "$INSTDIR"
    MessageBox MB_ICONSTOP|MB_OK "The local setup check failed. Check your Node configuration, workspace and free disk space." /SD IDOK
    Abort
  checked:
  ClearErrors
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortcut "$SMPROGRAMS\NotX Agent Web.lnk" "$INSTDIR\runtime\node.exe" '"$INSTDIR\server.mjs" --open' "$INSTDIR\NotX.ico"
  CreateShortcut "$SMPROGRAMS\NotX Agent Web (Local only).lnk" "$INSTDIR\runtime\node.exe" '"$INSTDIR\server.mjs" --open --local-only' "$INSTDIR\NotX.ico"
  WriteRegStr HKCU "${REGKEY}" "DisplayName" "NotX Agent Web"
  WriteRegStr HKCU "${REGKEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${REGKEY}" "DisplayIcon" "$INSTDIR\NotX.ico"
  WriteRegStr HKCU "${REGKEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${REGKEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKCU "${REGKEY}" "NoModify" 1
  WriteRegDWORD HKCU "${REGKEY}" "NoRepair" 1
  IfErrors 0 done
    MessageBox MB_ICONSTOP|MB_OK "Unable to finish the Windows shortcut or uninstall registration. Run Uninstall.exe from the installation folder before retrying." /SD IDOK
    Abort
  done:
SectionEnd

Section "Uninstall"
  SetShellVarContext current
  ClearErrors
  IfFileExists "$INSTDIR\runtime\node.exe" 0 unlocked
  Delete "$INSTDIR\runtime\node.exe"
  IfErrors 0 unlocked
    MessageBox MB_ICONSTOP|MB_OK "Close NotX Agent Web before uninstalling." /SD IDOK
    Abort
  unlocked:
  Delete "$SMPROGRAMS\NotX Agent Web.lnk"
  Delete "$SMPROGRAMS\NotX Agent Web (Local only).lnk"
  DeleteRegKey HKCU "${REGKEY}"
  !include "remove.nsh"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
SectionEnd
