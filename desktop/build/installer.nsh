!macro customInstall
  nsExec::ExecToLog 'netsh advfirewall firewall delete rule name="ERGoSIGHT Backend"'
  nsExec::ExecToLog 'netsh advfirewall firewall add rule name="ERGoSIGHT Backend" dir=in action=allow program="$INSTDIR\resources\backend\ergosight-backend.exe" protocol=TCP localport=8000 remoteip=localsubnet profile=any'
!macroend

!macro customUnInstall
  ${IfNot} ${isUpdated}
  nsExec::ExecToLog '"$SYSDIR\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -NonInteractive -ExecutionPolicy Bypass -File "$INSTDIR\resources\kit-network\kit-network.ps1" -Action uninstall'
  Pop $0
  ${If} $0 != 0
    MessageBox MB_ICONSTOP "Kit network could not be restored. Reconnect its Ethernet adapter and retry uninstall."
    Abort
  ${EndIf}
  ${EndIf}
  nsExec::ExecToLog 'netsh advfirewall firewall delete rule name="ERGoSIGHT Backend"'
!macroend
