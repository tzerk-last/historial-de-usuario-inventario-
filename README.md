# Inventario de la fábrica · mock

Mock funcional del sistema de inventario, producción y facturación de la fábrica.
Es **solo frontend** (Next.js + React + TypeScript) y guarda todo en el
**localStorage** del navegador: no hay base de datos ni API todavía. Está
pensado primero para el **celular**.

![Factura](docs/capturas/factura.png)

## Qué se puede probar

| Pantalla | Qué hace |
|---|---|
| Inicio | Accesos rápidos, resumen (admin) y movimientos en vivo |
| Escanear | Cámara del celular para leer el QR de las cajas. Modos: consultar, entrada y salida |
| Inventario | Unidades por referencia en matriz color × talla, y listado de cajas por estado |
| Producción (admin) | Empaca N cajas iguales de una referencia y genera sus etiquetas QR |
| Etiquetas | Etiquetas de caja para imprimir (2 por fila en carta) |
| Ventas | Nueva venta escaneando cajas o eligiéndolas de la lista; factura con QR |
| Factura | Diseño tamaño carta, imprimible / PDF, compartir por WhatsApp, anular (admin) |
| Verificar | Página que abre el QR de la factura (no pide sesión) |
| Movimientos | Historial filtrable por tipo y usuario. Los operadores ven solo lo suyo |
| Usuarios (admin) | Crear, editar, cambiar contraseña y desactivar |
| Catálogo (admin) | Referencias y precios, colores y tallas |
| Configuración (admin) | Datos de la empresa para la factura, respaldo JSON, reiniciar demo |

Usuarios de demostración:

| Usuario | Contraseña | Rol |
|---|---|---|
| `admin` | `admin123` | Administrador |
| `laura` | `operador123` | Operadora |
| `andres` | `operador123` | Operador |

### Reglas que ya respeta el mock

- Cada caja tiene un estado: **empacada → en bodega → vendida / despachada**.
  El inventario disponible es la suma de las cajas en bodega, así que se
  actualiza solo con cada entrada, salida o venta.
- Una caja no puede entrar dos veces, salir dos veces ni venderse dos veces
  (no hay stock negativo ni ventas duplicadas). El botón de emitir factura
  también ignora el doble toque.
- Cada operación queda registrada con quién la hizo y cuándo; cada caja
  muestra su trazabilidad completa.
- Anular una factura (solo admin) devuelve sus cajas a bodega.

## Desplegar con Docker

Requisitos: Docker con Docker Compose.

```bash
cp .env.example .env
docker compose up -d --build
```

Abre <http://localhost>.

### En el VPS (Contabo) con HTTPS

La cámara del celular **solo funciona con HTTPS** (o en `localhost`). Caddy
saca el certificado gratis automáticamente:

1. Crea un registro DNS tipo **A** (por ejemplo `inventario.tudominio.co`) apuntando a la IP del VPS.
2. Abre los puertos 80 y 443 en el firewall del VPS.
3. En `.env` pon `SITE_ADDRESS=inventario.tudominio.co`.
4. `docker compose up -d --build`.

Para actualizar: `git pull && docker compose up -d --build`.

## Desarrollo local

```bash
cd web
npm install
npm run dev     # http://localhost:3000
npm run build   # genera web/out (sitio estático)
```

## Limitaciones del mock (a propósito)

- Los datos viven **en cada navegador**: lo que registra un celular no lo ve
  otro. Por eso los movimientos "en vivo" solo se sincronizan entre pestañas
  del mismo navegador y la página de verificación de facturas solo funciona en
  el equipo que emitió la factura. Se puede pasar la información entre equipos
  con *Configuración → Respaldo*.
- Las contraseñas usan un hash simple de demostración. No es seguridad real.
- La factura es un documento interno; no reemplaza la factura electrónica DIAN.

## Siguiente paso

`web/src/lib/types.ts` ya describe las tablas, y cada función de
`web/src/lib/db.ts` corresponde a un endpoint futuro. Para pasar a la versión
real se añade la API (ASP.NET Core 10 + EF Core + PostgreSQL) en el mismo
`docker-compose.yml` y se reemplaza `db.ts` por llamadas a esa API, sin tocar
las pantallas.

## Estructura

```
docker-compose.yml        Servicio web (Caddy sirviendo el sitio estático)
.env.example              SITE_ADDRESS (:80 o tu dominio)
web/
  Dockerfile              Compila Next.js y lo sirve con Caddy
  Caddyfile               HTTPS automático, cabeceras y rutas
  src/lib/                Modelo de datos, "base de datos" en localStorage, datos demo
  src/components/         Escáner QR, factura, navegación, UI
  src/app/                Pantallas
historial de usuario.zip/ Ejercicio anterior en Python (sin cambios)
```
