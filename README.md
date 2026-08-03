# Mis Pedidos Expandidos

Extensión local de Chrome que muestra el contenido de cada pedido vigente directamente dentro de su tarjeta en:

- `https://compragamer.com/cuenta`
- `https://fullh4rd.com.ar/account`
- `https://www.deffo.com.ar/mi-cuenta/orders/`

- No pulsa `VER DETALLE` ni `Ver más`.
- No modifica las tarjetas que indican `Reserva vencida`.
- No modifica los pedidos de FullH4rd con estado `ANULADO` o `CANCELADO`.
- No modifica los pedidos cancelados, fallidos o reembolsados de Deffo.
- Usa únicamente la sesión ya iniciada en CompraGamer.
- No guarda cookies, credenciales ni datos de los pedidos.
- No usa servidores externos y no solicita permisos adicionales.

## Instalación

1. Abrir `chrome://extensions`.
2. Activar **Modo desarrollador**.
3. Elegir **Cargar extensión sin empaquetar**.
4. Seleccionar esta carpeta: `/home/andres/GitHub/mis-pedidos-expandidos`.
5. Recargar la página de cuenta de la tienda.

Si se cargan más pedidos manualmente en la página, la extensión detecta las nuevas tarjetas y las expande también.

## Arquitectura

La extensión está dividida en un motor reutilizable y adaptadores pequeños por tienda:

```text
src/order-viewer.js          Motor común
src/stores/compragamer.js    Adaptador CompraGamer
src/stores/fullh4rd.js       Adaptador FullH4rd
src/stores/deffo.js          Adaptador Deffo
styles/common.css            Interfaz común
styles/*.css                 Ajustes visuales por tienda
```

Para agregar una tienda se define cómo encontrar las tarjetas, qué estados excluir, cómo obtener el enlace del detalle y qué bloque contiene los productos. La carga, sanitización, renderizado, manejo de errores y observación de nuevos pedidos quedan a cargo del motor común.
