param(
    [string]$InputDirectory = (Join-Path $PSScriptRoot 'i'),
    [string]$CwebpPath = 'cwebp.exe'
)

$ErrorActionPreference = 'Stop'

if (-not (Test-Path -LiteralPath $InputDirectory -PathType Container)) {
    throw "Input directory does not exist: $InputDirectory"
}

$converter = Get-Command -Name $CwebpPath -CommandType Application -ErrorAction Stop
$pngFiles = @(Get-ChildItem -LiteralPath $InputDirectory -Filter '*.png' -File -Recurse | Sort-Object FullName)

foreach ($png in $pngFiles) {
    $output = [System.IO.Path]::ChangeExtension($png.FullName, '.webp')
    if (Test-Path -LiteralPath $output) {
        throw "Output already exists; refusing to overwrite it: $output"
    }
}

foreach ($png in $pngFiles) {
    $output = [System.IO.Path]::ChangeExtension($png.FullName, '.webp')
    & $converter.Source '-lossless' $png.FullName '-o' $output
    if ($LASTEXITCODE -ne 0) {
        throw "cwebp failed for $($png.FullName) (exit $LASTEXITCODE)"
    }
    if (-not (Test-Path -LiteralPath $output -PathType Leaf)) {
        throw "Expected output was not created: $output"
    }

    Remove-Item -LiteralPath $png.FullName -Force
    if (Test-Path -LiteralPath $png.FullName) {
        throw "Source was not removed: $($png.FullName)"
    }

    Write-Output "Converted and removed: $($png.FullName)"
}

if ($pngFiles.Count -eq 0) {
    Write-Output "No PNG files found in $InputDirectory"
}