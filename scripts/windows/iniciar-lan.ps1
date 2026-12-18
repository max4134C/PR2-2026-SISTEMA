$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\..')).Path
$configFile = Join-Path $repo 'config-lan.json'
$stateFile = Join-Path $repo 'data\lan-server.json'
if (-not (Test-Path -LiteralPath $configFile)) { throw 'Copia config-lan.example.json a config-lan.json y configura esta laptop.' }
$config = Get-Content -LiteralPath $configFile -Raw | ConvertFrom-Json
if ($config.role -notin @('primary', 'standby')) { throw 'role debe ser primary o standby.' }
if (-not $config.nodeName -or -not $config.bindAddress) { throw 'Faltan nodeName o bindAddress.' }
if ($config.writeToken.Length -lt 16 -or $config.replicationToken.Length -lt 16) { throw 'Usa dos tokens distintos de al menos 16 caracteres.' }
if ($config.writeToken -eq $config.replicationToken) { throw 'Los dos tokens deben ser diferentes.' }
if (-not $config.port) { $config.port = 3000 }
$listener = Get-NetTCPConnection -LocalPort $config.port -State Listen -ErrorAction SilentlyContinue
if ($listener) { throw "El puerto $($config.port) ya está ocupado." }

$nodeCommand = Get-Command node.exe -ErrorAction SilentlyContinue
$nodeExe = if ($nodeCommand) { $nodeCommand.Source } else {
    Join-Path $env:USERPROFILE '.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe'
}
if (-not (Test-Path -LiteralPath $nodeExe)) { throw 'Se necesita Node.js 24.' }

$settings = @{
    DATABASE_URL = ''
    LAN_HOST = [string]$config.bindAddress
    PORT = [string]$config.port
    NODE_NAME = [string]$config.nodeName
    NODE_ROLE = [string]$config.role
    VIRTUAL_HOST = [string]$config.virtualAddress
    PEER_URL = [string]$config.peerUrl
    DEMO_WRITE_TOKEN = [string]$config.writeToken
    REPLICATION_TOKEN = [string]$config.replicationToken
}
$previous = @{}
foreach ($key in $settings.Keys) {
    $previous[$key] = [Environment]::GetEnvironmentVariable($key, 'Process')
    [Environment]::SetEnvironmentVariable($key, $settings[$key], 'Process')
}
try {
    $serverFile = Join-Path $repo 'src\server.js'
    $process = Start-Process -FilePath $nodeExe -ArgumentList ('"' + $serverFile + '"') -WorkingDirectory $repo -WindowStyle Hidden -PassThru
} finally {
    foreach ($key in $previous.Keys) { [Environment]::SetEnvironmentVariable($key, $previous[$key], 'Process') }
}

try {
    $ready = $false
    $address = "http://$($config.bindAddress):$($config.port)"
    for ($attempt = 0; $attempt -lt 20; $attempt++) {
        Start-Sleep -Milliseconds 250
        try {
            $health = Invoke-RestMethod -Uri "$address/health/ready" -TimeoutSec 1
            if ($health.status -eq 'ready' -and $health.node -eq $config.nodeName) { $ready = $true; break }
        } catch { }
    }
    if (-not $ready) { throw 'El nodo LAN no respondió. Revisa IP y puerto.' }
    if ($config.role -eq 'primary' -and $config.virtualAddress) {
        $virtualAddress = "http://$($config.virtualAddress):$($config.port)"
        $virtualHealth = Invoke-RestMethod -Uri "$virtualAddress/health/ready" -TimeoutSec 2
        if ($virtualHealth.status -ne 'ready' -or $virtualHealth.node -ne $config.nodeName) {
            throw 'La URL compartida no respondió correctamente.'
        }
    }
    New-Item -ItemType Directory -Force -Path (Split-Path -Parent $stateFile) | Out-Null
    @{ pid = $process.Id; startTicks = $process.StartTime.ToUniversalTime().Ticks } | ConvertTo-Json | Set-Content -LiteralPath $stateFile -Encoding utf8
    Write-Output "Nodo listo en $address"
    if ($config.role -eq 'primary' -and $config.virtualAddress) { Write-Output "URL compartida: http://$($config.virtualAddress):$($config.port)" }
} catch {
    Stop-Process -Id $process.Id -Force -ErrorAction SilentlyContinue
    throw
}
