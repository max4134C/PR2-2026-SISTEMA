$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\..')).Path
$stateFile = Join-Path $repo 'data\lan-server.json'
if (-not (Test-Path -LiteralPath $stateFile)) { throw 'No hay un nodo LAN registrado por iniciar-lan.ps1.' }
$record = Get-Content -LiteralPath $stateFile -Raw | ConvertFrom-Json
$process = Get-Process -Id $record.pid -ErrorAction SilentlyContinue
if (-not $process) { Remove-Item -LiteralPath $stateFile; Write-Output 'El nodo ya estaba detenido.'; return }
if ([string]$process.StartTime.ToUniversalTime().Ticks -ne [string]$record.startTicks) {
    throw 'El PID pertenece a otro proceso. No se detuvo nada.'
}
Stop-Process -Id $record.pid
Remove-Item -LiteralPath $stateFile
Write-Output 'Nodo LAN detenido.'
