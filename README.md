# Mis Pedidos Expandidos

Extensión de Chrome que muestra los productos de cada compra directamente en el historial de pedidos de tiendas compatibles. Evita abrir cada pedido individualmente y conserva sin cambios los pedidos vencidos, anulados o cancelados.

## Tiendas compatibles

| Tienda | Historial | Pedidos que no modifica |
| --- | --- | --- |
| CompraGamer | `compragamer.com/cuenta` | `Reserva vencida` |
| FullH4rd | `fullh4rd.com.ar/account` | `ANULADO` o `CANCELADO` |
| Deffo | `deffo.com.ar/mi-cuenta/orders/` | Cancelados, fallidos o reembolsados |

## Características

- Expande automáticamente los pedidos vigentes dentro de la vista actual.
- Muestra productos, cantidades y precios sin pulsar los botones de detalle.
- Procesa los pedidos de forma secuencial para no sobrecargar la tienda.
- Detecta pedidos agregados posteriormente por páginas dinámicas.
- Mantiene disponible la sesión iniciada por el usuario sin copiar credenciales.
- No utiliza servicios, analítica ni almacenamiento externos.

## Instalación

1. Clonar el repositorio:

   ```bash
   git clone https://github.com/serengon/mis-pedidos-expandidos.git
   ```

2. Abrir `chrome://extensions` en Chrome.
3. Activar **Modo desarrollador**.
4. Elegir **Cargar extensión sin empaquetar**.
5. Seleccionar la carpeta clonada.
6. Iniciar sesión en una tienda compatible y recargar su historial de pedidos.

Para actualizar una instalación local:

```bash
git pull
```

Después hay que pulsar **Recargar** en la tarjeta de la extensión dentro de `chrome://extensions`.

## Privacidad y seguridad

La extensión se ejecuta únicamente en los dominios declarados en [`manifest.json`](manifest.json). Para obtener un detalle utiliza una carga oculta y del mismo origen, aprovechando la sesión que ya está abierta en el navegador. Luego copia sólo el bloque visual del pedido a la página actual.

Antes de insertarlo, elimina formularios, scripts, iframes, controles interactivos y atributos de eventos. No guarda cookies, credenciales ni contenido de pedidos y no envía información a servidores propios o de terceros.

## Arquitectura

El comportamiento común está separado de las particularidades de cada comercio:

```text
src/order-viewer.js          Motor común
src/stores/compragamer.js    Adaptador CompraGamer
src/stores/fullh4rd.js       Adaptador FullH4rd
src/stores/deffo.js          Adaptador Deffo
styles/common.css            Estilos compartidos
styles/*.css                 Ajustes visuales por tienda
```

El motor se encarga de:

- observar cambios en la página;
- cargar detalles con la sesión existente;
- sanitizar el contenido clonado;
- renderizar estados de carga y error;
- insertar el detalle en tarjetas o tablas;
- evitar reintentos infinitos y cargas concurrentes.

Cada adaptador define solamente:

- la ruta del historial;
- cómo encontrar pedidos y estados excluidos;
- cómo obtener la URL del detalle;
- qué bloque contiene los productos;
- dónde insertar el panel expandido.

## Agregar una tienda

1. Crear `src/stores/<tienda>.js` usando uno de los adaptadores existentes como referencia.
2. Crear `styles/<tienda>.css` si necesita ajustes visuales.
3. Agregar un `content_script` para su dominio en `manifest.json`.
4. Probar al menos un pedido válido y uno cancelado o vencido.
5. Verificar que la página no navegue, no tenga desborde horizontal y no conserve iframes ocultos.

## Limitaciones

- Una tienda puede dejar de funcionar si cambia su HTML, rutas o estados.
- El usuario debe tener una sesión válida en la tienda.
- El método requiere que el detalle pueda cargarse desde el mismo origen.
- Esta extensión no está afiliada con CompraGamer, FullH4rd ni Deffo.
