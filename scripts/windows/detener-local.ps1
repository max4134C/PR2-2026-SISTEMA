$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\..')).Path
$state = Join-Path $repo 'data\local-server.json'
if (-not (Test-Path -LiteralPath $state)) { throw 'No hay un proceso local registrado por iniciar-local.ps1.' }
$record = Get-Content -LiteralPath $state -Raw | ConvertFrom-Json
$process = Get-Process -Id $record.pid -ErrorAction SilentlyContinue
if (-not $process) { Remove-Item -LiteralPath $state; Write-Output 'El sistema ya estaba detenido.'; return }
if ([string]$process.StartTime.ToUniversalTime().Ticks -ne [string]$record.startTicks) {
    throw 'El PID pertenece a otro proceso. No se detuvo nada.'
}
Stop-Process -Id $record.pid
Remove-Item -LiteralPath $state
Write-Output 'Sistema local detenido.'
