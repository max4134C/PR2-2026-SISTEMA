# Sistema de hiperconvergencia

Prototipo académico PR2 2026 de ventas ficticias. En esta etapa funciona en una laptop con SQLite local. La siguiente etapa desplegará la aplicación en dos laptops con PostgreSQL compartido y comprobará la continuidad. El título describe el proyecto; **esta instalación local todavía no es un clúster hiperconvergente**. Los productos, precios y ventas son inventados; no hay clientes ni pagos.

## Usar ahora en esta laptop

Requiere Node.js 24. Desde PowerShell, en la carpeta del repositorio, ejecutar `& .\scripts\iniciar-local.ps1` y abrir [http://127.0.0.1:3000](http://127.0.0.1:3000). Para detenerlo, ejecutar `& .\scripts\detener-local.ps1`. También se puede iniciar en primer plano con `node src/server.js` y detener con Ctrl+C. El modo local crea `data/tienda-demo.sqlite` automáticamente y permite registrar ventas de prueba sin token. La aplicación escucha solo en `127.0.0.1`; el archivo de datos queda fuera de Git.

## Qué funciona

- Catálogo con existencias y precios en bolivianos.
- Venta ficticia que descuenta stock dentro de una transacción PostgreSQL.
- Consulta de ventas por número, sin datos personales.
- Endpoints `/health/live` y `/health/ready`.
- Despliegue posterior de la misma aplicación en laptop A y laptop B con Docker Compose.

## Continuidad y sus condiciones

Ambas instancias usan **la misma base PostgreSQL externa, con disponibilidad propia**. Si A cae, B sigue trabajando con los mismos datos. El usuario debe abrir la URL de B o un balanceador externo debe redirigirlo tras comprobar `/health/ready`. Una base de datos o un balanceador únicos pueden fallar y detener el sistema; no se afirma disponibilidad integral sin resolver y probar esas dependencias.

Si solo existen dos laptops y no hay una base externa, la alternativa es PostgreSQL principal en A y réplica en B con promoción **manual** de B después de aislar A. Esa topología exige configuración y pruebas adicionales: el `compose.yaml` actual implementa la opción de base externa. Ver [arquitectura](docs/arquitectura/README.md).

## Arranque en cada laptop

1. Preparar una base PostgreSQL de laboratorio accesible desde ambas laptops. Ejecutar [schema.sql](infra/schema.sql) **una sola vez** en ella.
2. Instalar Docker con Compose. Copiar `.env.example` a `.env` en cada laptop. Configurar el mismo `DATABASE_URL` y `DEMO_WRITE_TOKEN`; usar `NODE_NAME=laptop-a` y `NODE_NAME=laptop-b`, respectivamente.
3. En cada laptop ejecutar `docker compose up -d --build`. Abrir `http://IP-DE-LA-LAPTOP:3000/` desde la red del laboratorio.
4. Consultar `/health/ready` en ambos nodos, registrar una venta en A, consultarla en B y detener A para comprobar B. La [guía de pruebas](tests/README.md) detalla la evidencia.

Para la modalidad con PostgreSQL se necesitan las dependencias (`npm install` o la imagen Docker). Las pruebas locales se ejecutan con `node --test`.

## Seguridad

Usar solo una red de laboratorio. El token de escritura es una protección básica de demostración, no autenticación de usuarios. No hay HTTPS ni roles; no exponer la aplicación a Internet. Restringir PostgreSQL a las IP autorizadas. No usar datos personales o de pagos ni credenciales reales.

El informe y la presentación anteriores quedan recuperables en el historial de Git, pero describían otro alcance y no son parte de la propuesta vigente.
