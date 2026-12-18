# Aportes individuales

El proyecto tiene **un solo integrante: Max**, responsable de todas las partes. Cada aporte enlaza a los archivos del repositorio; los commits de la versión 1.0.0 están al final.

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

| Commit | Aporte |
|---|---|
| [0bacbe0](https://github.com/max4134C/PR2-2026-SISTEMA/commit/0bacbe091fb2eea5bf2c454b3a7222d143fa001c) | Aplicación: servidor Node 24, SQLite, replicación sync/async |
| [2afd4e4](https://github.com/max4134C/PR2-2026-SISTEMA/commit/2afd4e44675936b35168038916080b742c19bbc6) | Pruebas automatizadas, incluida la conmutación asíncrona |
| [b65a588](https://github.com/max4134C/PR2-2026-SISTEMA/commit/b65a58853889eb55a96d58d3ef86422d954df0c1) | Despliegue Proxmox: red, VMs, keepalived/VRRP, demo |
| [d0186f0](https://github.com/max4134C/PR2-2026-SISTEMA/commit/d0186f0b594d6dc4fee8229aef57f7f940d7db13) | Preparación y reversión del host Windows |
| [57f679e](https://github.com/max4134C/PR2-2026-SISTEMA/commit/57f679e501e2ba092cc8617e6ecbf6b838563969) | Fase 1: scripts de dos laptops con Tailscale |
| [e8a1797](https://github.com/max4134C/PR2-2026-SISTEMA/commit/e8a17973652eb3dbd1dfb929e6710ca5eb6e4c9b) | Evidencias de la demostración |
| [e109a75](https://github.com/max4134C/PR2-2026-SISTEMA/commit/e109a7501241008e928e425f3c2f04614129eaef) | Manual de usuario y manual técnico |
| [29ee07d](https://github.com/max4134C/PR2-2026-SISTEMA/commit/29ee07d47bd52f5a096b8ed981f2e97a59109ddb) | Validación, defensa técnica, vídeo y aportes |
| [1790c47](https://github.com/max4134C/PR2-2026-SISTEMA/commit/1790c47657a4781a73ebd161d62dfb9a03573fb1) | Arquitectura con diagramas |
| [2099386](https://github.com/max4134C/PR2-2026-SISTEMA/commit/2099386ebf26b821845bd1b51a42fe69e61b702e) | README v1.0.0, CHANGELOG y configuración |
| [b43b4a2](https://github.com/max4134C/PR2-2026-SISTEMA/commit/b43b4a2e2d82d0b190aaa7ae55602ed813053b53) … [c96b723](https://github.com/max4134C/PR2-2026-SISTEMA/commit/c96b7232dc8055324ba68585575ff0eb8345211c) | Limpieza del caso anterior (BoA) |

Historial completo: [commits de main](https://github.com/max4134C/PR2-2026-SISTEMA/commits/main) · Versión: [v1.0.0](https://github.com/max4134C/PR2-2026-SISTEMA/releases/tag/v1.0.0)
