# Pruebas

`node --test` ejecuta:

| Archivo | Qué verifica |
|---|---|
| `sqlite-store.test.js` | Un nombre persiste al reiniciar sin duplicarse |
| `names-replication.test.js` | Replicación síncrona, lectura en el respaldo, promoción manual y reconciliación (fase 1); URL compartida |
| `async-failover.test.js` | Modo de Proxmox: guarda con el par caído y sincroniza al volver |

La validación en Proxmox con VMs reales está en [docs/VALIDACION.md](../docs/VALIDACION.md).
