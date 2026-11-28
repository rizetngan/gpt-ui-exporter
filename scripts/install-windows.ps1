$ErrorActionPreference = 'Stop'

$repository = 'rizetngan/gpt-ui-exporter'
$installRoot = Join-Path $env:LOCALAPPDATA 'GPT UI Exporter'
$headers = @{ 'User-Agent' = 'GPT-UI-Exporter-Installer' }

Write-Host ''
Write-Host 'GPT UI Exporter — Windows installer' -ForegroundColor Cyan
Write-Host 'Fetching the latest release...'

$release = Invoke-RestMethod -Uri "https://api.github.com/repos/$repository/releases/latest" -Headers $headers
$asset = $release.assets | Where-Object { $_.name -like 'gpt-ui-exporter-*-chrome.zip' } | Select-Object -First 1

if (-not $asset) {
  throw 'The latest GitHub release does not contain a Chrome ZIP package.'
}

$zipPath = Join-Path $env:TEMP $asset.name
Write-Host "Downloading $($asset.name)..."
Invoke-WebRequest -Uri $asset.browser_download_url -OutFile $zipPath -Headers $headers

$checksumAsset = $release.assets | Where-Object { $_.name -eq 'SHA256SUMS.txt' } | Select-Object -First 1
if ($checksumAsset) {
  $checksumPath = Join-Path $env:TEMP 'GPT-UI-Exporter-SHA256SUMS.txt'
  Invoke-WebRequest -Uri $checksumAsset.browser_download_url -OutFile $checksumPath -Headers $headers
  $checksumLine = Get-Content $checksumPath | Where-Object { $_ -match ([regex]::Escape($asset.name) + '$') } | Select-Object -First 1
  if (-not $checksumLine) {
    throw "No SHA-256 entry found for $($asset.name)."
  }
  $expectedHash = ($checksumLine -split '\s+')[0].ToLowerInvariant()
  $actualHash = (Get-FileHash -LiteralPath $zipPath -Algorithm SHA256).Hash.ToLowerInvariant()
  if ($actualHash -ne $expectedHash) {
    throw 'SHA-256 verification failed. The downloaded package was not installed.'
  }
  Write-Host 'SHA-256 verified.' -ForegroundColor Green
} else {
  Write-Warning 'This release has no checksum file; continuing without checksum verification.'
}

New-Item -ItemType Directory -Path $installRoot -Force | Out-Null
Write-Host "Extracting to $installRoot..."
Expand-Archive -LiteralPath $zipPath -DestinationPath $installRoot -Force

$manifestPath = Join-Path $installRoot 'manifest.json'
if (-not (Test-Path $manifestPath)) {
  throw "manifest.json was not found in $installRoot. The package may be invalid."
}

$manifest = Get-Content $manifestPath -Raw | ConvertFrom-Json
Write-Host ''
Write-Host "Downloaded: $($manifest.name) $($manifest.version)" -ForegroundColor Green
Write-Host "Extension folder: $installRoot"

$chromeCandidates = @(
  (Join-Path $env:ProgramFiles 'Google\Chrome\Application\chrome.exe'),
  (Join-Path $env:LOCALAPPDATA 'Google\Chrome\Application\chrome.exe')
) | Where-Object { $_ -and (Test-Path $_) }

if ($chromeCandidates.Count -gt 0) {
  Start-Process -FilePath $chromeCandidates[0] -ArgumentList 'chrome://extensions'
} else {
  Write-Host 'Open chrome://extensions in Google Chrome to finish installation.'
}

Write-Host ''
Write-Host 'Finish in Chrome:' -ForegroundColor Cyan
Write-Host '1. Turn on Developer mode.'
Write-Host '2. Click Load unpacked.'
Write-Host "3. Select: $installRoot"
Write-Host '4. Pin GPT UI Exporter to the toolbar, then refresh any open ChatGPT tab.'
Write-Host ''
Write-Host 'For an update, run this script again and click Reload on the existing extension card.'
