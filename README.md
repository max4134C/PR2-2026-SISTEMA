# Sistema de hiperconvergencia

**Versión 1.0.0** · Proyecto final de Sistemas Operativos · Autor: Max (único integrante)

Una aplicación web que **sigue funcionando aunque se caiga el servidor que la atiende**. Corre en dos máquinas virtuales dentro de **Proxmox VE 9.3**, comparte una **IP virtual** gestionada por **keepalived (VRRP)** y replica sus datos entre ambas. En la prueba real, al detener la VM activa la otra tomó el servicio en **3 a 5,5 segundos** y no se perdió ningún dato.

| Entregable | Dónde está |
|---|---|
| 01. Solución tecnológica final | `src/`, `infra/proxmox/`, `scripts/` |
| 02. Repositorio GitHub (v1.0.0) | Este repositorio, release `v1.0.0`, [CHANGELOG](CHANGELOG.md) |
| 03. Manual de usuario | [docs/manuales/MANUAL_USUARIO.md](docs/manuales/MANUAL_USUARIO.md) |
| 04. Manual técnico | [docs/manuales/MANUAL_TECNICO.md](docs/manuales/MANUAL_TECNICO.md) · [Informe técnico (PDF)](docs/Informe%20Tecnico%20-%20Sistema%20de%20Hiperconvergencia.pdf) |
| 05. Validación de la solución | [docs/VALIDACION.md](docs/VALIDACION.md) + [evidencias](docs/evidencias/) |
| 06. Vídeo comercial | [docs/VIDEO_COMERCIAL.md](docs/VIDEO_COMERCIAL.md) (guion y enlace) |
| 07. Presentación y defensa técnica | [docs/DEFENSA_TECNICA.md](docs/DEFENSA_TECNICA.md) |
| 08. Aportes individuales | [docs/APORTES_INDIVIDUALES.md](docs/APORTES_INDIVIDUALES.md) |

## Problema

Un servicio que depende de un solo servidor queda fuera de línea ante cualquier apagado, corte o error. Las pequeñas organizaciones y laboratorios rara vez pueden pagar clústeres comerciales de alta disponibilidad.

## Solución

Infraestructura hiperconvergente: cómputo, red y almacenamiento gestionados desde un mismo hipervisor (Proxmox VE), con dos nodos de aplicación redundantes y conmutación automática, usando solo software libre y hardware existente.

```mermaid
flowchart TB
  user["Usuario (navegador)"] -->|"127.0.0.1:8080"| vbox
  admin["Administrador"] -->|"https://127.0.0.1:8006"| pve
  subgraph laptop["Laptop A · Windows 11"]
    subgraph vbox["VirtualBox · VM pve-hci (6 GB RAM, 4 vCPU)"]
      subgraph pve["Proxmox VE 9.3 · red interna vmbr1 10.10.10.0/24"]
        vip(["IP virtual 10.10.10.100:3000"])
        n1["hci-nodo1 · VM 101<br/>10.10.10.11 · prioridad 150<br/>Node 24 + SQLite + keepalived"]
        n2["hci-nodo2 · VM 102<br/>10.10.10.12 · prioridad 100<br/>Node 24 + SQLite + keepalived"]
        vip -->|activa| n1
        vip -.->|si nodo1 cae| n2
        n1 <-->|"replicación cada 3 s"| n2
      end
    end
  end
```

## Funcionalidades

- Página web para registrar y listar nombres, actualizada en vivo (Server-Sent Events).
- Dos nodos activos/pasivos con IP virtual compartida: el usuario nunca cambia de dirección.
- Conmutación automática si cae la VM **o** si deja de responder la aplicación (chequeo de salud cada 2 s).
- Replicación bidireccional de datos cada 3 s y recuperación automática al volver el nodo caído.
- Escrituras protegidas con token; replicación con un segundo token; secretos fuera del repositorio.
- Despliegue reproducible con scripts (`infra/proxmox/01..03`) y demostración automatizada con capturas.

## Tecnologías

Proxmox VE 9.3 · KVM/QEMU · VirtualBox 7.2 (virtualización anidada) · Debian 13 cloud-init · Node.js 24 (`node:http`, `node:sqlite`) · SQLite WAL · keepalived/VRRP · iptables NAT · systemd · PowerShell · Tailscale (fase 1).

## Inicio rápido

```powershell
# 1. Encender Proxmox (VM de VirtualBox) en la laptop
& "C:\Program Files\Oracle\VirtualBox\VBoxManage.exe" startvm pve-hci --type headless
# 2. Panel de Proxmox:  https://127.0.0.1:8006   (usuario root, reino Linux PAM)
# 3. Aplicación por la IP virtual:  http://127.0.0.1:8080
# 4. Demostración automática de la conmutación (genera capturas en docs/evidencias)
node infra/proxmox/demo-conmutacion.js
# Pruebas automatizadas
node --test
```

La instalación completa desde cero está en el [manual técnico](docs/manuales/MANUAL_TECNICO.md).

## Estructura

```text
src/                 Aplicación (servidor HTTP, página, almacenamiento SQLite)
tests/               Pruebas automatizadas (node --test)
infra/proxmox/       Red, creación de VMs, aprovisionamiento, demo y utilidades
infra/windows-host/  Preparación de Windows para virtualización anidada (y su reversión)
scripts/windows/     Fase 1: dos laptops con Tailscale y conmutación manual
docs/                Arquitectura, manuales, validación, defensa, video y aportes
```

## Seguridad

No hay credenciales en el repositorio: tokens, contraseña de Proxmox y claves SSH viven en archivos locales ignorados por Git (`config-lan.json`, `infra/proxmox/hci.env`, `infra/proxmox/credenciales-proxmox.txt`, `infra/proxmox/clave-pve`). Ver [ejemplos](infra/proxmox/hci.env.example).

## Limitaciones

Es un laboratorio en un solo host físico: si se apaga la laptop, se apagan ambas VMs. Para producción harían falta tres nodos Proxmox físicos (quórum), almacenamiento compartido o Ceph, HTTPS en la IP virtual y respaldos externos. Detalle en [VALIDACION.md](docs/VALIDACION.md#limitaciones).
