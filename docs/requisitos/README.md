# Requisitos del prototipo

## Caso de estudio

Tienda ficticia de artículos escolares. La primera etapa funciona en esta laptop con SQLite; la segunda demostrará continuidad del servicio de ventas entre dos laptops con datos compartidos. Todos los datos son sintéticos. No hay clientes, cobros, facturas ni integración con sistemas ajenos.

## Funciones verificables

1. Consultar productos, precios y existencias desde ambos nodos.
2. Registrar venta ficticia, cantidad entre 1 y 20, descuento atómico de stock y total calculado en el servidor. La modalidad de dos laptops exige token; el modo local solo escucha en el propio equipo.
3. Consultar en B una venta creada en A, por su número.
4. Responder 200 en `/health/ready` solo si PostgreSQL está disponible; 503 en caso contrario.
5. Tras detener A, seguir consultando y vendiendo en B mientras la base externa esté disponible.

## Restricciones

- Dos laptops de aplicación en la misma red de laboratorio.
- PostgreSQL compartido y disponible fuera de esas laptops para la opción implementada. Sus garantías deben verificarse antes de afirmar continuidad integral.
- Sin datos personales, pagos reales ni servicios de terceros.
- Sin promesa de cero interrupción. La redirección y las sesiones dependen del punto de entrada elegido.
- Proxmox y Ceph no son obligatorios para ejecutar la aplicación; se pueden estudiar por separado tras inventariar el laboratorio.
