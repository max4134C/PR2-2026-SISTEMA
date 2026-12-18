# Aportes individuales

El proyecto tiene **un solo integrante: Max**, responsable de todas las partes. Cada aporte enlaza a los archivos del repositorio; los enlaces a commits se completan al publicar la versión `v1.0.0`.

| Área | Aporte | Archivos | Qué puedo defender |
|---|---|---|---|
| Aplicación | Servidor HTTP sin dependencias, API REST, eventos en vivo (SSE), validación y tokens | [src/server.js](../src/server.js), [src/index.html](../src/index.html) | Por qué Node sin frameworks, cómo funciona SSE, comparación en tiempo constante |
| Persistencia | Almacenamiento SQLite con WAL e inserción idempotente | [src/sqlite-store.js](../src/sqlite-store.js) | `INSERT OR IGNORE` por UUID, `synchronous=FULL` |
| Replicación | Modos `sync` (fase 1) y `async` (Proxmox), reconciliación cada 3 s | [src/server.js](../src/server.js) | Disponibilidad vs. consistencia, RPO |
| Pruebas | Pruebas de almacenamiento, replicación, promoción manual y conmutación asíncrona | [tests/](../tests/) | Qué cubre cada prueba y qué no |
| Host Windows | Diagnóstico de VBS/HVCI, preparación y reversión para VT-x anidado | [infra/windows-host/](../infra/windows-host/) | Por qué el hipervisor de Windows bloquea a VirtualBox |
| Proxmox | Instalación de Proxmox VE 9.3, red `vmbr1` con NAT/DNAT, creación de VMs con cloud-init | [infra/proxmox/01-red-e-imagen.sh](../infra/proxmox/01-red-e-imagen.sh), [02-crear-vms.sh](../infra/proxmox/02-crear-vms.sh) | Puentes, NAT, LVM-thin, cloud-init |
| Alta disponibilidad | keepalived/VRRP con chequeo de salud, servicio systemd | [infra/proxmox/03-nodo.sh](../infra/proxmox/03-nodo.sh) | VRRP, prioridades, por qué no HA nativa de Proxmox |
| Validación | Demostración automatizada con capturas y mediciones | [infra/proxmox/demo-conmutacion.js](../infra/proxmox/demo-conmutacion.js), [VALIDACION.md](VALIDACION.md) | RTO 3–5,5 s, RPO 0, limitaciones |
| Fase 1 | Dos laptops con Tailscale, Funnel y conmutación manual | [scripts/windows/](../scripts/windows/) | Evolución del diseño |
| Documentación | README, arquitectura, manuales, defensa, guion de vídeo | [docs/](.) | Estructura y decisiones |

## Commits de la versión 1.0.0

_Se agregan los enlaces directos a los commits al publicar en GitHub._
