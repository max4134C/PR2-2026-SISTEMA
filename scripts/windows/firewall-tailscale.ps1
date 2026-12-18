# Permite TCP 3000 solo desde la red de Tailscale (100.64.0.0/10). Requiere administrador.
$log = Join-Path $PSScriptRoot '..\..\data\firewall.log'
try {
    $name = 'Hiperconvergencia TCP 3000 (Tailscale)'
    Get-NetFirewallRule -DisplayName $name -ErrorAction SilentlyContinue | Remove-NetFirewallRule
    New-NetFirewallRule -DisplayName $name -Direction Inbound -Protocol TCP -LocalPort 3000 -RemoteAddress 100.64.0.0/10 -Action Allow -Profile Any | Out-Null
    "OK $(Get-Date -Format s)" | Set-Content $log
} catch {
    "ERROR $(Get-Date -Format s): $($_.Exception.Message)" | Set-Content $log
}
