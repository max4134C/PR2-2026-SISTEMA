param([Parameter(Mandatory)][string]$Destino, [string]$Comando = '', [string]$Entrada = '')
# Uso: .\vm-ssh.ps1 pve|nodo1|nodo2 "comando" [-Entrada script.sh]
# nodo1/nodo2 se alcanzan saltando por el host Proxmox (127.0.0.1:2222).
$key = Join-Path $PSScriptRoot 'clave-pve'   # clave privada local, ignorada por Git
$ip = @{ nodo1 = '10.10.10.11'; nodo2 = '10.10.10.12' }[$Destino]
$remoto = if ($ip) { "ssh -o BatchMode=yes -o StrictHostKeyChecking=accept-new -o ConnectTimeout=15 root@$ip " + "'" + $Comando.Replace("'", "'\''") + "'" } else { $Comando }
$base = @('-i', $key, '-p', '2222', '-o', 'BatchMode=yes', 'root@127.0.0.1', $remoto)
if ($Entrada) { Get-Content -Raw $Entrada | ssh @base } else { ssh @base }