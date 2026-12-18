# Manual técnico

## 1. Arquitectura

| Capa | Componente | Detalle |
|---|---|---|
| Hardware | Laptop A | Intel i5-11260H (6 núcleos/12 hilos, VT-x + EPT), 16 GB RAM, NVMe 477 GB |
| SO anfitrión | Windows 11 Home | VBS, HVCI e hipervisor de Windows desactivados para permitir VT-x anidado |
| Virtualización 1 | VirtualBox 7.2.24 | VM `pve-hci`: 6 GB RAM, 4 vCPU, disco VDI 64 GB, `--nested-hw-virt on`, NIC NAT |
| Hipervisor | Proxmox VE 9.3.1 (kernel 7.0) | ext4 + LVM-thin (`local-lvm`), red `vmbr0` (10.0.2.15) y `vmbr1` (10.10.10.1/24) |
| Virtualización 2 | KVM/QEMU | VM 101 `hci-nodo1` y VM 102 `hci-nodo2`: 1,5 GB RAM, 2 vCPU (`cpu host`), disco 8 GB, `onboot=1` |
| SO invitado | Debian 13 (imagen cloud) | Configurado con cloud-init: IP fija, clave SSH, DNS |
| Aplicación | Node.js 24 + SQLite | Servicio systemd `hci`, puerto 3000, base `/var/lib/hci/nombres.sqlite` |
| Alta disponibilidad | keepalived (VRRP unicast) | IP virtual 10.10.10.100, prioridades 150/100, chequeo `/health/ready` cada 2 s |

Ver diagramas en [docs/arquitectura/README.md](../arquitectura/README.md).

### Flujo de una petición

`Navegador → 127.0.0.1:8080 (Windows) → reenvío NAT de VirtualBox → pve-hci:8080 → DNAT iptables → 10.10.10.100:3000 → VM que tiene la IP virtual`.

### Replicación y conmutación

- Cada nodo tiene `PEER_URL` apuntando al otro y `PEER_MODE=async`.
- Al guardar, el nodo envía el registro al par; si el par no responde, **igual guarda** (modo asíncrono) y responde `confirmedOnPeer:false`.
- Cada 3 s cada nodo descarga la lista del otro (`GET /internal/names`, protegido por `REPLICATION_TOKEN`) e inserta lo que falte (`INSERT OR IGNORE` por UUID). La lista es solo de inserción, por eso no hay conflictos.
- keepalived ejecuta `check_hci.sh` cada 2 s; tras 2 fallas el nodo baja su prioridad efectiva y la IP virtual pasa al otro. Al recuperarse, hci-nodo1 (prioridad 150) la recupera.

## 2. Recursos

| Recurso | Asignado | Observado en uso |
|---|---|---|
| RAM Proxmox | 6 GB | 53 % (≈3,2 GB) con las dos VMs encendidas |
| RAM por VM | 1,5 GB | 18 % – 58 % |
| CPU | 4 vCPU host / 2 por VM | < 5 % en reposo |
| Disco | 64 GB VDI dinámico | `local` 18 %, `local-lvm` 15 % |

## 3. Instalación desde cero

### 3.1 Preparar Windows (una vez, requiere administrador y reinicio)

```powershell
cd infra\windows-host
powershell -ExecutionPolicy Bypass -File .\preparar-reinicio.ps1            # HVCI off, hipervisor off, paginación 8-12 GB
# descargar en .\descargas\: VirtualBox-7.2.24-175303-Win.exe y proxmox-ve_9.3-1.iso (verificar SHA256)
powershell -ExecutionPolicy Bypass -File .\instalar-virtualbox-y-apagar-vbs.ps1  # instala VirtualBox y apaga VBS
shutdown /r /t 60
```

Tras reiniciar, `(Get-CimInstance Win32_ComputerSystem).HypervisorPresent` debe ser `False`. Para deshacer todo: `revertir-reinicio.ps1` y reiniciar.

SHA256 oficiales verificados: VirtualBox `689ce8e0…454bb5`, Proxmox ISO `cc4fc97b…50bd36` ([lista oficial](https://enterprise.proxmox.com/iso/)).

### 3.2 Crear la VM de Proxmox en VirtualBox

```powershell
$vb = "C:\Program Files\Oracle\VirtualBox\VBoxManage.exe"
& $vb createvm --name pve-hci --ostype Debian_64 --register
& $vb modifyvm pve-hci --memory 6144 --cpus 4 --nested-hw-virt on --firmware bios --nic1 nat --nictype1 82540EM
& $vb modifyvm pve-hci --nat-pf1 "pveweb,tcp,127.0.0.1,8006,,8006" --nat-pf1 "pvessh,tcp,127.0.0.1,2222,,22" --nat-pf1 "app,tcp,127.0.0.1,8080,,8080"
& $vb createmedium disk --filename pve-hci.vdi --size 65536
& $vb storagectl pve-hci --name SATA --add sata
& $vb storageattach pve-hci --storagectl SATA --port 0 --device 0 --type hdd --medium pve-hci.vdi
& $vb storageattach pve-hci --storagectl SATA --port 1 --device 0 --type dvddrive --medium proxmox-ve_9.3-1.iso
& $vb startvm pve-hci --type headless
```

En el instalador (Terminal UI): disco `/dev/sda`, teclado **U.S. English**, hostname `pve-hci.lab`, IP 10.0.2.15/24, gateway 10.0.2.2, DNS 10.0.2.3. Al terminar, retirar la ISO y arrancar desde disco.

### 3.3 Acceso SSH sin contraseña

```powershell
ssh-keygen -t ed25519 -N '""' -f infra\proxmox\clave-pve
# copiar clave-pve.pub a /root/.ssh/authorized_keys del host (consola de Proxmox) y la privada a /root/.ssh/id_ed25519
```

### 3.4 Red, imágenes y VMs

```powershell
copy infra\proxmox\hci.env.example infra\proxmox\hci.env   # y poner tokens aleatorios
.\infra\proxmox\vm-ssh.ps1 pve "mkdir -p /root/hci" 
scp -i infra\proxmox\clave-pve -P 2222 infra\proxmox\hci.env infra\proxmox\clave-pve.pub root@127.0.0.1:/root/hci/
.\infra\proxmox\vm-ssh.ps1 pve "tr -d '\r' | bash -s" -Entrada infra\proxmox\01-red-e-imagen.sh   # vmbr1 + NAT + Debian 13 + Node 24 (verificados)
.\infra\proxmox\vm-ssh.ps1 pve "tr -d '\r' | bash -s" -Entrada infra\proxmox\02-crear-vms.sh      # VMs 101 y 102 con cloud-init
```

### 3.5 Aprovisionar los nodos

Empaquetar la aplicación (`tar -czf app.tgz src package.json`), copiar `app.tgz`, `hci.env`, `03-nodo.sh` y `node-linux-x64.tar.xz` a `/root/` de cada VM y ejecutar `bash 03-nodo.sh 1` en hci-nodo1 y `bash 03-nodo.sh 2` en hci-nodo2. El script instala Node 24, el servicio `hci`, keepalived y su chequeo de salud, y muestra `NODO-n-OK`.

## 4. Configuración

| Archivo | Ubicación | Contenido |
|---|---|---|
| `/etc/hci.env` | Cada VM (600) | `NODE_NAME`, `PEER_URL`, `PEER_MODE=async`, `LAN_HOST=0.0.0.0`, `PORT`, `SQLITE_FILE`, tokens |
| `/etc/systemd/system/hci.service` | Cada VM | Usuario `hci` sin shell, `Restart=always` |
| `/etc/keepalived/keepalived.conf` | Cada VM | VRRP id 51, unicast entre .11 y .12, prioridad 150/100, VIP 10.10.10.100/24 |
| `/etc/network/interfaces` | Host Proxmox | `vmbr1` + MASQUERADE + DNAT 8080 → VIP:3000 |

Variables de la aplicación: `NODE_ROLE` (`primary`/`standby`), `PEER_URL`, `PEER_MODE` (`sync` exige confirmación del par; `async` guarda aunque el par esté caído), `DEMO_WRITE_TOKEN`, `REPLICATION_TOKEN`, `VIRTUAL_HOST`.

## 5. Administración

| Tarea | Comando |
|---|---|
| Estado de VMs | `qm list` |
| Quién tiene la IP virtual | `curl -s 10.10.10.100:3000/health/ready` |
| Logs de la app | `ssh 10.10.10.11 journalctl -u hci -n 50` |
| Logs de VRRP | `ssh 10.10.10.11 journalctl -u keepalived -n 50` |
| Reiniciar la app | `ssh 10.10.10.11 systemctl restart hci` |
| Encender/apagar VM | `qm start 101`, `qm shutdown 101`, `qm stop 101` |
| Respaldo de una VM | `vzdump 101 --mode snapshot --storage local` |
| Instantánea antes de cambios | `qm snapshot 101 antes-cambio` / `qm rollback 101 antes-cambio` |

## 6. Mantenimiento

- **Actualizaciones:** `apt update && apt full-upgrade` en el host (repositorio `pve-no-subscription`) y en cada VM, de a una para no perder el servicio.
- **Actualizar la app:** detener `hci` en hci-nodo2, actualizar, arrancar; luego lo mismo en hci-nodo1 (la IP pasa a nodo2 mientras tanto).
- **Respaldos:** `vzdump` semanal de 101 y 102; copiar `/var/lib/hci/nombres.sqlite` fuera del host.
- **Rotar tokens:** cambiar `/etc/hci.env` en ambas VMs y reiniciar `hci` en las dos.
- **Limpiar datos de demostración:** `infra/proxmox/limpiar-demo.sh` en el host.
- **Capacidad:** si la RAM del host supera el 85 %, bajar las VMs a 1 GB o cerrar programas en Windows.

## 7. Fase 1 (histórica): dos laptops con Tailscale

Antes de Proxmox, el sistema corría en dos laptops Windows (A principal, B respaldo) unidas por Tailscale, con replicación síncrona y conmutación **manual** (`scripts/windows/conmutar-b.ps1`). Se publicaba por Tailscale Funnel con HTTPS. Esa fase demostró la replicación, pero la conmutación requería intervención humana; la versión 1.0.0 la reemplaza por conmutación automática en Proxmox.
