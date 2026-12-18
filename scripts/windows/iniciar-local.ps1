$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\..')).Path
$server = Join-Path $repo 'src\server.js'
$state = Join-Path $repo 'data\local-server.json'

$nodeCommand = Get-Command node.exe -ErrorAction SilentlyContinue
$nodeExe = if ($nodeCommand) { $nodeCommand.Source } else {
    Join-Path $env:USERPROFILE '.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe'
}
if (-not (Test-Path -LiteralPath $nodeExe)) { throw 'Se necesita Node.js 24 para iniciar el sistema.' }

$listener = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue
if ($listener) { throw 'El puerto 3000 ya está ocupado. Comprueba si el sistema está abierto.' }

$oldDatabaseUrl = $env:DATABASE_URL
$env:DATABASE_URL = ''
try {
    $process = Start-Process -FilePath $nodeExe -ArgumentList ('"' + $server + '"') -WorkingDirectory $repo -WindowStyle Hidden -PassThru
} finally {
    $env:DATABASE_URL = $oldDatabaseUrl
}

try {
    $ready = $false
    for ($attempt = 0; $attempt -lt 20; $attempt++) {
        Start-Sleep -Milliseconds 250
        try {
            $health = Invoke-RestMethod -Uri 'http://127.0.0.1:3000/health/ready' -TimeoutSec 1
            if ($health.status -eq 'ready' -and $health.node -eq 'esta-laptop') { $ready = $true; break }
        } catch { }
    }
    if (-not $ready) { throw 'El sistema no respondió después de iniciarlo.' }
    New-Item -ItemType Directory -Force -Path (Split-Path -Parent $state) | Out-Null
    @{ pid = $process.Id; startTicks = $process.StartTime.ToUniversalTime().Ticks } | ConvertTo-Json | Set-Content -LiteralPath $state -Encoding utf8
    Write-Output 'Sistema listo en http://127.0.0.1:3000/'
} catch {
    Stop-Process -Id $process.Id -Force -ErrorAction SilentlyContinue
    throw
}
