# Arquitectura

## Vista general (v1.0.0)

```mermaid
flowchart TB
  user["Usuario"] -->|"http://127.0.0.1:8080"| natapp
  admin["Administrador"] -->|"https://127.0.0.1:8006"| natpve
  subgraph win["Laptop A · Windows 11 (VBS/HVCI apagados)"]
    subgraph vb["VirtualBox 7.2 · VM pve-hci · VT-x anidado"]
      natapp["NAT 8080"] --> dnat
      natpve["NAT 8006 / 2222"] --> ui
      subgraph pve["Proxmox VE 9.3 (host pve-hci)"]
        ui["Panel web + API + Shell"]
        dnat["iptables DNAT 8080 → 10.10.10.100:3000"]
        subgraph br["vmbr1 · 10.10.10.0/24 · MASQUERADE a Internet"]
          vip(["IP virtual 10.10.10.100"])
          subgraph n1["VM 101 hci-nodo1 · 10.10.10.11"]
            a1["hci.service (Node 24)"] --- d1[("SQLite WAL")]
            k1["keepalived prio 150"]
          end
          subgraph n2["VM 102 hci-nodo2 · 10.10.10.12"]
            a2["hci.service (Node 24)"] --- d2[("SQLite WAL")]
            k2["keepalived prio 100"]
          end
        end
      end
    end
  end
  dnat --> vip
  vip -->|MASTER| a1
  vip -.->|BACKUP| a2
  a1 <-->|"GET /internal/names cada 3 s"| a2
  k1 <-->|"VRRP unicast"| k2
```

## Secuencia de una falla

```mermaid
sequenceDiagram
  participant U as Usuario
  participant V as IP virtual
  participant N1 as hci-nodo1 (MASTER)
  participant N2 as hci-nodo2 (BACKUP)
  U->>V: POST nombre "Antes de la falla"
  V->>N1: guarda en SQLite
  N1-->>N2: envía copia (y N2 sincroniza cada 3 s)
  Note over N1: Stop en Proxmox (corte de golpe)
  N2->>N2: no recibe anuncios VRRP (~3 s)
  N2->>V: asume 10.10.10.100 (MASTER)
  U->>V: POST "Durante la falla"
  V->>N2: guarda (par caído → modo async)
  Note over N1: Start en Proxmox
  N1->>N2: sincroniza lo que faltaba
  N1->>V: prioridad 150 > 100, recupera la IP
```

## Decisiones técnicas

| Decisión | Alternativa descartada | Motivo |
|---|---|---|
| keepalived/VRRP con IP virtual | HA nativa de Proxmox | La HA de Proxmox exige clúster con quórum (3 nodos o QDevice); aquí hay un solo host |
| Replicación en la aplicación | Ceph / almacenamiento compartido | Ceph necesita ≥3 nodos y discos dedicados; la lista es solo de inserción y se fusiona sin conflictos |
| `PEER_MODE=async` en Proxmox | Replicación síncrona (fase 1) | Con IP virtual hay un único escritor a la vez; prioriza disponibilidad y se reconcilia al volver |
| VRRP unicast | Multicast | Más predecible en puentes virtuales y anidados |
| Debian cloud + cloud-init | Instalación manual | Despliegue reproducible en minutos |
| VirtualBox anidado | Proxmox directo en la laptop | Conserva Windows y el acceso remoto; Proxmox directo borraría el sistema |

## Fase 1 (histórica): dos laptops

```mermaid
flowchart LR
  tel["Teléfono / navegador"] -->|HTTPS Funnel| A
  A["Laptop A · primary<br/>Node + SQLite"] <-->|"Tailscale (WireGuard) · replicación"| B["Laptop B · standby<br/>Node + SQLite"]
```

Conmutación manual con `scripts/windows/conmutar-b.ps1`. Fue la base de la v1.0.0.
