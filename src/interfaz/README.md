# Interfaz: el tablero de terminal

`crearInterfaz(raiz, opciones)` cumple `CONTRATO.md`. Las acciones pertenecen a la aplicación; este módulo no llama al mundo 3D ni modifica el motor.

La interfaz es el tablero de llegadas y salidas de una terminal. Tiene dos superficies y nada más:

- **Tablero** (esmalte verde institucional, mayúsculas blancas, casillas partidas): lo vivo y lo que se manda. Arriba, la tabla de los cuatro modelos; abajo, el andén con los anuncios de cada evento y las teclas.
- **Placa** (esmalte blanco, tinta negra): lo que se lee. Paneles, guía flotante y ficha de lo que se toca en la escena.

El rojo solo sella el colapso («Sin equilibrio»). El sistema de diseño completo está en `DESIGN.md`, en la raíz del proyecto.

## Archivos

- `index.js`: DOM estable, tabla de modelos, anuncios, controles, selección, recorrido y presentación del estado. Las gráficas solo se reconstruyen cuando su panel está abierto, como máximo cada 650 ms. Las fórmulas cambian solo al cambiar la configuración o el modelo seleccionado.
- `estilos.css`: tokens del tablero y de la placa (el tema oscuro solo cambia las placas; el tablero conserva el verde), casillas, teclas, foco visible y movimiento reducido. Móvil primero; desde 760 px el tablero muestra todas sus columnas, desde 960 px la de quién atiende y desde 1.270 px el rótulo y la tabla van lado a lado. La variable `--u` hace crecer la letra del tablero con la pantalla, para que se lea proyectado.
- `iconos.js`: iconos SVG propios (rejilla de 20 px, un trazo de 2 px). No se usan glifos Unicode como iconos.
- `graficas.js`: series, histogramas, probabilidades y comparación en SVG/HTML. Lo observado usa trazo continuo o barras y la teoría usa guiones, con texto identificador.
- `formulas.js`: sustitución de números en fórmulas; todos los resultados de equilibrio vienen de `estacion.teoria`.
- `contenido.js`: glosario y once pasos del recorrido.
- `narracion.js` y `narracion/`: la voz de la guía. Un MP3 por paso (`paso-01.mp3` … `paso-11.mp3`), el guion que dice la voz (`guion.json`) y su ficha (`narracion.json`). Se regeneran con `python scripts/narrar.py`.
- `recursos/logo-udla.png`: logosímbolo oficial. Se muestra siempre sobre una placa blanca, sin recolorear ni deformar. Su origen está en `recursos/PROCEDENCIA.md`.
- `prueba-navegador.js`: función de Playwright (`async page => …`). Requiere el simulador servido en `http://127.0.0.1:5310/` y recorre el ciclo completo a 393×660 y 1280×800.

## Cómo funciona

- **Tabla de modelos.** Cada fila es un botón: elige el modelo. La fila activa crece y va en vivo; las demás quedan apagadas y muestran lo que la teoría prevé para ese modelo (`estado.previstos`: ρ, «≈ Lq», «≈ Wq» y «Previsto»), hasta que se abren o se comparan los cuatro. Las cifras van en casillas, una por carácter (`casillas()`), y solo voltean las que cambian (Web Animations, dos golpes, 170 ms, en cascada de izquierda a derecha). La ocupación y la fila voltean; la espera y el reloj cambian sin animar, porque se mueven de continuo.
- **Anuncios.** `registrarEventos` convierte cada llegada, paso a servicio y salida en una línea con su minuto. Se muestran las dos últimas en el teléfono y las tres últimas en pantallas anchas. Al comparar, la llegada se anuncia una sola vez (es la misma en los cuatro lugares) y las salidas llevan su modelo.
- **Tablero recogido.** En el teléfono, con un panel o la guía abiertos, el tablero deja solo su encabezado y las filas encendidas: la cifra que se mueve sigue a la vista y la escena recupera sitio.
- **Narración.** Un solo reproductor para todos los pasos. `mostrarPaso()` lo pone a sonar y cerrar la guía lo detiene. La tecla de voz de la tarjeta silencia o vuelve a contar el paso; la elección se guarda en `localStorage`. Si el navegador bloquea el sonido, la guía sigue en silencio.
- **Geometría.** Un `ResizeObserver` mide el tablero y el andén y publica `--t-techo` y `--t-suelo`. `margenes()` devuelve los píxeles tapados por cada lado, incluidos el panel, la guía y la ficha visibles, para que la escena se encuadre en lo que queda libre. La raíz mantiene `pointer-events: none`; solo las bandas, las placas y la portada reciben punteros.
- **Registros.** Hasta 2.000 muestras por estación y tipo, y series de hasta 260 puntos. Se limpian al cambiar parámetros, modo, modelo, semilla o al reiniciar. Los saltos rápidos añaden puntos a las series, pero no inventan muestras de eventos omitidos. La vista previa de 2.000 servicios usa su propio RNG determinista.
- **Unidades.** Las tasas se editan en estudiantes por hora y se convierten a clientes por minuto al llamar a las acciones. Los tiempos se muestran en minutos. `Intl.NumberFormat('es-CO')` presenta los resultados.
- **Reinicios CSS.** Van dentro de `:where()` para que cualquier regla del tablero los venza.

## Verificación

`npm run build`, `npm test` y la prueba de navegador sobre el servidor de desarrollo. Medido el 2026-11-19: en un teléfono de 393×660 el tablero ocupa 190 px, el andén 96 px y la escena dispone de 343 px (334 px con la guía abierta); a 1280×800, 195, 142 y 423 px.
