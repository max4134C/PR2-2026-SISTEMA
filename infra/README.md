# Despliegue del laboratorio

`compose.yaml` ejecuta **solo la aplicación web**. Se usa igual en las dos laptops, cambiando `NODE_NAME`. Ambas apuntan al mismo PostgreSQL externo. `schema.sql` crea datos ficticios una vez. `.env.example` muestra las variables obligatorias; `.env` está ignorado por Git.

| Variable | Uso |
|---|---|
| `NODE_NAME` | Identifica la laptop que atendió la solicitud. |
| `DATABASE_URL` | Conexión PostgreSQL compartida. La contraseña queda en `.env`. |
| `DEMO_WRITE_TOKEN` | Token básico para crear ventas de prueba. |
| `WEB_PORT` | Puerto HTTP, predeterminado 3000. |

Antes de presentar el trabajo, registrar fuera de Git: IP de cada laptop, red, capacidad, sistemas operativos, versiones, ubicación y respaldo de PostgreSQL, punto de entrada y tiempos observados de conmutación. No publicar secretos ni datos reales.

Este proyecto no configura un clúster Proxmox. Si la aplicación corre dentro de VMs, la disponibilidad de esas VMs se evalúa aparte. Dos laptops no validan el diseño anterior de tres nodos con Ceph.
