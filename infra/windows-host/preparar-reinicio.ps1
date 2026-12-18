# Prepara Windows para Proxmox anidado en VirtualBox (requiere administrador).
# Reversible: ver revertir-reinicio.ps1
$log = Join-Path $PSScriptRoot 'preparar-reinicio.log'
Start-Transcript -Path $log -Force
# 1. Apagar integridad de memoria (HVCI) y el hipervisor de Windows
New-Item -Path 'HKLM:\SYSTEM\CurrentControlSet\Control\DeviceGuard\Scenarios\HypervisorEnforcedCodeIntegrity' -Force | Out-Null
Set-ItemProperty -Path 'HKLM:\SYSTEM\CurrentControlSet\Control\DeviceGuard\Scenarios\HypervisorEnforcedCodeIntegrity' -Name Enabled -Value 0 -Type DWord
bcdedit /set hypervisorlaunchtype off
# 2. Archivo de paginación fijo de 8-12 GB en C:
$cs = Get-CimInstance Win32_ComputerSystem
if ($cs.AutomaticManagedPagefile) { Set-CimInstance -InputObject $cs -Property @{AutomaticManagedPagefile=$false} }
$pf = Get-CimInstance Win32_PageFileSetting -ErrorAction SilentlyContinue
if ($pf) { Set-CimInstance -InputObject $pf -Property @{InitialSize=8192; MaximumSize=12288} }
else { New-CimInstance -ClassName Win32_PageFileSetting -Property @{Name='C:\pagefile.sys'; InitialSize=[uint32]8192; MaximumSize=[uint32]12288} | Out-Null }
Get-CimInstance Win32_PageFileSetting | Format-List Name,InitialSize,MaximumSize
bcdedit /enum '{current}' | Select-String hypervisor
Write-Output 'LISTO'
Stop-Transcript
