param([switch]$AIsOff)

$ErrorActionPreference = 'Stop'
if (-not $AIsOff) { throw 'Apaga o desconecta A antes de ejecutar: .\scripts\conmutar-b.ps1 -AIsOff' }
$principal = [Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()
if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) { throw 'Ejecuta PowerShell como administrador.' }

$repo = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..\..')).Path
$configFile = Join-Path $repo 'config-lan.json'
$backupFile = Join-Path $repo 'data\config-lan.before-failover.json'
if (-not (Test-Path -LiteralPath $configFile)) { throw 'Falta config-lan.json de B.' }
$config = Get-Content -LiteralPath $configFile -Raw | ConvertFrom-Json
if ($config.nodeName -ne 'laptop-b' -or $config.role -ne 'standby') { throw 'B debe estar configurada como laptop-b en standby.' }
$aResponds = $false
try { $aResponds = Test-Connection -ComputerName '10.77.77.10' -Count 1 -Quiet -ErrorAction SilentlyContinue } catch { }
if ($aResponds) { throw 'A todavía responde. No se puede promover B.' }

$stateFile = Join-Path $repo 'data\lan-server.json'
if (Test-Path -LiteralPath $stateFile) { & (Join-Path $PSScriptRoot 'detener-lan.ps1') }
New-Item -ItemType Directory -Force -Path (Split-Path -Parent $backupFile) | Out-Null
if (-not (Test-Path -LiteralPath $backupFile)) { Copy-Item -LiteralPath $configFile -Destination $backupFile }

$config.role = 'primary'
$config.peerUrl = ''
$config.bindAddress = '127.0.0.1'
if ($config.PSObject.Properties.Name -contains 'virtualAddress') { $config.virtualAddress = '' }
$config | ConvertTo-Json | Set-Content -LiteralPath $configFile -Encoding utf8
& (Join-Path $PSScriptRoot 'establecer-host-url.ps1') -Address '127.0.0.1'
& (Join-Path $PSScriptRoot 'iniciar-lan.ps1')
$ready = Invoke-RestMethod -Uri 'http://127.0.0.1:3000/health/ready' -TimeoutSec 3
if ($ready.node -ne 'laptop-b' -or $ready.status -ne 'ready') { throw 'B no respondió en la URL compartida.' }
$resolved = @([Net.Dns]::GetHostAddresses('sistema.test') | ForEach-Object IPAddressToString)
if ($resolved -notcontains '127.0.0.1') { throw 'sistema.test no apunta a B.' }
Write-Output 'B está activo en http://sistema.test:3000/'
