$ErrorActionPreference = 'Stop'
$root = Join-Path $env:ProgramData 'ERGoSIGHT\kit-network'
$engine = Join-Path $root 'engine\OpenDHCPServer.exe'
$statePath = Join-Path $root 'state.json'
$service = 'OpenDHCPServer'
# Runs independently of Electron, but never adopts a foreign DHCP service.
while ($true) {
  try {
    $state = Get-Content -Raw -LiteralPath $statePath | ConvertFrom-Json
    $svc = Get-CimInstance Win32_Service -Filter "Name='$service'"
    if (!$svc -or $svc.PathName.Trim('"') -ne $engine) { exit 1 }
    $nic = Get-NetAdapter -Physical | Where-Object { ([Guid]$_.InterfaceGuid).ToString('D') -eq $state.adapter_guid }
    $owners = @(Get-NetIPAddress -AddressFamily IPv4 -IPAddress $state.server_address -ErrorAction SilentlyContinue)
    $valid = $state.enabled -and $nic -and $nic.Status -eq 'Up' -and $owners.Count -eq 1 -and $owners[0].InterfaceIndex -eq $nic.ifIndex
    if ($valid) {
      $valid = (Get-NetIPInterface -InterfaceIndex $nic.ifIndex -AddressFamily IPv4).Dhcp -eq 'Disabled' -and
        !(Get-NetRoute -InterfaceIndex $nic.ifIndex -DestinationPrefix '0.0.0.0/0' -ErrorAction SilentlyContinue)
    }
    if (!$valid) {
      if ($svc.State -eq 'Running') { Stop-Service -Name $service }
    } elseif ($svc.State -eq 'Stopped') {
      if (!(Get-NetUDPEndpoint -LocalPort 67 -ErrorAction SilentlyContinue)) { Start-Service -Name $service }
    }
    Get-ChildItem -LiteralPath (Join-Path $root 'engine\log') -Filter '*.log' -File -ErrorAction SilentlyContinue |
      Where-Object LastWriteTime -lt (Get-Date).AddDays(-14) | Remove-Item -Force
  } catch {
    # Fail closed only for the service whose image path we verified this cycle.
    if ($svc -and $svc.PathName.Trim('"') -eq $engine) { Stop-Service -Name $service -ErrorAction SilentlyContinue }
  }
  Start-Sleep -Seconds 5
}
