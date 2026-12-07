# Pruebas

`node --test` verifica API, token, respuesta 503 cuando los datos no responden y persistencia de una venta local SQLite. No sustituye la prueba real de PostgreSQL y las dos laptops.

## Prueba manual de continuidad

1. En A y B, comprobar `GET /health/ready` = 200 y nombre de nodo diferente.
2. Abrir A, registrar una venta ficticia y anotar el número.
3. Abrir B, consultar ese número y comprobar cantidad y total.
4. Detener la aplicación de A con `docker compose stop web` **solo en el laboratorio**. Comprobar que B aún consulta y registra ventas.
5. Reiniciar A con `docker compose start web`. Anotar tiempos y guardar capturas reales.
6. Si se detiene la base de datos de prueba, confirmar 503 en ambos nodos y registrar la limitación.

Indicar si el cambio de URL fue manual o gestionado por un balanceador. No probar sistemas de terceros.
