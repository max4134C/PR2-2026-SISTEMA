param([Parameter(Mandatory = $true)][ValidateSet('10.77.77.20', '127.0.0.1')][string]$Address)

$ErrorActionPreference = 'Stop'
$principal = [Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()
if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) { throw 'Ejecuta PowerShell como administrador.' }
$hostsFile = Join-Path $env:SystemRoot 'System32\drivers\etc\hosts'
$repo = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\..')).Path
$backupFile = Join-Path $repo 'data\hosts.before-url.txt'
$lines = [IO.File]::ReadAllLines($hostsFile)
$existingEntries = @($lines | Where-Object { $_ -match '^\s*[^#\s]+\s+sistema\.test\s*(?:#.*)?$' })
if ($existingEntries.Count -gt 1) { throw 'Hay varias entradas sistema.test en hosts; revísalas manualmente.' }
if ($existingEntries.Count -eq 0) {
    if ($lines -match '(^|\s)sistema\.test(\s|$)') { throw 'La entrada sistema.test tiene otro formato; revísala manualmente.' }
    $lines += "$Address sistema.test"
} else {
    $lines = @($lines | ForEach-Object { if ($_ -eq $existingEntries[0]) { "$Address sistema.test" } else { $_ } })
}
New-Item -ItemType Directory -Force -Path (Split-Path -Parent $backupFile) | Out-Null
if (-not (Test-Path -LiteralPath $backupFile)) { Copy-Item -LiteralPath $hostsFile -Destination $backupFile }
[IO.File]::WriteAllLines($hostsFile, $lines, [Text.UTF8Encoding]::new($false))
& ipconfig /flushdns | Out-Null
Write-Output "sistema.test apunta a $Address en esta laptop."
