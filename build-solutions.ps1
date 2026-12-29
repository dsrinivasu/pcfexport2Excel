[CmdletBinding()]
param(
    [string]$SolutionVersion = ""
)

$ErrorActionPreference = "Stop"
$repoRoot = $PSScriptRoot
$exportExcelRoot = Join-Path $repoRoot "exportexcel"
$solutionRoot = Join-Path $repoRoot "solution"
$manifestPath = Join-Path $exportExcelRoot "excelexport\ControlManifest.Input.xml"
$solutionXmlPath = Join-Path $solutionRoot "Other\Solution.xml"
$solutionProjectPath = Join-Path $solutionRoot "solution.cdsproj"
$releaseRoot = Join-Path $solutionRoot "bin\Release"
$temporarySolutionZip = Join-Path $releaseRoot "solution.zip"
$managedSolutionZip = Join-Path $releaseRoot "pacpcfexcelexport-managed.zip"
$unmanagedSolutionZip = Join-Path $releaseRoot "pacpcfexcelexport-unmanaged.zip"

foreach ($path in @($manifestPath, $solutionXmlPath, $solutionProjectPath, $exportExcelRoot)) {
    if (-not (Test-Path $path)) {
        throw "Required path not found: $path"
    }
}

function Get-IncrementedVersion {
    param(
        [Parameter(Mandatory = $true)]
        [string]$CurrentVersion,

        [Parameter(Mandatory = $true)]
        [int]$PartCount
    )

    $parts = $CurrentVersion.Split(".")
    if ($parts.Count -gt $PartCount) {
        throw "Version '$CurrentVersion' has more than $PartCount parts."
    }

    $numericParts = @()
    foreach ($part in $parts) {
        if ($part -notmatch '^\d+$') {
            throw "Version '$CurrentVersion' contains a non-numeric part."
        }
        $numericParts += [int]$part
    }

    while ($numericParts.Count -lt $PartCount) {
        $numericParts += 0
    }

    $numericParts[$numericParts.Count - 1]++
    return ($numericParts -join ".")
}

function Set-Text {
    param(
        [Parameter(Mandatory = $true)]
        [string]$Path,

        [Parameter(Mandatory = $true)]
        [string]$Value
    )

    [System.IO.File]::WriteAllText($Path, $Value, (New-Object System.Text.UTF8Encoding($false)))
}

function Invoke-CheckedCommand {
    param(
        [Parameter(Mandatory = $true)]
        [scriptblock]$Command,

        [Parameter(Mandatory = $true)]
        [string]$Description
    )

    & $Command
    if ($LASTEXITCODE -ne 0) {
        throw "$Description failed with exit code $LASTEXITCODE."
    }
}

$manifestText = [System.IO.File]::ReadAllText($manifestPath)
$manifestVersionMatch = [regex]::Match($manifestText, '<control namespace="([^"]+)" constructor="excelexport" version="([^"]+)"')
if (-not $manifestVersionMatch.Success) {
    throw "Could not find the control namespace/version in $manifestPath."
}

$currentControlNamespace = $manifestVersionMatch.Groups[1].Value
$currentControlVersion = $manifestVersionMatch.Groups[2].Value
$nextControlVersion = Get-IncrementedVersion -CurrentVersion $currentControlVersion -PartCount 3
$manifestText = [regex]::Replace(
    $manifestText,
    '<control namespace="[^"]+" constructor="excelexport" version="[^"]+"',
    "<control namespace=`"$currentControlNamespace`" constructor=`"excelexport`" version=`"$nextControlVersion`""
)
Set-Text -Path $manifestPath -Value $manifestText

$solutionXmlText = [System.IO.File]::ReadAllText($solutionXmlPath)
$solutionVersionMatch = [regex]::Match($solutionXmlText, '<Version>([^<]+)</Version>')
if (-not $solutionVersionMatch.Success) {
    throw "Could not find the solution version in $solutionXmlPath."
}

$currentSolutionVersion = $solutionVersionMatch.Groups[1].Value
if ($SolutionVersion) {
    if ($SolutionVersion -notmatch '^\d+\.\d+\.\d+\.\d+$') {
        throw "Explicit solution version must use four numeric parts. Example: 1.2.3.4"
    }
    $explicitVersion = [version]$SolutionVersion
    $existingVersion = [version]$currentSolutionVersion
    if ($explicitVersion -le $existingVersion) {
        throw "Explicit solution version '$SolutionVersion' must be greater than current version '$currentSolutionVersion'."
    }
    $nextSolutionVersion = $SolutionVersion
}
else {
    $nextSolutionVersion = Get-IncrementedVersion -CurrentVersion $currentSolutionVersion -PartCount 4
}

$solutionXmlText = [regex]::Replace(
    $solutionXmlText,
    '<Version>[^<]+</Version>',
    "<Version>$nextSolutionVersion</Version>",
    1
)

Set-Text -Path $solutionXmlPath -Value $solutionXmlText

Write-Host "Control version: $currentControlVersion -> $nextControlVersion"
Write-Host "Solution version: $currentSolutionVersion -> $nextSolutionVersion"

$env:NODE_OPTIONS = "--openssl-legacy-provider"
Push-Location $exportExcelRoot
try {
    Invoke-CheckedCommand -Description "PCF control build" -Command {
        & npm.cmd run build
    }
}
finally {
    Pop-Location
}

if (-not (Test-Path $releaseRoot)) {
    New-Item -ItemType Directory -Path $releaseRoot | Out-Null
}

Push-Location $solutionRoot
try {
    Invoke-CheckedCommand -Description "Managed solution build" -Command {
        & dotnet build $solutionProjectPath -c Release /p:SolutionPackageType=Managed
    }
    Copy-Item -LiteralPath $temporarySolutionZip -Destination $managedSolutionZip -Force

    Invoke-CheckedCommand -Description "Unmanaged solution build" -Command {
        & dotnet build $solutionProjectPath -c Release /p:SolutionPackageType=Unmanaged
    }
    Copy-Item -LiteralPath $temporarySolutionZip -Destination $unmanagedSolutionZip -Force
}
finally {
    Pop-Location
}

Write-Host ""
Write-Host "Managed solution:   $managedSolutionZip"
Write-Host "Unmanaged solution: $unmanagedSolutionZip"
