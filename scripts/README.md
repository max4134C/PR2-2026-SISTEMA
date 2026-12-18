# Scripts de la fase 1 (Windows)

Dos laptops Windows (A principal, B respaldo) unidas por Tailscale.

| Script | Uso |
|---|---|
| `windows/iniciar-local.ps1` / `detener-local.ps1` | Una sola laptop, solo 127.0.0.1 |
| `windows/iniciar-lan.ps1` / `detener-lan.ps1` | Nodo según `config-lan.json` (copiar de `config-lan.example.json`) |
| `windows/firewall-tailscale.ps1` | Permite TCP 3000 solo desde 100.64.0.0/10 (administrador) |
| `windows/conmutar-b.ps1` / `establecer-host-url.ps1` | Conmutación manual de B a principal |

La versión 1.0.0 usa Proxmox: ver [infra/](../infra/README.md).
