# Presentación y defensa técnica

Guía de la exposición, en el orden que pide la consigna. Cada punto cabe en una diapositiva.

## 1. Problemática y propuesta de valor

- **Problema:** un servicio en un solo servidor se cae con cualquier apagado, error o corte. Recuperarlo a mano tarda minutos u horas y se pueden perder datos.
- **A quién afecta:** pequeñas empresas, laboratorios universitarios y equipos que no pueden pagar clústeres comerciales.
- **Propuesta de valor:** alta disponibilidad con **conmutación automática en 3–5 s y cero datos perdidos**, usando **software libre y hardware que ya existe**.

## 2. Arquitectura y tecnologías implementadas

- Windows 11 → VirtualBox (VT-x anidado) → **Proxmox VE 9.3** → dos VMs **Debian 13** (KVM).
- En cada VM: **Node.js 24** + **SQLite** (servicio systemd) y **keepalived**.
- **IP virtual 10.10.10.100** por VRRP: nodo1 prioridad 150, nodo2 prioridad 100.
- Replicación bidireccional cada 3 s; red interna `vmbr1` con NAT y DNAT en el host.
- Diagramas: [arquitectura](arquitectura/README.md).

## 3. Alcance técnico y conocimientos aplicados

| Tema de Sistemas Operativos | Cómo se aplicó |
|---|---|
| Virtualización y anidamiento | VT-x/EPT, VBS/HVCI, hipervisores tipo 1 (KVM) y tipo 2 (VirtualBox) |
| Procesos y servicios | systemd con reinicio automático, usuario sin privilegios |
| Redes | Puentes Linux, NAT/DNAT con iptables, VRRP, ARP gratuito |
| Sistemas de archivos y almacenamiento | LVM-thin, ext4, SQLite con WAL y `synchronous=FULL` |
| Concurrencia y consistencia | Inserciones idempotentes por UUID, reconciliación periódica |
| Automatización | cloud-init, Bash, PowerShell, API de Proxmox, pruebas con `node --test` |
| Seguridad del SO | Permisos 600, claves SSH, tokens, firewall |

Fuera de alcance: clúster de varios hosts físicos, Ceph, HTTPS interno.

## 4. Seguridad, rendimiento y escalabilidad

**Seguridad**
- Escrituras con token y replicación con un segundo token, comparados en tiempo constante (`timingSafeEqual`).
- Validación de entrada (1–80 caracteres, sin caracteres de control) y límite de 4 KB por petición.
- La app corre como usuario `hci` sin shell; `/etc/hci.env` con permisos 600.
- Acceso por SSH con clave, sin contraseñas en el repositorio; puertos publicados solo en `127.0.0.1`.

**Rendimiento**
- Conmutación medida: 3,0–5,5 s. Recuperación del nodo: 26–28 s.
- Consumo: host Proxmox al 53 % de 6 GB; CPU < 5 % en reposo.

**Escalabilidad**
- Horizontal: agregar nodos con `03-nodo.sh` y más pares en keepalived.
- Vertical: subir RAM/CPU de las VMs desde Proxmox sin reinstalar.
- Hacia producción: 3 hosts Proxmox en clúster con HA nativa y Ceph, balanceador con HTTPS.

## 5. Costos y viabilidad de implementación

| Concepto | Laboratorio (este proyecto) | Pequeña empresa (producción) |
|---|---|---|
| Hardware | Laptop existente: 0 | 3 servidores o mini PCs con 32 GB RAM |
| Proxmox VE | 0 (repositorio sin suscripción) | Opcional: suscripción Community 120 € por socket y año ([precios oficiales](https://www.proxmox.com/en/products/proxmox-virtual-environment/pricing)) |
| Debian, Node.js, SQLite, keepalived | 0 (software libre) | 0 |
| VirtualBox | 0 (GPL) | No se usa: Proxmox va directo en el hardware |
| Mano de obra | Despliegue con scripts en ≈1 hora | Igual, más monitoreo y respaldos |

**Viabilidad:** alta. Todo el software es libre, el despliegue está automatizado y documentado, y la misma arquitectura escala a un clúster real sin cambiar la aplicación.

## Demostración en vivo (3 minutos)

Seguir la sección 5 del [manual de usuario](manuales/MANUAL_USUARIO.md#5-demostrar-la-conmutación-automática), o ejecutar `node infra/proxmox/demo-conmutacion.js`.
