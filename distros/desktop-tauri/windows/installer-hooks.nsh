; Keep Windows shortcuts bound to the current Chat Pro icon after an in-place update.
; The desktop shortcut is created from the finish page, after NSIS_HOOK_POSTINSTALL,
; so its icon is updated from .onGUIEnd without changing the user's checkbox choice.

Var OCLiveDesktopShortcutPath
Var OCLiveShortcutIconPath
Var OCLiveUninstallLog
Var OCLiveOwnedUninstallEntry

!macro OCLIVE_REFRESH_SHORTCUT ShortcutPath
  ${If} ${FileExists} "${ShortcutPath}"
    Delete "${ShortcutPath}"
    CreateShortcut "${ShortcutPath}" "$INSTDIR\${MAINBINARYNAME}.exe" "" "$INSTDIR\icons\icon.ico" 0 SW_SHOWNORMAL "" "${PRODUCTNAME}"
    !insertmacro SetLnkAppUserModelId "${ShortcutPath}"
  ${EndIf}
!macroend

Function OCLiveRefreshDesktopShortcutIcon
  !insertmacro ComHlpr_CreateInProcInstance ${CLSID_ShellLink} ${IID_IShellLink} r0 ""
  ${If} $0 P<> 0
    ${IUnknown::QueryInterface} $0 '("${IID_IPersistFile}",.r1)'
    ${If} $1 P<> 0
      ${IPersistFile::Load} $1 '("$OCLiveDesktopShortcutPath", ${STGM_READWRITE}).r2'
      ${If} $2 = 0
        ${IShellLink::SetIconLocation} $0 '("$OCLiveShortcutIconPath", 0).r2'
        ${If} $2 = 0
          ${IPersistFile::Save} $1 '("$OCLiveDesktopShortcutPath",1)'
        ${EndIf}
      ${EndIf}
      ${IUnknown::Release} $1 ""
    ${EndIf}
    ${IUnknown::Release} $0 ""
  ${EndIf}
FunctionEnd

Function .onGUIEnd
  IfFileExists "$OCLiveDesktopShortcutPath" 0 oclive_gui_end_done
  IfFileExists "$OCLiveShortcutIconPath" 0 oclive_gui_end_done
  Call OCLiveRefreshDesktopShortcutIcon
  oclive_gui_end_done:
FunctionEnd

!macro NSIS_HOOK_POSTINSTALL
  StrCpy $OCLiveDesktopShortcutPath "$DESKTOP\${PRODUCTNAME}.lnk"
  StrCpy $OCLiveShortcutIconPath "$INSTDIR\icons\icon.ico"
  ; Silent/passive installs create the desktop shortcut before this hook.
  ; Interactive installs may create it later from the finish page, which is
  ; still covered by .onGUIEnd above.
  !insertmacro OCLIVE_REFRESH_SHORTCUT "$DESKTOP\${PRODUCTNAME}.lnk"
  !if "${STARTMENUFOLDER}" != ""
    !insertmacro OCLIVE_REFRESH_SHORTCUT "$SMPROGRAMS\$AppStartMenuFolder\${PRODUCTNAME}.lnk"
  !else
    !insertmacro OCLIVE_REFRESH_SHORTCUT "$SMPROGRAMS\${PRODUCTNAME}.lnk"
  !endif
!macroend

; Match the registry view selected by Tauri's SetContext.
!macro OCLIVE_UNINSTALL_REGISTRY_VIEW
  StrCpy $1 0
  ${If} ${RunningX64}
    !if "${ARCH}" == "x64"
      StrCpy $1 0x0100
    !else if "${ARCH}" == "arm64"
      StrCpy $1 0x0100
    !else
      StrCpy $1 0x0200
    !endif
  ${EndIf}
!macroend

; Return the Win32 result in $0 and close any opened handle before continuing.
!macro OCLIVE_OPEN_UNINSTALL_REGISTRATION Access
  !insertmacro OCLIVE_UNINSTALL_REGISTRY_VIEW
  IntOp $1 $1 | ${Access}
  System::Call 'advapi32::RegOpenKeyExW(p 0x80000001, w "${UNINSTKEY}", i 0, i r1, *p .r2) i.r0'
  ${If} $0 = 0
    System::Call 'advapi32::RegCloseKey(p r2)'
  ${EndIf}
!macroend

; Log outside the installation and optional user-data directories.
!macro OCLIVE_UNINSTALL_TRACE Message
  DetailPrint "${Message}"
  Push $3
  ClearErrors
  FileOpen $3 "$OCLiveUninstallLog" a
  ${IfNot} ${Errors}
    FileSeek $3 0 END
    FileWrite $3 "${Message}$\r$\n"
    FileClose $3
  ${EndIf}
  Pop $3
  ClearErrors
!macroend

!macro OCLIVE_UNINSTALL_STOP Message
  !insertmacro OCLIVE_UNINSTALL_TRACE "Uninstall stopped: ${Message}"
  MessageBox MB_OK|MB_ICONEXCLAMATION "${Message}$\r$\nDiagnostic log: $OCLiveUninstallLog" /SD IDOK
  SetErrorLevel 2
  Quit
!macroend

; Return 1 in $2 only for this build at the registered installation path.
!macro OCLIVE_MATCH_UNINSTALL_REGISTRATION
  StrCpy $2 0
  ReadRegStr $1 HKCU "${UNINSTKEY}" "UninstallString"
  ${If} $1 == "$\"$INSTDIR\uninstall.exe$\""
  ${OrIf} $1 == "$INSTDIR\uninstall.exe"
    ReadRegStr $1 HKCU "${UNINSTKEY}" "DisplayVersion"
    ${If} $1 == "${VERSION}"
      StrCpy $2 1
    ${EndIf}
  ${EndIf}
!macroend

!macro NSIS_HOOK_PREUNINSTALL
  !if "${INSTALLMODE}" == "currentUser"
    Push $0
    Push $1
    Push $2
    System::Call 'kernel32::GetCurrentProcessId() i.r0'
    StrCpy $OCLiveUninstallLog "$TEMP\OCLive-ChatPro-uninstall-$0.log"
    !insertmacro OCLIVE_UNINSTALL_TRACE "Chat Pro uninstall started (version ${VERSION}, process $0, HKCU, architecture ${ARCH}, update $UpdateMode)."
    StrCpy $OCLiveOwnedUninstallEntry 0
    ; DELETE | KEY_QUERY_VALUE in the same registry view as the installer.
    !insertmacro OCLIVE_OPEN_UNINSTALL_REGISTRATION 0x10001
    !insertmacro OCLIVE_UNINSTALL_TRACE "Chat Pro uninstall registration preflight (HKCU result $0, access and view $1)."
    ${If} $0 = 0
      !insertmacro OCLIVE_MATCH_UNINSTALL_REGISTRATION
      ${If} $2 <> 1
        !insertmacro OCLIVE_UNINSTALL_STOP "The Installed apps entry belongs to a different Chat Pro installation or version. Open its registered uninstaller."
      ${EndIf}
      StrCpy $OCLiveOwnedUninstallEntry 1
      !insertmacro OCLIVE_UNINSTALL_TRACE "Current account owns the matching Installed apps entry."
    ${ElseIf} $0 = 2
    ${OrIf} $0 = 3
      ; Tauri records the path separately. Require this evidence if the entry
      ; is already gone so another user's uninstaller cannot erase this install.
      ReadRegStr $1 HKCU "${MANUPRODUCTKEY}" ""
      ${If} $1 != "$INSTDIR"
        !insertmacro OCLIVE_UNINSTALL_STOP "This Windows account has no matching Chat Pro installation record. Run the uninstaller from the account that installed it."
      ${EndIf}
      !insertmacro OCLIVE_UNINSTALL_TRACE "Installed apps entry absent. Current account owns the recorded installation path."
    ${Else}
      !insertmacro OCLIVE_UNINSTALL_STOP "Windows could not open the Chat Pro entry for removal (error $0). Retry from the installing account."
    ${EndIf}
    Pop $2
    Pop $1
    Pop $0
  !endif
!macroend

; The custom template calls this before optional data cleanup. The original
; uninstaller is still in place, so a failure leaves a usable retry path.
!macro OCLIVE_REMOVE_OWNED_UNINSTALL_REGISTRATION
  Push $0
  Push $1
  Push $2
  ${If} ${FileExists} "$INSTDIR\${MAINBINARYNAME}.exe"
    !insertmacro OCLIVE_UNINSTALL_STOP "The Chat Pro executable is still present. Close Chat Pro and retry the uninstaller."
  ${EndIf}
  !insertmacro OCLIVE_OPEN_UNINSTALL_REGISTRATION 0x0001
  !insertmacro OCLIVE_UNINSTALL_TRACE "Chat Pro uninstall registration before removal (HKCU result $0)."
  ${If} $0 = 0
    !insertmacro OCLIVE_MATCH_UNINSTALL_REGISTRATION
    ${If} $2 <> 1
    ${OrIf} $OCLiveOwnedUninstallEntry <> 1
      !insertmacro OCLIVE_UNINSTALL_STOP "The Installed apps entry changed during uninstall. The original uninstaller is still available."
    ${EndIf}
    !insertmacro OCLIVE_UNINSTALL_REGISTRY_VIEW
    System::Call 'advapi32::RegDeleteKeyExW(p 0x80000001, w "${UNINSTKEY}", i r1, i 0) i.r0'
    !insertmacro OCLIVE_UNINSTALL_TRACE "Chat Pro uninstall registration removal (HKCU result $0, view $1)."
    !insertmacro OCLIVE_OPEN_UNINSTALL_REGISTRATION 0x0001
  ${EndIf}
  !insertmacro OCLIVE_UNINSTALL_TRACE "Chat Pro uninstall registration verification (HKCU result $0)."
  ${If} $0 <> 2
  ${AndIf} $0 <> 3
    !insertmacro OCLIVE_UNINSTALL_STOP "Windows could not verify removal of the Chat Pro entry (registry result $0). The original uninstaller is still available for retry."
  ${EndIf}
  Pop $2
  Pop $1
  Pop $0
!macroend

!macro NSIS_HOOK_POSTUNINSTALL
  !if "${INSTALLMODE}" == "currentUser"
    Push $0
    Push $1
    Push $2
    !insertmacro OCLIVE_OPEN_UNINSTALL_REGISTRATION 0x0001
    !insertmacro OCLIVE_UNINSTALL_TRACE "Chat Pro uninstall registration before uninstaller cleanup (HKCU result $0)."
    ${If} $0 <> 2
    ${AndIf} $0 <> 3
      !insertmacro OCLIVE_UNINSTALL_STOP "The Chat Pro entry could not be confirmed absent. The original uninstaller is still available."
    ${EndIf}
    ${If} $UpdateMode = 1
      !insertmacro OCLIVE_UNINSTALL_TRACE "Chat Pro uninstall completed for update. The installer will replace the uninstaller."
    ${Else}
      Delete "$INSTDIR\uninstall.exe"
      ${If} ${FileExists} "$INSTDIR\uninstall.exe"
        !insertmacro OCLIVE_UNINSTALL_STOP "The Installed apps entry is gone. Windows could not remove the remaining uninstaller file."
      ${EndIf}
      RMDir "$INSTDIR"
      !insertmacro OCLIVE_UNINSTALL_TRACE "Chat Pro uninstall completed."
    ${EndIf}
    Pop $2
    Pop $1
    Pop $0
  !endif
!macroend
