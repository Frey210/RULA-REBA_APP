$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
& (Join-Path $PSScriptRoot 'prepare-dhcp-engine.ps1') -VerifyOnly
if ($LASTEXITCODE) { throw 'DHCP vendor verification failed.' }
$vendor = Join-Path $repo 'vendor\dhcp'
$destination = Join-Path $repo 'dist\kit-network'
New-Item -ItemType Directory -Force $destination | Out-Null
$manifest = Get-Content -Raw (Join-Path $vendor 'provenance.json') | ConvertFrom-Json
$files = @($manifest.files | Where-Object path -like 'engine/*' | ForEach-Object {
  Copy-Item -LiteralPath (Join-Path $vendor $_.path) -Destination $destination -Force
  @{ name = Split-Path -Leaf $_.path; sha256 = $_.sha256 }
})
@{ files = $files } | ConvertTo-Json -Depth 5 | Set-Content -Encoding ASCII (Join-Path $destination 'engine-manifest.json')
Copy-Item -LiteralPath (Join-Path $repo 'desktop\network\kit-network.ps1'),(Join-Path $repo 'desktop\network\kit-watch.ps1') -Destination $destination -Force
foreach ($name in @('LICENSE.txt','SOURCE-NOTICE.md','README.md','provenance.json','extract-upstream.py','verify-package.py','licenses','source')) {
  Copy-Item -LiteralPath (Join-Path $vendor $name) -Destination $destination -Recurse -Force
}
$archives = Join-Path $destination 'upstream'
New-Item -ItemType Directory -Force $archives | Out-Null
# Supply actual corresponding runtime sources with the installed binaries, not a link-only offer.
foreach ($name in @('OpenDHCPServerSourceV2.01.zip','src-8.1.0-release-rt_v6-rev0.tar.7z','mingw-build-info.txt','README.txt','OpenDHCPServerManual.pdf','OpenDHCPServer.ini')) {
  Copy-Item -LiteralPath (Join-Path $vendor "upstream\$name") -Destination $archives -Force
}
Write-Host "Staged kit helper, runtime, licenses and corresponding source at $destination"
