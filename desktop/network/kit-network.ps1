param(
  [ValidateSet('status','install','enable','disable','uninstall')][string]$Action = 'status',
  [Guid]$AdapterGuid = [Guid]::Empty,
  [string]$AllowedMacs = '',
  [switch]$IsolatedConfirmed
)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$root = Join-Path $env:ProgramData 'ERGoSIGHT\kit-network'
$statePath = Join-Path $root 'state.json'
$engineDir = Join-Path $root 'engine'
$engine = Join-Path $engineDir 'OpenDHCPServer.exe'
$serviceName = 'OpenDHCPServer'
$ruleName = 'ERGoSIGHT Kit DHCP'
$recovery = '169.254.77.1'
$adminSid = New-Object Security.Principal.SecurityIdentifier 'S-1-5-32-544'

function Read-State {
  if (Test-Path -LiteralPath $statePath) { return Get-Content -Raw -LiteralPath $statePath | ConvertFrom-Json }
  return $null
}

function Protect-Directory([string]$Path) {
  if (Test-Path -LiteralPath $Path) {
    $item = Get-Item -LiteralPath $Path
    if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Network service directory must not be a link.' }
    $owner = (Get-Acl -LiteralPath $Path).GetOwner([Security.Principal.SecurityIdentifier]).Value
    if ($owner -notin @('S-1-5-18','S-1-5-32-544')) { throw 'Network service directory has an untrusted owner. Ask an administrator to inspect it.' }
  }
  $acl = New-Object Security.AccessControl.DirectorySecurity
  $acl.SetOwner($adminSid)
  $acl.SetAccessRuleProtection($true, $false)
  foreach ($sid in @('S-1-5-18','S-1-5-32-544')) {
    $identity = New-Object Security.Principal.SecurityIdentifier $sid
    $acl.AddAccessRule((New-Object Security.AccessControl.FileSystemAccessRule($identity,'FullControl','ContainerInherit,ObjectInherit','None','Allow')))
  }
  $users = New-Object Security.Principal.SecurityIdentifier 'S-1-5-32-545'
  $acl.AddAccessRule((New-Object Security.AccessControl.FileSystemAccessRule($users,'ReadAndExecute','ContainerInherit,ObjectInherit','None','Allow')))
  if (!(Test-Path -LiteralPath $Path)) { (New-Object IO.DirectoryInfo $Path).Create($acl) }
  else { Set-Acl -LiteralPath $Path -AclObject $acl }
}

function Save-State($State) {
  $temporary = Join-Path $root 'state.tmp'
  [IO.File]::WriteAllText($temporary, ($State | ConvertTo-Json -Depth 12), (New-Object Text.UTF8Encoding $false))
  Move-Item -LiteralPath $temporary -Destination $statePath -Force
}

function Ethernet-Adapters {
  return @(Get-NetAdapter -Physical | Where-Object { $_.InterfaceType -eq 6 } | ForEach-Object {
    $nic = $_
    [pscustomobject]@{
      guid = ([Guid]$nic.InterfaceGuid).ToString('D'); name = $nic.Name; description = $nic.InterfaceDescription
      status = [string]$nic.Status
      ipv4 = @(Get-NetIPAddress -InterfaceIndex $nic.ifIndex -AddressFamily IPv4 -ErrorAction SilentlyContinue | ForEach-Object { "$($_.IPAddress)/$($_.PrefixLength)" })
      gateway = [bool]@(Get-NetRoute -InterfaceIndex $nic.ifIndex -AddressFamily IPv4 -DestinationPrefix '0.0.0.0/0' -ErrorAction SilentlyContinue).Count
    }
  })
}

function Assert-OwnedService {
  $svc = Get-CimInstance Win32_Service -Filter "Name='$serviceName'"
  if ($svc -and $svc.PathName.Trim('"') -ne $engine) { throw 'Another Open DHCP Server installation exists. It will not be modified.' }
  return $svc
}

function Assert-OwnedTask {
  $task = Get-ScheduledTask -TaskName 'ERGoSIGHT Kit Network Guard' -ErrorAction SilentlyContinue
  if ($task -and (@($task.Actions).Count -ne 1 -or $task.Actions[0].Execute -ne "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe" -or $task.Actions[0].Arguments -ne ('-NoProfile -NonInteractive -ExecutionPolicy Bypass -File "' + (Join-Path $root 'kit-watch.ps1') + '"'))) {
    throw 'A different task uses the kit guard name. It will not be modified.'
  }
}

function New-KitConfiguration([string]$Address, [string[]]$Macs) {
  $ip = [Net.IPAddress]::Parse($Address)
  if ($ip.AddressFamily -ne [Net.Sockets.AddressFamily]::InterNetwork -or $Address -notmatch '\.1$') { throw 'Invalid kit server address.' }
  $prefix = $Address.Substring(0, $Address.Length - 1)
  $lines = @('[LISTEN_ON]',$Address,'[LOGGING]','LogLevel=Normal','[HTTP_INTERFACE]','HTTPServer=0.0.0.0','[GLOBAL_OPTIONS]','SubnetMask=255.255.255.0','AddressTime=3600','[RANGE_SET]',"DHCPRange=${prefix}100-${prefix}199")
  foreach ($mac in $Macs) { $lines += "FilterMacRange=$mac-$mac" }
  return $lines
}

function Status {
  $state = Read-State
  $svc = Get-Service -Name $serviceName -ErrorAction SilentlyContinue
  $nic = if ($state -and $state.adapter_guid) { Get-NetAdapter | Where-Object { ([Guid]$_.InterfaceGuid).ToString('D') -eq $state.adapter_guid } }
  return [ordered]@{
    available = [bool](Test-Path -LiteralPath (Join-Path $PSScriptRoot 'OpenDHCPServer.exe'))
    enabled = [bool]($state -and $state.enabled)
    requires_restore = [bool]($state -and $state.pending)
    allowed_macs = @(if ($state) { $state.allowed_macs })
    service_status = if ($svc) { [string]$svc.Status.ToString().ToLowerInvariant() } else { 'missing' }
    adapter_guid = if ($state) { $state.adapter_guid } else { $null }
    server_address = if ($state) { $state.server_address } else { $null }
    recovery_address = $recovery
    lease_start = if ($state) { $state.lease_start } else { $null }
    lease_end = if ($state) { $state.lease_end } else { $null }
    adapters = @(Ethernet-Adapters)
    error = if ($state -and $state.pending) { 'Previous kit setup did not finish. Restore the adapter before retrying.' } elseif ($state -and $state.enabled -and (!$nic -or $nic.Status -ne 'Up')) { 'Kit Ethernet adapter is disconnected.' } elseif ($state) { $state.error } else { $null }
  }
}

function Number([string]$Ip) {
  [uint64]$value = 0
  foreach ($byte in [Net.IPAddress]::Parse($Ip).GetAddressBytes()) { $value = $value * 256 + $byte }
  return $value
}

function Overlap([string]$First, [string]$Second) {
  $a = $First.Split('/'); $b = $Second.Split('/')
  $sizeA = [math]::Pow(2, 32 - [int]$a[1]); $sizeB = [math]::Pow(2, 32 - [int]$b[1])
  $startA = [math]::Floor((Number $a[0]) / $sizeA) * $sizeA
  $startB = [math]::Floor((Number $b[0]) / $sizeB) * $sizeB
  return $startA -le ($startB + $sizeB - 1) -and $startB -le ($startA + $sizeA - 1)
}

function Snapshot($Nic) {
  $ifc = Get-NetIPInterface -InterfaceIndex $Nic.ifIndex -AddressFamily IPv4
  $registry = Get-ItemProperty -LiteralPath "HKLM:\SYSTEM\CurrentControlSet\Services\Tcpip\Parameters\Interfaces\$($Nic.InterfaceGuid)"
  return [ordered]@{
    dhcp = [string]$ifc.Dhcp
    addresses = @(Get-NetIPAddress -InterfaceIndex $Nic.ifIndex -AddressFamily IPv4 | Where-Object { $_.PrefixOrigin -eq 'Manual' } | Select-Object IPAddress,PrefixLength)
    static_dns = @([string]$registry.NameServer -split '[,\s]+' | Where-Object { $_ })
  }
}

function Restore-Adapter($State) {
  $nic = Get-NetAdapter | Where-Object { ([Guid]$_.InterfaceGuid).ToString('D') -eq $State.adapter_guid }
  if (!$nic) { throw 'Original Ethernet adapter is absent. Reconnect it before restoring its configuration.' }
  foreach ($ip in @($State.server_address,$recovery)) {
    Get-NetIPAddress -InterfaceIndex $nic.ifIndex -AddressFamily IPv4 -IPAddress $ip -ErrorAction SilentlyContinue | Remove-NetIPAddress -Confirm:$false
  }
  if ($State.backup.dhcp -eq 'Enabled') {
    Set-NetIPInterface -InterfaceIndex $nic.ifIndex -AddressFamily IPv4 -Dhcp Enabled
  } else {
    Set-NetIPInterface -InterfaceIndex $nic.ifIndex -AddressFamily IPv4 -Dhcp Disabled
    foreach ($address in $State.backup.addresses) {
      if (!(Get-NetIPAddress -InterfaceIndex $nic.ifIndex -IPAddress $address.IPAddress -ErrorAction SilentlyContinue)) {
        New-NetIPAddress -InterfaceIndex $nic.ifIndex -IPAddress $address.IPAddress -PrefixLength $address.PrefixLength | Out-Null
      }
    }
  }
  if (@($State.backup.static_dns).Count) { Set-DnsClientServerAddress -InterfaceIndex $nic.ifIndex -ServerAddresses @($State.backup.static_dns) }
  else { Set-DnsClientServerAddress -InterfaceIndex $nic.ifIndex -ResetServerAddresses }
}

function Install-Engine {
  Assert-OwnedService | Out-Null
  Assert-OwnedTask
  $manifest = Get-Content -Raw -LiteralPath (Join-Path $PSScriptRoot 'engine-manifest.json') | ConvertFrom-Json
  $source = Join-Path $PSScriptRoot 'OpenDHCPServer.exe'
  $expectedFiles = @('OpenDHCPServer.exe','libgcc_s_seh-1.dll','libstdc++-6.dll','libwinpthread-1.dll')
  if (@($manifest.files).Count -ne 4 -or @($manifest.files.name | Select-Object -Unique).Count -ne 4) { throw 'Incomplete DHCP engine manifest.' }
  foreach ($file in $manifest.files) {
    if ($file.name -notin $expectedFiles) { throw 'Invalid engine manifest filename.' }
    if ((Get-FileHash -LiteralPath (Join-Path $PSScriptRoot $file.name) -Algorithm SHA256).Hash -ne $file.sha256) { throw 'DHCP engine checksum mismatch.' }
  }
  foreach ($folder in @((Join-Path $env:ProgramData 'ERGoSIGHT'),$root,$engineDir)) { Protect-Directory $folder }
  $svc = Get-Service -Name $serviceName -ErrorAction SilentlyContinue
  if ($svc -and $svc.Status -eq 'Running') { throw 'Stop the kit server before updating its engine.' }
  foreach ($file in $manifest.files) { Copy-Item -LiteralPath (Join-Path $PSScriptRoot $file.name) -Destination (Join-Path $engineDir $file.name) -Force }
  Protect-Directory (Join-Path $engineDir 'log')
  Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'kit-watch.ps1') -Destination (Join-Path $root 'kit-watch.ps1') -Force
  if (!$svc) {
    New-Service -Name $serviceName -BinaryPathName ('"' + $engine + '"') -DisplayName 'ERGoSIGHT Kit DHCP' -StartupType Manual | Out-Null
  }
}

function Disable-Kit {
  Assert-OwnedService | Out-Null
  Assert-OwnedTask
  $state = Read-State
  if (Get-ScheduledTask -TaskName 'ERGoSIGHT Kit Network Guard' -ErrorAction SilentlyContinue) {
    Stop-ScheduledTask -TaskName 'ERGoSIGHT Kit Network Guard'
    Unregister-ScheduledTask -TaskName 'ERGoSIGHT Kit Network Guard' -Confirm:$false
  }
  $svc = Get-Service -Name $serviceName -ErrorAction SilentlyContinue
  if ($svc) { Stop-Service -Name $serviceName; Set-Service -Name $serviceName -StartupType Manual }
  Remove-NetFirewallRule -DisplayName $ruleName -ErrorAction SilentlyContinue
  if ($state -and ($state.enabled -or $state.pending)) {
    Restore-Adapter $state
    $state.enabled = $false
    $state.pending = $false
    $state.error = $null
    Save-State $state
  }
}

function Enable-Kit {
  if (!$IsolatedConfirmed) { throw 'Confirm that this adapter connects only to an isolated camera switch.' }
  $macs = @($AllowedMacs.Split(',') | ForEach-Object { $_.Trim().ToUpperInvariant().Replace('-',':') } | Select-Object -Unique)
  if (!$macs.Count -or $macs.Count -gt 31 -or @($macs | Where-Object { $_ -notmatch '^([0-9A-F]{2}:){5}[0-9A-F]{2}$' -or $_ -eq '00:00:00:00:00:00' -or ([Convert]::ToInt32($_.Substring(0,2),16) -band 1) }).Count) {
    throw 'Supply between 1 and 31 valid unicast camera MAC addresses.'
  }
  $nic = Get-NetAdapter -Physical | Where-Object { $_.InterfaceType -eq 6 -and ([Guid]$_.InterfaceGuid) -eq $AdapterGuid }
  if (!$nic -or $nic.Status -ne 'Up') { throw 'Connect the selected physical Ethernet adapter to the isolated switch first.' }
  $previous = Read-State
  if ($previous -and ($previous.enabled -or $previous.pending)) {
    if ($previous.adapter_guid -ne $AdapterGuid.ToString('D')) { throw 'Disable the existing kit network before choosing another adapter.' }
    throw 'The kit network is already enabled. Disable it before changing the camera allowlist.'
  }
  if (@(Get-NetRoute -InterfaceIndex $nic.ifIndex -DestinationPrefix '0.0.0.0/0' -ErrorAction SilentlyContinue).Count) { throw 'This Ethernet adapter has a gateway. Do not run Kit DHCP on an office/router network.' }
  if (@(Get-NetUDPEndpoint -LocalPort 67 -ErrorAction SilentlyContinue).Count) { throw 'UDP 67 is in use. Disable ICS on the kit adapter or resolve the other DHCP service first.' }
  Install-Engine
  $subnets = @(Get-NetIPAddress -AddressFamily IPv4 | Where-Object {
    $index = $_.InterfaceIndex
    $index -ne $nic.ifIndex -and (Get-NetAdapter | Where-Object ifIndex -eq $index).Status -eq 'Up'
  } | ForEach-Object { "$($_.IPAddress)/$($_.PrefixLength)" })
  $routes = @(Get-NetRoute -AddressFamily IPv4 | Where-Object { $_.InterfaceIndex -ne $nic.ifIndex -and $_.DestinationPrefix -ne '0.0.0.0/0' -and $_.NextHop -ne '0.0.0.0' } | ForEach-Object { $_.DestinationPrefix })
  $prefix = $null
  foreach ($candidate in @('10.77.77','10.78.78','172.29.241','192.168.77')) {
    if (!@(@($subnets + $routes) | Where-Object { (Overlap "$candidate.0/24" $_) }).Count) { $prefix = $candidate; break }
  }
  if (!$prefix) { throw 'No conflict-free kit subnet is available. Ask an administrator to inspect VPN/LAN routes.' }
  if (@($subnets | Where-Object { Overlap '169.254.77.0/24' $_ }).Count) { throw 'Recovery subnet overlaps another active adapter. Disconnect that unused adapter first.' }
  $state = [ordered]@{ enabled=$false; pending=$true; adapter_guid=$AdapterGuid.ToString('D'); server_address="$prefix.1";
    lease_start="$prefix.100"; lease_end="$prefix.199"; allowed_macs=$macs; backup=(Snapshot $nic); error=$null }
  Save-State $state
  try {
    # Renew only the selected adapter: reject a live DHCP network before becoming a server.
    $probeStart = Get-Date
    Set-NetIPInterface -InterfaceIndex $nic.ifIndex -AddressFamily IPv4 -Dhcp Enabled
    $configuration = Get-CimInstance Win32_NetworkAdapterConfiguration -Filter "InterfaceIndex=$($nic.ifIndex)"
    try { Invoke-CimMethod -InputObject $configuration -MethodName RenewDHCPLease -OperationTimeoutSec 12 | Out-Null } catch { }
    $configuration = Get-CimInstance Win32_NetworkAdapterConfiguration -Filter "InterfaceIndex=$($nic.ifIndex)"
    if ($configuration.DHCPServer -and $configuration.DHCPLeaseObtained -and ([datetime]$configuration.DHCPLeaseObtained) -ge $probeStart.AddSeconds(-2)) {
      throw 'Another DHCP server answered on this Ethernet network. Disconnect all Direct-mode Pi/router connections before preparing Kit DHCP.'
    }
    Set-NetIPInterface -InterfaceIndex $nic.ifIndex -AddressFamily IPv4 -Dhcp Disabled
    Get-NetIPAddress -InterfaceIndex $nic.ifIndex -AddressFamily IPv4 -ErrorAction SilentlyContinue | Remove-NetIPAddress -Confirm:$false
    New-NetIPAddress -InterfaceIndex $nic.ifIndex -IPAddress $state.server_address -PrefixLength 24 | Out-Null
    New-NetIPAddress -InterfaceIndex $nic.ifIndex -IPAddress $recovery -PrefixLength 24 | Out-Null
    Set-DnsClientServerAddress -InterfaceIndex $nic.ifIndex -ResetServerAddresses
    # Generated options never advertise a router or DNS server; this is an offline LAN.
    $lines = New-KitConfiguration $state.server_address $macs
    [IO.File]::WriteAllLines((Join-Path $engineDir 'OpenDHCPServer.ini'), $lines, (New-Object Text.UTF8Encoding $false))
    Remove-NetFirewallRule -DisplayName $ruleName -ErrorAction SilentlyContinue
    New-NetFirewallRule -DisplayName $ruleName -Direction Inbound -Action Allow -Program $engine -Protocol UDP -LocalPort 67 -InterfaceAlias $nic.Name -Profile Any | Out-Null
    Set-Service -Name $serviceName -StartupType Manual
    Start-Service -Name $serviceName
    $svc = Get-CimInstance Win32_Service -Filter "Name='$serviceName'"
    $deadline = (Get-Date).AddSeconds(15)
    do {
      $bound = @(Get-NetUDPEndpoint -LocalPort 67 -ErrorAction SilentlyContinue | Where-Object { $_.OwningProcess -eq $svc.ProcessId }).Count
      if ($bound) { break }
      Start-Sleep -Milliseconds 500
    } while ((Get-Date) -lt $deadline)
    if (!$bound) { throw 'DHCP engine did not bind UDP 67; restoring the original adapter settings.' }
    $state.enabled = $true
    $state.pending = $false
    Save-State $state
    $watchArgs = '-NoProfile -NonInteractive -ExecutionPolicy Bypass -File "' + (Join-Path $root 'kit-watch.ps1') + '"'
    $taskAction = New-ScheduledTaskAction -Execute "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe" -Argument $watchArgs
    $settings = New-ScheduledTaskSettingsSet -ExecutionTimeLimit ([TimeSpan]::Zero) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
    Register-ScheduledTask -TaskName 'ERGoSIGHT Kit Network Guard' -Action $taskAction -Trigger (New-ScheduledTaskTrigger -AtStartup) -Settings $settings -User 'SYSTEM' -RunLevel Highest -Force | Out-Null
    Start-ScheduledTask -TaskName 'ERGoSIGHT Kit Network Guard'
  } catch {
    $failure = $_.Exception.Message
    Stop-Service -Name $serviceName -ErrorAction SilentlyContinue
    Set-Service -Name $serviceName -StartupType Manual
    Remove-NetFirewallRule -DisplayName $ruleName -ErrorAction SilentlyContinue
    $state.enabled = $false
    try { Restore-Adapter $state; $state.pending = $false } catch { $failure += ' Adapter restoration also failed; inspect the saved backup.' }
    $state.error = $failure
    Save-State $state
    throw $failure
  }
}

$mutex = $null
try {
  if ($Action -ne 'status') {
    $principal = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
    if (!$principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) { throw 'Administrator approval is required.' }
    $mutex = New-Object Threading.Mutex($false, 'Global\ERGoSIGHT-Kit-Network-Change')
    try { $acquired = $mutex.WaitOne(0) } catch [Threading.AbandonedMutexException] { $acquired = $true }
    if (!$acquired) { $mutex.Dispose(); $mutex = $null; throw 'Another administrator is changing the kit network.' }
  }
  switch ($Action) {
    'install' { Install-Engine }
    'enable' { Enable-Kit }
    'disable' { Disable-Kit }
    'uninstall' {
      $existing = Get-CimInstance Win32_Service -Filter "Name='$serviceName'"
      if ((Test-Path -LiteralPath $statePath) -or ($existing -and $existing.PathName.Trim('"') -eq $engine)) {
        Disable-Kit
        if ($existing) {
          & sc.exe delete $serviceName | Out-Null
          if ($LASTEXITCODE) { throw 'Could not remove the owned DHCP service.' }
        }
      }
    }
  }
  Status | ConvertTo-Json -Depth 10 -Compress
} catch {
  [Console]::Error.WriteLine($_.Exception.Message)
  exit 1
} finally {
  if ($mutex) { $mutex.ReleaseMutex(); $mutex.Dispose() }
}
