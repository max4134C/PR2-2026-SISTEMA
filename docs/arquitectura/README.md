# Arquitectura de continuidad

## Primera etapa: esta laptop

La aplicación usa SQLite en `data/tienda-demo.sqlite` y escucha únicamente en `127.0.0.1`. Esta etapa verifica el flujo de ventas y la persistencia al reiniciar. No ofrece continuidad cuando se apaga la laptop. No se debe copiar el archivo SQLite entre dos laptops activas como método de sincronización.

## Opción implementada: dos nodos web y datos externos

```text
Usuario / navegador
    |          |
 laptop A   laptop B       (misma aplicación Node.js)
     \        /
   PostgreSQL externo      (misma base de datos)
```

Cada laptop ejecuta una instancia sin estado persistente local. PostgreSQL es la fuente única de productos, existencias y ventas. Si A falla, B conserva acceso a los mismos datos. En el laboratorio, el usuario abre la URL de B; un balanceador externo que compruebe `/health/ready` podría automatizar la conmutación. La base y el balanceador necesitan redundancia propia para afirmar disponibilidad integral.

La transacción que descuenta stock solo si alcanza para la cantidad, seguida del registro de venta, impide sobreventa entre los dos nodos. Si PostgreSQL falla, `/health/ready` devuelve 503 y no se registran ventas.

## Problema de los dos nodos físicos

El informe anterior describía tres nodos Proxmox y Ceph, más respaldos. Esos recursos no están confirmados. Un clúster de dos nodos sin tercer voto o testigo no resuelve por sí solo el quórum y la pérdida de un nodo. Dos bases locales sin replicación tampoco conservan cada venta. Esta versión no declara Ceph, migración en vivo, reinicio automático de VM ni RPO/RTO específicos.

## Alternativa si no hay base externa

Instalar PostgreSQL principal en A y réplica en B, con replicación síncrona y **promoción manual** de B tras aislar A. Durante la conmutación se suspenden las ventas; después se cambia `DATABASE_URL` y el punto de acceso. Con replicación síncrona, la caída de B también puede detener nuevas ventas hasta reconfigurar el principal. Esa configuración debe implementarse y probarse antes de usarla. Para conmutación automática segura se requiere un tercer testigo y aislamiento del nodo fallido.

## Criterios de demostración

- A y B responden `/health/ready`, cada uno con `NODE_NAME` diferente.
- Una venta creada en A se consulta en B con el mismo número y total.
- Después de detener A, B sigue consultando y creando ventas con la misma base disponible.
- Si la base cae, ambos nodos responden 503; eso no cuenta como continuidad.
- Registrar IP, equipo, capacidad, versiones, ubicación de datos y tiempos reales en la bitácora.

## Referencias técnicas

- [Proxmox VE Administration Guide, Corosync External Vote Support](https://pve.proxmox.com/pve-docs/pve-admin-guide.pdf): recomienda un QDevice externo para alta disponibilidad en clústeres de dos nodos.
- [Ceph, Adding/Removing Monitors](https://docs.ceph.com/en/latest/rados/operations/add-or-rm-mons/): con dos monitores no se tolera la caída de uno manteniendo quórum.
- [PostgreSQL, Failover](https://www.postgresql.org/docs/current/warm-standby-failover.html): la promoción y el cambio de conexiones requieren un procedimiento explícito.
