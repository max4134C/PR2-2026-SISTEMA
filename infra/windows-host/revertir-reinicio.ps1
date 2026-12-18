# Deshace preparar-reinicio.ps1 e instalar-virtualbox-y-apagar-vbs.ps1 (requiere administrador y reiniciar después).
# VirtualBox se desinstala aparte desde Configuración > Aplicaciones si se desea.
Set-ItemProperty -Path 'HKLM:\SYSTEM\CurrentControlSet\Control\DeviceGuard\Scenarios\HypervisorEnforcedCodeIntegrity' -Name Enabled -Value 1 -Type DWord
Set-ItemProperty -Path 'HKLM:\SYSTEM\CurrentControlSet\Control\DeviceGuard' -Name EnableVirtualizationBasedSecurity -Value 1 -Type DWord
bcdedit /deletevalue '{current}' vsmlaunchtype
bcdedit /set hypervisorlaunchtype auto
$cs = Get-CimInstance Win32_ComputerSystem
Set-CimInstance -InputObject $cs -Property @{AutomaticManagedPagefile=$true}
