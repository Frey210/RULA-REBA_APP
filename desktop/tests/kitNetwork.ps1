$ErrorActionPreference = 'Stop'
$helper = Join-Path $PSScriptRoot '..\network\kit-network.ps1'
$helperDirectory = Split-Path -Parent $helper
$tokens = $null; $errors = $null
$ast = [Management.Automation.Language.Parser]::ParseFile($helper, [ref]$tokens, [ref]$errors)
if ($errors.Count) { throw ($errors | Out-String) }
# Load function definitions only: this test cannot run the privileged dispatcher.
foreach ($function in $ast.FindAll({ param($node) $node -is [Management.Automation.Language.FunctionDefinitionAst] }, $false)) {
  Invoke-Expression $function.Extent.Text.Replace('$PSScriptRoot', '$helperDirectory')
}
function Assert($Condition, $Message) { if (!$Condition) { throw $Message } }
Assert (Overlap '10.77.77.0/24' '10.0.0.0/8') 'CIDR overlap missed'
Assert (!(Overlap '10.77.77.0/24' '10.78.78.0/24')) 'Disjoint subnets overlap'
Assert (Overlap '169.254.77.0/24' '169.254.0.0/16') 'Link-local conflict missed'
$ini = New-KitConfiguration '10.77.77.1' @('DC:A6:32:11:22:33','DC:A6:32:11:22:34')
Assert ($ini[1] -eq '10.77.77.1') 'Engine must bind exactly the kit IP'
Assert ($ini -contains 'HTTPServer=0.0.0.0') 'HTTP must be disabled explicitly'
Assert ($ini -contains 'DHCPRange=10.77.77.100-10.77.77.199') 'Incorrect pool'
Assert (@($ini | Where-Object { $_ -match '^(Router|DomainServer|3|6)=' }).Count -eq 0) 'Gateway/DNS advertised'
Assert (@($ini | Where-Object { $_ -like 'FilterMacRange=*' }).Count -eq 2) 'Missing exact MAC filters'
# Verify guards reject before installation or any adapter mutation.
function Install-Engine { throw 'TEST: installation must not be reached' }
function Read-State { return $null }
function Get-NetAdapter { return [pscustomobject]@{ InterfaceType=6; InterfaceGuid=[Guid]'af6db870-9387-4ada-b2c4-316d08cf0481'; ifIndex=4; Status='Up' } }
function Get-NetRoute { return @() }
function Get-NetUDPEndpoint { return @([pscustomobject]@{ LocalPort=67 }) }
$AdapterGuid=[Guid]'af6db870-9387-4ada-b2c4-316d08cf0481'; $AllowedMacs='dc:a6:32:11:22:33'; $IsolatedConfirmed=$false
try { Enable-Kit; throw 'Missing isolation accepted' } catch { Assert ($_.Exception.Message -like 'Confirm*') 'Incorrect isolation guard' }
$IsolatedConfirmed=$true; $AllowedMacs='ff:ff:ff:ff:ff:ff'
try { Enable-Kit; throw 'Multicast MAC accepted' } catch { Assert ($_.Exception.Message -like 'Supply*') 'Incorrect MAC guard' }
$AllowedMacs='dc:a6:32:11:22:33'
try { Enable-Kit; throw 'Occupied DHCP port accepted' } catch { Assert ($_.Exception.Message -like 'UDP 67*') 'Incorrect occupied port guard' }
Write-Host 'Kit PowerShell parser, CIDR, INI and pre-mutation guards passed. No network changes.'
$identity = New-Object Security.Principal.SecurityIdentifier 'S-1-5-32-545'
$rule = New-Object Security.AccessControl.FileSystemAccessRule($identity,'ReadAndExecute','ContainerInherit,ObjectInherit','None','Allow')
Assert ($rule.IdentityReference.Value -eq 'S-1-5-32-545') 'ACL rule must use language-independent SID'
$calls = [Collections.Generic.List[object]]::new()
function Get-NetIPAddress { [CmdletBinding()] param($InterfaceIndex,$AddressFamily,$IPAddress) return @() }
function Remove-NetIPAddress { param($Confirm) }
function Set-NetIPInterface { param($InterfaceIndex,$AddressFamily,$Dhcp) $calls.Add(@($InterfaceIndex,'dhcp',$Dhcp)) }
function New-NetIPAddress { param($InterfaceIndex,$IPAddress,$PrefixLength) $calls.Add(@($InterfaceIndex,'address',$IPAddress)) }
function Set-DnsClientServerAddress { param($InterfaceIndex,$ServerAddresses,[switch]$ResetServerAddresses) $calls.Add(@($InterfaceIndex,'dns',$ServerAddresses)) }
$recovery='169.254.77.1'
$state=@{ adapter_guid='af6db870-9387-4ada-b2c4-316d08cf0481'; server_address='10.77.77.1'; backup=@{dhcp='Disabled';addresses=@(@{IPAddress='192.168.80.20';PrefixLength=24});static_dns=@('192.168.80.1')} }
Restore-Adapter $state
Assert (@($calls | Where-Object { $_[0] -ne 4 }).Count -eq 0) 'Restoration touched a different adapter'
Assert (@($calls | Where-Object { $_[1] -eq 'address' -and $_[2] -eq '192.168.80.20' }).Count -eq 1) 'Original manual address not restored'
$calls.Clear(); $state.backup.dhcp='Enabled'; $state.backup.static_dns=@()
Restore-Adapter $state
Assert (@($calls | Where-Object { $_[1] -eq 'address' }).Count -eq 0) 'DHCP restore invented manual addresses'
Assert (@($calls | Where-Object { $_[1] -eq 'dhcp' -and $_[2] -eq 'Enabled' }).Count -eq 1) 'DHCP was not restored'
function Get-Service { param($Name,$ErrorAction) return $null }
function Ethernet-Adapters { return @() }
$result = Status
Assert ($result.allowed_macs -is [Array] -and $result.allowed_macs.Count -eq 0) 'Empty MAC inventory must serialize as an array'
Write-Host 'SID, adapter restoration and empty inventory checks passed. All adapter commands mocked.'
