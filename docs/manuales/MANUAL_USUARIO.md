# Manual de usuario

Este manual explica cómo encender el sistema, entrar al panel de Proxmox, usar la aplicación y demostrar la conmutación automática. Todo se hace desde la laptop A.

## 1. Encender el sistema

Proxmox corre dentro de una VM de VirtualBox que no arranca sola con Windows. Las dos VMs de la aplicación sí arrancan solas detrás de Proxmox.

1. Entra a Windows en la laptop A.
2. Abre PowerShell y ejecuta:

   ```powershell
   & "C:\Program Files\Oracle\VirtualBox\VBoxManage.exe" startvm pve-hci --type headless
   ```

3. Espera unos 2 minutos.

Si el comando responde `is already locked by a session`, Proxmox ya estaba encendido: pasa al paso 2.

Para apagar todo, entra al panel, selecciona el nodo `pve-hci` y pulsa **Shutdown** antes de apagar Windows.

## 2. Entrar al panel de Proxmox

![Pantalla de inicio de sesión](../evidencias/01-pantalla-de-inicio-de-sesion.png)

1. Abre Edge o Chrome en `https://127.0.0.1:8006`.
2. Ante el aviso de certificado (Proxmox usa uno propio), pulsa **Avanzado › Continuar a 127.0.0.1**.
3. Inicia sesión:

| Campo | Valor |
|---|---|
| User name | `root` |
| Password | La entrega el administrador (archivo local, no está en el repositorio) |
| Realm | Linux PAM standard authentication |

4. Si aparece **No valid subscription**, pulsa **OK**: es normal en la edición gratuita.

![Panel de Proxmox con las dos VMs](../evidencias/02-panel-proxmox.png)

En el árbol de la izquierda aparecen **pve-hci** y sus VMs **101 (hci-nodo1)** y **102 (hci-nodo2)**. Un triángulo verde significa que la VM está encendida.

## 3. Manejar las VMs

Selecciona una VM en el árbol y usa los botones de arriba a la derecha:

| Acción | Botón | Resultado |
|---|---|---|
| Ver estado, CPU y memoria | **Summary** | Muestra `running` o `stopped` |
| Encender | **Start** | Arranca en unos 30 s |
| Apagar en orden | **Shutdown** | Debian se apaga limpio |
| Simular una caída | **Stop** | Corte de golpe, como un corte de luz |
| Reiniciar | **Reboot** | Se apaga y vuelve a arrancar |
| Terminal de administración | `pve-hci` › **Shell** | Consola root del host Proxmox |

Comandos útiles en el **Shell** de `pve-hci`:

| Comando | Para qué sirve |
|---|---|
| `qm list` | Lista las VMs y su estado |
| `curl -s 10.10.10.100:3000/health/ready` | Dice qué VM atiende la IP virtual |
| `ssh 10.10.10.11 ip -br a` | Si aparece `10.10.10.100`, hci-nodo1 es la activa |
| `ssh 10.10.10.11 systemctl status hci keepalived --no-pager` | Estado de la app y de keepalived |

## 4. Usar la aplicación

1. Abre `http://127.0.0.1:8080`.
2. La caja de estado dice **«Página activa en vm-nodo1 · N nombre(s)»**: es la VM que responde.
3. Escribe un nombre de 1 a 80 caracteres y el **token del laboratorio**, y pulsa **Guardar**.
4. El nombre aparece en la lista de inmediato, en todos los navegadores abiertos.

![Aplicación atendida por vm-nodo1](../evidencias/05-app-nombre-guardado.png)

## 5. Demostrar la conmutación automática

1. Con las dos VMs encendidas, la app dice «vm-nodo1». Guarda «Antes de la falla».
2. En Proxmox selecciona **101 (hci-nodo1)** y pulsa **Stop**.
3. Espera unos 5 segundos y recarga la app (F5): dice **«vm-nodo2»** y «Antes de la falla» sigue en la lista.
4. Guarda «Durante la falla»: funciona con hci-nodo1 apagada.
5. Selecciona 101 y pulsa **Start**. Unos 30 segundos después la app vuelve a «vm-nodo1» con todos los nombres.

Variante: falla solo la aplicación. En el Shell ejecuta `ssh 10.10.10.11 systemctl stop hci`; la IP pasa a hci-nodo2 en unos 4 s. Restablece con `ssh 10.10.10.11 systemctl start hci`.

Para repetir la demo de forma automática y con capturas: `node infra/proxmox/demo-conmutacion.js`.

## 6. Problemas comunes

| Síntoma | Solución |
|---|---|
| `https://127.0.0.1:8006` no abre | Proxmox está apagado: haz el paso 1 y espera 2 minutos |
| «Login failed» | Verifica Realm = *Linux PAM* y copia la contraseña en lugar de escribirla |
| La app en el puerto 8080 no carga | Las VMs arrancan o están apagadas: en el Shell `qm list` y `qm start 101` / `qm start 102` |
| «Token de demostración requerido» | Escribe el token del laboratorio antes de guardar |
| La página no cambia de nodo tras la falla | Recarga con F5 |
| La laptop va lenta | Proxmox usa 6 GB de RAM: cierra otros programas |
