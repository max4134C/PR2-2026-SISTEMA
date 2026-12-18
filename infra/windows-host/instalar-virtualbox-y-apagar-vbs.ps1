# Aprobado por Max el 2026-12-17. Requiere administrador y reiniciar después.
# Se deshace con revertir-reinicio.ps1
$ErrorActionPreference = 'Stop'
Start-Transcript -Path (Join-Path $PSScriptRoot 'instalar-virtualbox.log') -Force
try {
    # Diagnóstico previo (para no necesitar un tercer reinicio)
    Write-Output '--- bcdedit {current} ---'
    bcdedit /enum '{current}' | Select-String 'hypervisor|vsm|nx'
    Write-Output '--- Funciones de virtualización activas ---'
    Get-WindowsOptionalFeature -Online | Where-Object { $_.State -eq 'Enabled' -and $_.FeatureName -match 'Hyper-V|VirtualMachinePlatform|HypervisorPlatform|Subsystem-Linux|DisposableClientVM|Containers' } | Select-Object FeatureName | Format-Table -AutoSize | Out-String | Write-Output

    $exe = Join-Path $PSScriptRoot 'descargas\VirtualBox-7.2.24-175303-Win.exe'
    $sha = '689ce8e01977ebbc083ff2b7ba330f827d96e4a2d571738ef7882edf2a454bb5'
    if ((Get-FileHash $exe -Algorithm SHA256).Hash -ne $sha) { throw 'El instalador no coincide con el SHA256 oficial.' }
    # 1. VirtualBox (puede cortar la red unos segundos)
    if (-not (Test-Path "$env:ProgramFiles\Oracle\VirtualBox\VBoxManage.exe")) {
        $p = Start-Process $exe -ArgumentList '--silent','--ignore-reboot' -Wait -PassThru
        Write-Output "VirtualBox exit: $($p.ExitCode)"
        if ($p.ExitCode -notin 0, 3010) { throw 'Falló la instalación de VirtualBox; no se tocó VBS.' }
    } else { Write-Output 'VirtualBox ya estaba instalado.' }
    # 2. Apagar VBS (valor original: 1) y que el arranque no lance VSM
    Set-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\DeviceGuard' -Name EnableVirtualizationBasedSecurity -Value 0 -Type DWord
    bcdedit /set '{current}' vsmlaunchtype Off
    bcdedit /set '{current}' hypervisorlaunchtype Off
    Write-Output 'LISTO'
} catch {
    Write-Output "ERROR: $($_.Exception.Message)"
    exit 1
} finally { Stop-Transcript }
