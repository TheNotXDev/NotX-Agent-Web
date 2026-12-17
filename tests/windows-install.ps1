# Run with PowerShell 7 on a clean x64 Windows test account.
# Never replace an existing app, program shortcut or uninstall registration.
param([Parameter(Mandatory=$true)][string]$Setup)
$ErrorActionPreference = 'Stop'
if (-not $IsWindows -or -not [Environment]::Is64BitOperatingSystem) {
  throw 'Requires x64 Windows'
}
$installer = (Resolve-Path -LiteralPath $Setup).Path
if ((Get-FileHash -LiteralPath $installer).Hash -ne (Get-Content -LiteralPath "$installer.sha256" -Raw).Split(' ')[0]) {
  throw 'Setup checksum mismatch'
}
$target = Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'Programs\NotX Agent Web'
$link = Join-Path ([Environment]::GetFolderPath('Programs')) 'NotX Agent Web.lnk'
$offline = Join-Path ([Environment]::GetFolderPath('Programs')) 'NotX Agent Web (Local only).lnk'
$key = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\NotXAgentWeb'
foreach ($path in @($target, $link, $offline, $key)) {
  if (Test-Path -LiteralPath $path) { throw 'A NotX installation already exists. Use a clean account.' }
}
$envBefore = $env:NOTX_HOME_DIR
$testRoot = Join-Path ([IO.Path]::GetTempPath()) ('notx setup ' + [guid]::NewGuid())
$null = New-Item -ItemType Directory -Path $testRoot
$env:NOTX_HOME_DIR = $testRoot
$marker = Join-Path $testRoot 'keep-me.txt'
Set-Content -LiteralPath $marker -Value 'keep profile data'
try {
  $result = Start-Process -FilePath $installer -ArgumentList '/S' -PassThru -Wait
  if ($result.ExitCode -ne 0) { throw "Setup failed with exit code $($result.ExitCode)" }
  $node = Join-Path $target 'runtime\node.exe'
  $uninstall = Join-Path $target 'Uninstall.exe'
  $shortcut = (New-Object -ComObject WScript.Shell).CreateShortcut($link)
  if ($shortcut.TargetPath -ne $node -or $shortcut.Arguments -ne ('"' + $target + '\server.mjs" --open')) {
    throw 'Start menu shortcut missing or incorrect'
  }
  $local = (New-Object -ComObject WScript.Shell).CreateShortcut($offline)
  if ($local.TargetPath -ne $node -or $local.Arguments -ne ('"' + $target + '\server.mjs" --open --local-only')) {
    throw 'Local only shortcut missing or incorrect'
  }
  if ((Get-ItemProperty -LiteralPath $key).InstallLocation -ne $target) { throw 'Registration missing' }
  if ((& $node --version) -ne 'v24.24.0') { throw 'Unexpected runtime version' }
  foreach ($file in @('package.json') + (Get-Content "$PSScriptRoot/../package.json" -Raw | ConvertFrom-Json).files) {
    $source = Get-FileHash -LiteralPath (Join-Path "$PSScriptRoot/.." $file)
    $installed = Get-FileHash -LiteralPath (Join-Path $target $file)
    if ($installed.Hash -ne $source.Hash) { throw "File mismatch for $file" }
  }
  & $node "$PSScriptRoot/platform.mjs" $target
  if ($LASTEXITCODE -ne 0) { throw 'Installed runtime failed' }
  $second = Start-Process -FilePath $installer -ArgumentList '/S' -PassThru -Wait
  if ($second.ExitCode -eq 0) { throw 'Setup should refuse to overwrite an existing installation' }
  $removed = Start-Process -FilePath $uninstall -ArgumentList '/S' -PassThru -Wait
  if ($removed.ExitCode -ne 0) { throw 'Uninstall failed' }
  foreach ($path in @($target, $link, $offline, $key)) {
    if (Test-Path -LiteralPath $path) { throw 'Installation left files or registration behind' }
  }
  if ((Get-Content -LiteralPath $marker) -ne 'keep profile data') { throw 'Profile changed' }
  Write-Host 'Windows setup, private localhost, shortcut, safe reinstall refusal and uninstall passed'
} finally {
  $env:NOTX_HOME_DIR = $envBefore
  Remove-Item -LiteralPath $testRoot -Recurse -Force
}
