# Check the final installers and their installed first-party payloads.
[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$NsisInstaller,
    [Parameter(Mandatory)][string]$MsiInstaller,
    [Parameter(Mandatory)][string]$NsisAppDirectory,
    [Parameter(Mandatory)][string]$MsiAppDirectory,
    [Parameter(Mandatory)][string]$PublishedRepairScript,
    [Parameter(Mandatory)][ValidateNotNullOrEmpty()][string]$PublisherSubject
)

$ErrorActionPreference = 'Stop'
$desktop = 'A.I.Live Chat Pro.exe'
$kernel = 'resources/oclive-kernel-server.exe'
$repair = 'resources/support/Repair-AILiveChatPro.ps1'
$files = [ordered]@{
    'NSIS installer' = $NsisInstaller
    'NSIS desktop' = Join-Path $NsisAppDirectory $desktop
    'NSIS kernel' = Join-Path $NsisAppDirectory $kernel
    'NSIS uninstaller' = Join-Path $NsisAppDirectory 'uninstall.exe'
    'NSIS repair script' = Join-Path $NsisAppDirectory $repair
    'MSI installer' = $MsiInstaller
    'MSI desktop' = Join-Path $MsiAppDirectory $desktop
    'MSI kernel' = Join-Path $MsiAppDirectory $kernel
    'MSI repair script' = Join-Path $MsiAppDirectory $repair
    'Published repair script' = $PublishedRepairScript
}

$results = foreach ($name in $files.Keys) {
    $file = Get-Item -LiteralPath $files[$name] -ErrorAction SilentlyContinue
    if ($null -eq $file -or $file.PSIsContainer) {
        [pscustomobject]@{ artifact = $name; path = $files[$name]; status = 'Missing'; valid = $false }
        continue
    }

    $signature = Get-AuthenticodeSignature -LiteralPath $file.FullName
    $publisherMatches = $signature.SignerCertificate.Subject -eq $PublisherSubject
    [pscustomobject]@{
        artifact = $name
        path = $file.FullName
        sha256 = (Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash
        status = $signature.Status.ToString()
        signatureType = $signature.SignatureType.ToString()
        signer = $signature.SignerCertificate.Subject
        signerThumbprint = $signature.SignerCertificate.Thumbprint
        timestamped = $null -ne $signature.TimeStamperCertificate
        publisherMatches = $publisherMatches
        valid = $signature.Status -eq 'Valid' -and $signature.SignatureType -eq 'Authenticode' -and $publisherMatches
    }
}

$failed = @($results | Where-Object { -not $_.valid })
[pscustomobject]@{
    passed = $failed.Count -eq 0
    expectedPublisher = $PublisherSubject
    artifacts = @($results)
} | ConvertTo-Json -Depth 4
if ($failed.Count -gt 0) { exit 1 }
exit 0
