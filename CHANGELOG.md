# Changelog

## [1.0.0] - 2026-12-17

### Añadido
- Despliegue en **Proxmox VE 9.3** con dos VMs Debian 13 (`hci-nodo1`, `hci-nodo2`) creadas por scripts (`infra/proxmox/01..03`).
- **Conmutación automática** con keepalived/VRRP e IP virtual 10.10.10.100 (prioridades 150/100, chequeo de salud cada 2 s).
- Modo de replicación `PEER_MODE=async`: guarda aunque el par esté caído y reconcilia cada 3 s.
- Prueba automatizada `tests/async-failover.test.js`.
- Preparación y reversión del anfitrión Windows (`infra/windows-host/`).
- Demostración automatizada con capturas (`infra/proxmox/demo-conmutacion.js`).
- Documentación: README, arquitectura con diagramas, manual de usuario, manual técnico, validación, defensa técnica, guion del vídeo y aportes.

### Cambiado
- Scripts de la fase 1 movidos a `scripts/windows/`.
- `.gitignore` ampliado para claves, tokens, contraseñas, bases de datos e imágenes.

### Eliminado
- Archivos de instrucciones para agentes y guías del montaje anterior que ya no aplican.

## [0.x] - 2026-12-16

- Fase 1: aplicación Node.js + SQLite en dos laptops (primary/standby) con Tailscale, replicación síncrona, conmutación manual y publicación por Tailscale Funnel.
