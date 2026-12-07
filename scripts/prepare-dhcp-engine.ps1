param(
    [switch]$VerifyOnly,
    [switch]$DownloadMissing,
    [string]$Python = 'python'
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$vendor = Join-Path (Split-Path -Parent $PSScriptRoot) 'vendor\dhcp'
$manifest = Get-Content -LiteralPath (Join-Path $vendor 'provenance.json') -Raw | ConvertFrom-Json

# This script only handles files. Never invoke the installer, engine or SCM here.
foreach ($archive in $manifest.archives) {
    $path = Join-Path $vendor $archive.path
    if (-not (Test-Path -LiteralPath $path -PathType Leaf)) {
        if ($VerifyOnly -or -not $DownloadMissing) {
            throw "Missing $path. Restore the source distribution or use -DownloadMissing."
        }
        $partial = "$path.partial"
        try {
            New-Item -ItemType Directory -Force (Split-Path -Parent $path) | Out-Null
            Invoke-WebRequest -UseBasicParsing -Uri $archive.downloadUrl -OutFile $partial
            if ((Get-FileHash -LiteralPath $partial -Algorithm SHA256).Hash -ne $archive.sha256) {
                throw "Download SHA256 mismatch for $($archive.path); not an approved archive."
            }
            Move-Item -LiteralPath $partial -Destination $path
        }
        finally {
            if (Test-Path -LiteralPath $partial) { Remove-Item -LiteralPath $partial }
        }
    }
    if ((Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash -ne $archive.sha256) {
        throw "SHA256 mismatch for $($archive.path). Refusing extraction."
    }
}

if (-not $VerifyOnly) {
    & $Python (Join-Path $vendor 'extract-upstream.py')
    if ($LASTEXITCODE -ne 0) { throw 'Pinned installer extraction failed.' }
    Expand-Archive -LiteralPath (Join-Path $vendor 'upstream\OpenDHCPServerSourceV2.01.zip') `
        -DestinationPath (Join-Path $vendor 'source') -Force
}

& $Python (Join-Path $vendor 'verify-package.py')
if ($LASTEXITCODE -ne 0) { throw 'DHCP package verification failed.' }
Write-Host 'Verified Open DHCP Server 2.01 x64. No engine or installer was executed.'
Write-Warning 'Stock engine can NAK unknown MACs. Strict silence requires a pre-engine packet guard. See vendor/dhcp/README.md.'
