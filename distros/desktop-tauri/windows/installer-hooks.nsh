; Keep Windows shortcuts bound to the current Chat Pro icon after an in-place update.
; The desktop shortcut is created from the finish page, after NSIS_HOOK_POSTINSTALL,
; so its icon is updated from .onGUIEnd without changing the user's checkbox choice.

Var OCLiveDesktopShortcutPath
Var OCLiveShortcutIconPath
Var OCLiveUninstallLog
Var OCLiveUninstallLogHandle
Var OCLiveUninstallView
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

; Log outside the installation and optional user-data directories.
!macro OCLIVE_UNINSTALL_TRACE Message
  DetailPrint "${Message}"
  ClearErrors
  FileOpen $OCLiveUninstallLogHandle "$OCLiveUninstallLog" a
  ${IfNot} ${Errors}
    FileSeek $OCLiveUninstallLogHandle 0 END
    FileWrite $OCLiveUninstallLogHandle "${Message}$\r$\n"
    FileClose $OCLiveUninstallLogHandle
  ${EndIf}
  ClearErrors
!macroend

!macro OCLIVE_UNINSTALL_STOP Message
  !insertmacro OCLIVE_UNINSTALL_TRACE "Uninstall stopped: ${Message}"
  MessageBox MB_OK|MB_ICONEXCLAMATION "${Message}$\r$\nDiagnostic log: $OCLiveUninstallLog" /SD IDOK
  SetErrorLevel 2
  Quit
!macroend

!if "${INSTALLMODE}" == "currentUser"

; Record the process token without writing the SID or account name to disk.
Function un.OCLiveTraceUninstallIdentity
  Push $3
  Push $4
  Push $5
  Push $6
  Push $7
  Push $8
  Push $9
  System::Call 'kernel32::GetCurrentProcessId() i.r0'
  StrCpy $OCLiveUninstallLog "$TEMP\OCLive-ChatPro-uninstall-$0.log"
  !insertmacro OCLIVE_UNINSTALL_TRACE "Chat Pro uninstall started (version ${VERSION}, process $0, process pointer bytes ${NSIS_PTR_SIZE}, target ${ARCH}, update $UpdateMode)."
  StrCpy $1 unavailable
  System::Call 'kernel32::ProcessIdToSessionId(i r0, *i .r3) i.r5'
  ${If} $5 == "1"
    StrCpy $1 $3
  ${EndIf}
  StrCpy $0 unavailable
  StrCpy $2 unavailable
  System::Call 'kernel32::GetCurrentProcess() p.r3'
  StrCpy $4 0
  System::Call 'advapi32::OpenProcessToken(p r3, i 8, *p .r4) i.r5'
  ${If} $5 == "1"
  ${AndIf} $4 P<> 0
    System::Call 'advapi32::GetTokenInformation(p r4, i 20, *i .r8, i 4, *i .r6) i.r5'
    ${If} $5 == "1"
      StrCpy $0 $8
    ${EndIf}
    StrCpy $6 0
    System::Call 'advapi32::GetTokenInformation(p r4, i 1, p 0, i 0, *i .r6) i.r5'
    ${If} $6 > 0
      System::Alloc $6
      Pop $7
      ${If} $7 P<> 0
        System::Call 'advapi32::GetTokenInformation(p r4, i 1, p r7, i r6, *i .r8) i.r5'
        ${If} $5 == "1"
          System::Call '*$7(p .r8)'
          System::Call 'advapi32::GetLengthSid(p r8) i.r6'
          StrCpy $9 0
          System::Call 'bcrypt::BCryptOpenAlgorithmProvider(*p .r9, w "SHA256", p 0, i 0) i.r5'
          ${If} $5 == "0"
          ${AndIf} $9 P<> 0
            System::Alloc 32
            Pop $3
            ${If} $3 P<> 0
              System::Call 'bcrypt::BCryptHash(p r9, p 0, i 0, p r8, i r6, p r3, i 32) i.r5'
              ${If} $5 == "0"
                StrCpy $6 ${NSIS_MAX_STRLEN}
                System::Call 'crypt32::CryptBinaryToStringW(p r3, i 32, i 0x4000000c, w .r5, *i r6) i.r8'
                ${If} $8 == "1"
                  StrCpy $2 $5
                ${EndIf}
              ${EndIf}
              System::Free $3
            ${EndIf}
            System::Call 'bcrypt::BCryptCloseAlgorithmProvider(p r9, i 0)'
          ${EndIf}
        ${EndIf}
        System::Free $7
      ${EndIf}
    ${EndIf}
    System::Call 'kernel32::CloseHandle(p r4)'
  ${EndIf}
  !insertmacro OCLIVE_UNINSTALL_TRACE "Chat Pro uninstall identity (session $1, process elevated $0, binary SID SHA-256 $2)."
  Pop $9
  Pop $8
  Pop $7
  Pop $6
  Pop $5
  Pop $4
  Pop $3
FunctionEnd

; Open an explicit current-user root in the installer's view. $4 is the root
; handle, $0 is its Win32 result, and $3 is scratch.
!macro OCLIVE_OPEN_CURRENT_USER_ROOT
  IntOp $3 $OCLiveUninstallView | 0x0001
  StrCpy $4 0
  StrCpy $0 -1
  System::Call 'advapi32::RegOpenCurrentUser(i r3, *p .r4) i.r0'
!macroend

; Read a REG_SZ through the already opened key. Return data in $6 and its
; Win32 result in $7. The size passed to RegGetValueW is in bytes.
!macro OCLIVE_READ_UNINSTALL_STRING NameParameter
  IntOp $5 ${NSIS_MAX_STRLEN} * 2
  StrCpy $6 ""
  StrCpy $7 -1
  System::Call 'advapi32::RegGetValueW(p r9, p 0, ${NameParameter}, i 0x20000002, p 0, w .r6, *i r5) i.r7'
!macroend

; Input $1 is the requested access and view. Return the key status in $0 and
; a path-and-version match in $2. All identity reads use the opened key handle.
Function un.OCLiveOpenUninstallRegistration
  Push $3
  Push $4
  Push $5
  Push $6
  Push $7
  Push $8
  Push $9
  StrCpy $2 0
  !insertmacro OCLIVE_OPEN_CURRENT_USER_ROOT
  StrCpy $8 0
  ${If} $4 P<> 0
    StrCpy $8 1
  ${EndIf}
  !insertmacro OCLIVE_UNINSTALL_TRACE "Chat Pro uninstall registry root (RegOpenCurrentUser result $0, view $OCLiveUninstallView, handle present $8)."
  ${If} $0 == "0"
  ${AndIf} $4 P<> 0
    StrCpy $3 "${UNINSTKEY}"
    StrCpy $9 0
    StrCpy $0 -1
    System::Call 'advapi32::RegOpenKeyExW(p r4, w r3, i 0, i r1, *p .r9) i.r0'
    StrCpy $8 0
    ${If} $9 P<> 0
      StrCpy $8 1
    ${EndIf}
    !insertmacro OCLIVE_UNINSTALL_TRACE "Chat Pro uninstall registry lookup (HKCU current user, key $3, access $1, RegOpenKeyExW result $0, handle present $8)."
    ${If} $0 == "0"
    ${AndIf} $9 P<> 0
      StrCpy $8 0
      !insertmacro OCLIVE_READ_UNINSTALL_STRING 'w "UninstallString"'
      ${If} $7 == "0"
        ${If} $6 == "$\"$INSTDIR\uninstall.exe$\""
        ${OrIf} $6 == "$INSTDIR\uninstall.exe"
          StrCpy $8 1
        ${EndIf}
      ${EndIf}
      !insertmacro OCLIVE_UNINSTALL_TRACE "Chat Pro uninstall path check (RegGetValueW result $7, matches $8)."
      !insertmacro OCLIVE_READ_UNINSTALL_STRING 'w "DisplayVersion"'
      ${If} $7 == "0"
      ${AndIf} $6 == "${VERSION}"
        StrCpy $2 $8
      ${EndIf}
      !insertmacro OCLIVE_UNINSTALL_TRACE "Chat Pro uninstall ownership check (version RegGetValueW result $7, path and version match $2)."
      System::Call 'advapi32::RegCloseKey(p r9)'
    ${ElseIf} $0 == "0"
      StrCpy $0 13 ; ERROR_INVALID_DATA: success without a key handle.
    ${EndIf}
    System::Call 'advapi32::RegCloseKey(p r4)'

    ; Compare the old predefined-HKCU lookup for diagnostics. It never grants
    ; ownership. An entry visible there prevents treating a disagreement as absent.
    StrCpy $5 -1
    StrCpy $9 0
    System::Call 'advapi32::RegOpenKeyExW(p 0x80000001, w "${UNINSTKEY}", i 0, i r1, *p .r9) i.r5'
    StrCpy $8 0
    ${If} $9 P<> 0
      StrCpy $8 1
    ${EndIf}
    !insertmacro OCLIVE_UNINSTALL_TRACE "Chat Pro uninstall predefined HKCU comparison (result $5, handle present $8)."
    ${If} $5 == "0"
    ${AndIf} $9 P<> 0
      System::Call 'advapi32::RegCloseKey(p r9)'
    ${EndIf}
    StrCpy $8 0
    ClearErrors
    ReadRegStr $6 HKCU "${UNINSTKEY}" "UninstallString"
    ${IfNot} ${Errors}
      StrCpy $8 1
    ${EndIf}
    !insertmacro OCLIVE_UNINSTALL_TRACE "Chat Pro uninstall NSIS registry comparison (UninstallString readable $8)."
    ${If} $0 == "2"
    ${OrIf} $0 == "3"
      ${If} $8 = 1
        StrCpy $0 13
      ${ElseIf} $5 != "2"
      ${AndIf} $5 != "3"
        StrCpy $0 13
      ${EndIf}
    ${EndIf}
  ${Else}
    StrCpy $0 13 ; Failure to open the root never proves the key absent.
  ${EndIf}
  Pop $9
  Pop $8
  Pop $7
  Pop $6
  Pop $5
  Pop $4
  Pop $3
FunctionEnd

!macro OCLIVE_OPEN_UNINSTALL_REGISTRATION Access
  IntOp $1 $OCLiveUninstallView | ${Access}
  Call un.OCLiveOpenUninstallRegistration
!macroend

; A previously cleared entry still needs the path recorded by this user.
Function un.OCLiveMatchRecordedInstallPath
  Push $3
  Push $4
  Push $5
  Push $6
  Push $7
  Push $9
  StrCpy $2 0
  !insertmacro OCLIVE_OPEN_CURRENT_USER_ROOT
  ${If} $0 == "0"
  ${AndIf} $4 P<> 0
    IntOp $3 $OCLiveUninstallView | 0x0001
    StrCpy $9 0
    StrCpy $0 -1
    StrCpy $7 "${MANUPRODUCTKEY}"
    System::Call 'advapi32::RegOpenKeyExW(p r4, w r7, i 0, i r3, *p .r9) i.r0'
    !insertmacro OCLIVE_UNINSTALL_TRACE "Chat Pro uninstall recorded path lookup (HKCU current user, key ${MANUPRODUCTKEY}, result $0)."
    ${If} $0 == "0"
    ${AndIf} $9 P<> 0
      !insertmacro OCLIVE_READ_UNINSTALL_STRING "p 0"
      ${If} $7 == "0"
      ${AndIf} $6 == "$INSTDIR"
        StrCpy $2 1
      ${EndIf}
      !insertmacro OCLIVE_UNINSTALL_TRACE "Chat Pro uninstall recorded path check (RegGetValueW result $7, matches $2)."
      System::Call 'advapi32::RegCloseKey(p r9)'
    ${EndIf}
    System::Call 'advapi32::RegCloseKey(p r4)'
  ${EndIf}
  Pop $9
  Pop $7
  Pop $6
  Pop $5
  Pop $4
  Pop $3
FunctionEnd

Function un.OCLiveDeleteUninstallRegistration
  Push $3
  Push $4
  !insertmacro OCLIVE_OPEN_CURRENT_USER_ROOT
  ${If} $0 == "0"
  ${AndIf} $4 P<> 0
    StrCpy $3 "${UNINSTKEY}"
    StrCpy $0 -1
    System::Call 'advapi32::RegDeleteKeyExW(p r4, w r3, i r1, i 0) i.r0'
    System::Call 'advapi32::RegCloseKey(p r4)'
  ${Else}
    !insertmacro OCLIVE_UNINSTALL_TRACE "Chat Pro uninstall removal could not open current user root (result $0)."
    StrCpy $0 13
  ${EndIf}
  Pop $4
  Pop $3
FunctionEnd

!endif ; currentUser

!macro NSIS_HOOK_PREUNINSTALL
  !if "${INSTALLMODE}" == "currentUser"
    Push $0
    Push $1
    Push $2
    Call un.OCLiveTraceUninstallIdentity
    !insertmacro OCLIVE_UNINSTALL_REGISTRY_VIEW
    StrCpy $OCLiveUninstallView $1
    StrCpy $OCLiveOwnedUninstallEntry 0
    ; DELETE | KEY_QUERY_VALUE in the same registry view as the installer.
    !insertmacro OCLIVE_OPEN_UNINSTALL_REGISTRATION 0x10001
    !insertmacro OCLIVE_UNINSTALL_TRACE "Chat Pro uninstall registration preflight (HKCU result $0, access and view $1)."
    ${If} $0 == "0"
      ${If} $2 <> 1
        !insertmacro OCLIVE_UNINSTALL_STOP "The Installed apps entry belongs to a different Chat Pro installation or version. Open its registered uninstaller."
      ${EndIf}
      StrCpy $OCLiveOwnedUninstallEntry 1
      !insertmacro OCLIVE_UNINSTALL_TRACE "Current account owns the matching Installed apps entry."
    ${ElseIf} $0 == "2"
    ${OrIf} $0 == "3"
      ; Tauri records the path separately. Require this evidence if the entry
      ; is already gone so another user's uninstaller cannot erase this install.
      Call un.OCLiveMatchRecordedInstallPath
      ${If} $2 <> 1
        !insertmacro OCLIVE_UNINSTALL_STOP "Windows could not verify the Chat Pro installation record for this path. The original uninstaller is still available for retry."
      ${EndIf}
      !insertmacro OCLIVE_UNINSTALL_TRACE "Installed apps entry absent. Current account owns the recorded installation path."
    ${Else}
      !insertmacro OCLIVE_UNINSTALL_STOP "Windows could not verify the Chat Pro entry for removal (registry result $0). The original uninstaller is still available for retry."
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
  !insertmacro OCLIVE_OPEN_UNINSTALL_REGISTRATION 0x10001
  !insertmacro OCLIVE_UNINSTALL_TRACE "Chat Pro uninstall registration before removal (HKCU result $0)."
  ${If} $0 == "0"
    ${If} $2 <> 1
    ${OrIf} $OCLiveOwnedUninstallEntry <> 1
      !insertmacro OCLIVE_UNINSTALL_STOP "The Installed apps entry changed during uninstall. The original uninstaller is still available."
    ${EndIf}
    StrCpy $1 $OCLiveUninstallView
    Call un.OCLiveDeleteUninstallRegistration
    !insertmacro OCLIVE_UNINSTALL_TRACE "Chat Pro uninstall registration removal (HKCU result $0, view $1)."
    !insertmacro OCLIVE_OPEN_UNINSTALL_REGISTRATION 0x0001
  ${EndIf}
  !insertmacro OCLIVE_UNINSTALL_TRACE "Chat Pro uninstall registration verification (HKCU result $0)."
  ${If} $0 != "2"
  ${AndIf} $0 != "3"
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
    ${If} $0 != "2"
    ${AndIf} $0 != "3"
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
