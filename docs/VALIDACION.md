# Validación de la solución

Fecha de las pruebas: 17 de diciembre de 2026 · Entorno: laptop A (i5-11260H, 16 GB), Proxmox VE 9.3.1 en VirtualBox 7.2.24.

## Resultados

| # | Prueba | Esperado | Resultado | Evidencia |
|---|---|---|---|---|
| 1 | Pruebas automatizadas (`node --test`) | 4/4 aprobadas | **4/4 aprobadas** | Salida de consola |
| 2 | Hipervisor de Windows apagado tras preparar el host | `HypervisorPresent = False`, VT-x visible | **Correcto** | `Win32_ComputerSystem`, `Win32_Processor` |
| 3 | Integridad de las descargas | SHA256 oficial | **Coinciden** (VirtualBox y Proxmox ISO) | `Get-FileHash` vs [lista oficial](https://enterprise.proxmox.com/iso/) |
| 4 | KVM anidado dentro de Proxmox | `/dev/kvm` presente | **Presente**, 8 hilos con `vmx` | `ls /dev/kvm` |
| 5 | Inicio de sesión en el panel | Acceso como root@pam | **Correcto** | [01](evidencias/01-pantalla-de-inicio-de-sesion.png), [02](evidencias/02-panel-proxmox.png) |
| 6 | Las dos VMs corren la app | `/health/ready` = ready en .11 y .12 | **Correcto** | [03](evidencias/03-hci-nodo1-encendida.png) |
| 7 | La IP virtual apunta al nodo preferido | `vm-nodo1` | **Correcto** | [04](evidencias/04-app-activa-en-nodo1.png) |
| 8 | Replicación | Nombre guardado en nodo1 aparece en nodo2 | **En < 4 s** | [05](evidencias/05-app-nombre-guardado.png) |
| 9 | Falla de la VM activa (`qm stop 101`) | nodo2 toma la IP | **3,0 s / 5,5 s / 5,5 s** en tres corridas | [06](evidencias/06-hci-nodo1-detenida.png), [07](evidencias/07-app-activa-en-nodo2.png) |
| 10 | Escritura durante la falla | Se guarda en nodo2 | **HTTP 201** | [08](evidencias/08-app-guarda-durante-la-falla.png) |
| 11 | Recuperación | nodo1 vuelve, recupera la IP y los datos | **26–28 s**, 4/4 nombres | [09](evidencias/09-hci-nodo1-recuperada.png), [10](evidencias/10-app-de-vuelta-en-nodo1.png) |
| 12 | Pérdida de datos | 0 registros perdidos | **0** | Lista final idéntica en ambos nodos |

RTO medido (tiempo sin servicio ante la caída de una VM): **3 a 5,5 s**. RPO: **0** en las pruebas; en el peor caso teórico, una escritura confirmada en el último instante antes del corte que aún no se replicó (ventana < 3 s).

## Problemas resueltos

| Problema | Causa | Solución |
|---|---|---|
| VirtualBox no podía usar VT-x | Hipervisor de Windows activo por HVCI y VBS | Apagar HVCI, VBS (`EnableVirtualizationBasedSecurity=0`, `vsmlaunchtype Off`) e `hypervisorlaunchtype off`, con script de reversión |
| El primer reinicio no bastó | VBS seguía forzando el hipervisor | Diagnóstico con `Win32_DeviceGuard` antes del segundo reinicio |
| Contraseña distinta a la escrita | El instalador venía con teclado alemán | Cambiar a U.S. English antes de escribir |
| La VM arrancaba otra vez el instalador | La ISO seguía primera en el orden de arranque | Retirar la ISO y arrancar desde disco |
| SSH con rutas con espacios fallaba (`ProxyJump`) | OpenSSH de Windows no cita la ruta del `-F` | Saltar por el host Proxmox con `vm-ssh.ps1` |
| El nodo principal rechazaba escrituras con el par caído | Modo síncrono de la fase 1 | Nuevo `PEER_MODE=async` + prueba automatizada |
| Nombres con acentos mal codificados en una prueba | PowerShell 5.1 guardó el script en ANSI | Guardar en UTF-8 sin BOM y limpiar los datos de prueba |
| Túneles públicos inestables (fase 1) | Cloudflare Quick Tunnel y localhost.run fallaban | Tailscale Funnel |

## Limitaciones

- **Un solo host físico:** si la laptop se apaga, caen ambas VMs. La redundancia cubre fallas de VM y de aplicación, no del hardware.
- **Sin quórum:** con dos nodos VRRP, una partición de red podría dejar dos MASTER (split brain). Se mitiga porque ambos están en el mismo puente virtual; en producción haría falta un tercer testigo.
- **HTTP sin TLS** dentro de la red interna y en el puerto 8080 local; el panel de Proxmox usa un certificado autofirmado.
- **Replicación a nivel de aplicación:** sirve para datos de solo inserción; ediciones o borrados concurrentes requerirían otro diseño (base replicada o Ceph).
- **RAM justa:** Proxmox usa 6 GB de los 16 GB de la laptop.
- La página no cambia sola de nodo: el usuario recarga para ver el nuevo nombre del nodo (los datos se mantienen).
