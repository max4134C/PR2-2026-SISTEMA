# Infraestructura

| Carpeta | Contenido |
|---|---|
| `windows-host/` | Preparar Windows para VT-x anidado (HVCI, VBS, hipervisor, paginación), instalar VirtualBox y revertir |
| `proxmox/` | `01` red `vmbr1` + imágenes verificadas, `02` crear VMs, `03` aprovisionar cada nodo, `vm-ssh.ps1` acceso, `demo-conmutacion.js` demo con capturas, `limpiar-demo.sh` |

Archivos locales que **no** se suben: `proxmox/hci.env`, `proxmox/credenciales-proxmox.txt`, `proxmox/clave-pve`. Pasos completos en el [manual técnico](../docs/manuales/MANUAL_TECNICO.md).
