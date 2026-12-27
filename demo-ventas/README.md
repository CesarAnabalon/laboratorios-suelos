# Demo de venta para laboratorios de suelos

Abre `index.html` con doble clic. Marca, contacto y códigos de acreditación son ficticios.

## Adaptarla a un laboratorio

Casi todo se cambia en `marca.js`: nombre, colores, textos, áreas, ensayos, atajos por tipo de obra, contacto y acreditación.

- `paletas`: la primera es la que se usa. Con `verPaletas: true` aparece un selector de colores.
- `demo: true` muestra el aviso y evita enviar mensajes. Con `demo: false`, el cotizador abre WhatsApp o el correo con el mensaje armado.

Antes de entregar a un laboratorio: confirmar su lista de ensayos y normas, validar los atajos por tipo de obra con su equipo técnico y poner su acreditación real con enlace al registro oficial.

## Archivos

| Archivo | Función |
|---|---|
| `marca.js` | Contenido y configuración |
| `camara.js` | Guion de cámara: una fila por plano, con su punto del scroll, posición y objetivo |
| `escena.js` | Escena 3D en WebGL2, sin librerías |
| `ventas.js` | Cotizador, acreditación y contacto |
| `media/` | Imágenes de la escena |
| `media.js` | Las mismas imágenes empaquetadas, para que el sitio abra con doble clic. Es un archivo generado |

## Del storyboard al sitio

1. Los seis cuadros están en `../design/storyboard/storyboard_2/`, con la misma luz y el mismo objeto.
2. `python recortar.py` separa cada cuadro en piezas con relieve y las guarda en `media/`. Requiere `pip install numpy pillow`. Los recortes están ajustados a estos cuadros: con otras imágenes hay que cambiar sus coordenadas.
3. `python empaquetar.py` vuelve a generar `media.js`.
4. El recorrido se ajusta en `camara.js`.
