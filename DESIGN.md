---
name: Simulador 3D de colas
description: "Tablero de terminal en verde institucional que enmarca una simulación 3D de cuatro modelos de colas."
colors:
  verde: "#0B750E"
  rojo: "#E81312"
  campo-hondo: "#075409"
  casilla: "#0a1d0c"
  tiza: "#ffffff"
  tiza-2: "#d3ebd4"
  filete: "rgba(255,255,255,.26)"
  placa: "#ffffff"
  placa-2: "#f0f5ee"
  tinta: "#222222"
  tinta-2: "#4b594e"
  regla: "#d5dcd2"
  placa-oscuro: "#141a15"
  placa-2-oscuro: "#1c241d"
  tinta-oscuro: "#eef1ec"
  tinta-2-oscuro: "#a9b6ab"
  regla-oscuro: "#2e3a30"
  acento-oscuro: "#4cb64f"
  sobre-acento-oscuro: "#08150a"
typography:
  display:
    fontFamily: "'Lato', Arial, 'Helvetica Neue', Helvetica, sans-serif"
    fontSize: "clamp(34px, min(11.5vw, 6.4vh), 60px)"
    fontWeight: 900
    lineHeight: 0.94
    letterSpacing: "-0.015em"
  headline:
    fontFamily: "'Lato', Arial, 'Helvetica Neue', Helvetica, sans-serif"
    fontSize: "13px"
    fontWeight: 900
    lineHeight: 1.12
    letterSpacing: "0.045em"
  title:
    fontFamily: "'Lato', Arial, 'Helvetica Neue', Helvetica, sans-serif"
    fontSize: "16px"
    fontWeight: 900
    lineHeight: 1.25
    letterSpacing: "normal"
  body:
    fontFamily: "'Lato', Arial, 'Helvetica Neue', Helvetica, sans-serif"
    fontSize: "14.5px"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "normal"
  label:
    fontFamily: "'Lato', Arial, 'Helvetica Neue', Helvetica, sans-serif"
    fontSize: "11px"
    fontWeight: 900
    lineHeight: 1
    letterSpacing: "0.07em"
  fila:
    fontFamily: "'Lato', Arial, 'Helvetica Neue', Helvetica, sans-serif"
    fontSize: "11.5px"
    fontWeight: 900
    lineHeight: 1
    letterSpacing: "0.05em"
  casilla:
    fontFamily: "'Lato', Arial, 'Helvetica Neue', Helvetica, sans-serif"
    fontSize: "16px"
    fontWeight: 900
    lineHeight: 1
    fontFeature: "'tnum'"
  nota:
    fontFamily: "'Lato', Arial, 'Helvetica Neue', Helvetica, sans-serif"
    fontSize: "12.5px"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  casilla: "2px"
  fila: "4px"
  tablero: "6px"
  tecla: "6px"
  placa: "12px"
spacing:
  entre-teclas: "6px"
  margen: "8px"
  banda: "10px"
  margen-ancho: "12px"
  placa: "16px"
  u: "clamp(14px, 1.1vw, 20px)"
components:
  tablero:
    backgroundColor: "{colors.verde}"
    textColor: "{colors.tiza}"
    rounded: "{rounded.tablero}"
    padding: "10px 10px 8px"
  anden:
    backgroundColor: "{colors.verde}"
    textColor: "{colors.tiza}"
    rounded: "{rounded.tablero}"
    padding: "8px 10px 10px"
  fila:
    backgroundColor: "transparent"
    textColor: "{colors.tiza}"
    typography: "{typography.fila}"
    padding: "3px 8px"
    height: "26px"
  fila-hover:
    backgroundColor: "rgba(255,255,255,.1)"
  fila-activa:
    backgroundColor: "{colors.campo-hondo}"
    textColor: "{colors.tiza}"
    rounded: "{rounded.fila}"
    height: "38px"
  fila-apagada:
    textColor: "{colors.tiza-2}"
  casilla:
    backgroundColor: "{colors.casilla}"
    textColor: "{colors.tiza}"
    typography: "{typography.casilla}"
    rounded: "{rounded.casilla}"
    padding: ".24em .08em .2em"
  casilla-colapso:
    backgroundColor: "{colors.rojo}"
    textColor: "{colors.tiza}"
  sello-colapso:
    backgroundColor: "{colors.rojo}"
    textColor: "{colors.tiza}"
    rounded: "3px"
    padding: "4px 8px 3px"
  tecla:
    backgroundColor: "transparent"
    textColor: "{colors.tiza}"
    typography: "{typography.label}"
    rounded: "{rounded.tecla}"
    padding: "0 12px"
    height: "38px"
  tecla-hover:
    backgroundColor: "rgba(255,255,255,.14)"
  tecla-clara:
    backgroundColor: "{colors.tiza}"
    textColor: "{colors.verde}"
    rounded: "{rounded.tecla}"
  tecla-clara-hover:
    backgroundColor: "{colors.tiza-2}"
  placa:
    backgroundColor: "{colors.placa}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.placa}"
    padding: "14px 16px 20px"
  tecla-placa:
    backgroundColor: "{colors.placa}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.tecla}"
    padding: "0 14px"
    height: "42px"
  tecla-placa-hover:
    backgroundColor: "{colors.placa-2}"
  tecla-placa-llena:
    backgroundColor: "{colors.verde}"
    textColor: "{colors.tiza}"
    rounded: "{rounded.tecla}"
  campo:
    backgroundColor: "{colors.placa}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.tecla}"
    padding: "0 38px 0 12px"
    height: "44px"
---

# Design System: Simulador 3D de colas

## Overview

**Creative North Star: "El Tablero de Terminal"**

La interfaz es el tablero de llegadas y salidas de una terminal. Cada modelo de colas es una fila viva del tablero y cada evento de la simulación es un anuncio en el andén. En el centro queda la escena 3D, que no pertenece a este sistema: la interfaz la enmarca y nunca la tapa.

Hay dos superficies y nada más. El tablero es esmalte verde institucional a plena superficie, con mayúsculas blancas en Lato Black y casillas oscuras partidas: lleva lo vivo y lo que se manda. La placa es esmalte blanco con tinta negra: lleva lo que se lee. El rojo no decora: sella el colapso.

Es una pieza de la Universidad de la Amazonia. El verde, el rojo y el negro son los del manual institucional, Lato es una de sus tipografías autorizadas y el logosímbolo va sin alterar sobre su placa blanca. El sistema rechaza la app de tarjetas blancas con un acento verde: aquí el verde es la superficie, no el adorno.

**Key Characteristics:**
- Dos bandas verdes fijas, tablero arriba y andén abajo, con la escena libre en el centro.
- Cifras en casillas, una por carácter, que voltean en dos golpes secos.
- La fila activa crece y manda; las demás quedan como contexto.
- Placas blancas flotantes para leer, ancladas a las bandas.
- Un verde, y un rojo con un solo significado.
- La misma interfaz en el teléfono y proyectada: la letra del tablero crece con la pantalla.

## Colors

Verde institucional a plena superficie, blanco y negro para leer, y un rojo reservado a un único hecho.

### Primary
- **Verde Esmalte Institucional** (#0B750E, `verde`): fondo del tablero, del andén, de la portada y de la cabecera de los paneles. Sobre placa clara es el acento: teclas llenas, pulgar del deslizador, pasos de la guía y trazo de lo observado en las gráficas.
- **Verde Hondo** (#075409, `campo-hondo`): fondo de la fila activa del tablero. Solo ese uso.
- **Verde de Noche** (#4cb64f, `acento-oscuro`): el mismo acento sobre placas oscuras, con texto `sobre-acento-oscuro` (#08150a). No toca el tablero.

### Estado
- **Rojo de Colapso** (#E81312, `rojo`): sella «Sin equilibrio», con texto blanco encima. No es un segundo acento.

### Neutral
- **Casilla** (#0a1d0c, `casilla`): fondo de cada casilla partida. Negro con un punto de verde.
- **Tiza** (#ffffff, `tiza`): texto y bordes sobre verde; relleno de la tecla clara.
- **Tiza Tenue** (#d3ebd4, `tiza-2`): texto secundario sobre verde: encabezados de columna, filas apagadas, minuto de cada anuncio y créditos.
- **Filete** (rgba(255,255,255,.26), `filete`): líneas de 1px entre las filas del tablero y de la portada.
- **Placa** (#ffffff, `placa`) y **Placa 2** (#f0f5ee, `placa-2`): fondo de las placas. El segundo tono es el hover de sus teclas y el fondo de los vacíos.
- **Tinta** (#222222, `tinta`): negro institucional. Texto de las placas y borde de 1,5px de sus teclas y campos.
- **Tinta 2** (#4b594e, `tinta-2`): notas, ayudas y datos secundarios.
- **Regla** (#d5dcd2, `regla`): divisores de 1px dentro de las placas y riel del deslizador.
- **Placas de noche** (`placa-oscuro` #141a15, `placa-2-oscuro` #1c241d, `tinta-oscuro` #eef1ec, `tinta-2-oscuro` #a9b6ab, `regla-oscuro` #2e3a30): los mismos papeles en tema oscuro.

### Named Rules
**The Dos Superficies Rule.** Todo vive sobre tablero (verde con tiza) o sobre placa (blanco con tinta). No existe una tercera superficie ni un tercer color de fondo.

**The Sello Único Rule.** El rojo dice «Sin equilibrio» y nada más: el sello de la fila, sus casillas de ocupación, la banda del andén y la alerta de Medidas. Nunca para énfasis, teclas ni decoración.

**The Tablero Siempre Verde Rule.** En tema oscuro el tablero, el andén, la portada y la cabecera de panel conservan `verde`. Solo cambian las placas.

**The Tiza Tenue Rule.** Sobre verde solo se escribe en `tiza` (contraste ≈ 5,9:1) o en `tiza-2` (≈ 4,7:1). `tiza-2` es el texto más tenue permitido; solo una tecla deshabilitada baja de ahí.

## Typography

**Display Font:** Lato (with Arial, Helvetica Neue, Helvetica, sans-serif)
**Body Font:** Lato (with Arial, Helvetica Neue, Helvetica, sans-serif)
**Label/Mono Font:** Lato Black con cifras tabulares. No hay fuente monoespaciada.

**Character:** Una sola familia en tres pesos (400, 700 y 900), incrustada en el archivo. El tablero habla en Black, en mayúsculas y con tracking; las placas hablan en frases normales. Lato es compromiso de marca: la autoriza el manual institucional.

### Hierarchy
- **Display** (900, clamp(34px, min(11.5vw, 6.4vh), 60px), line-height 0.94, -0.015em, mayúsculas): título de la portada. Desde 760px, clamp(48px, min(6.6vw, 11vh), 96px).
- **Headline** (900, 13px, line-height 1.12, 0.045em, mayúsculas): rótulo del tablero y cabecera de panel (14px). Desde 760px el rótulo mide 1,5 `u`.
- **Title** (900, 16px, line-height 1.25, sin mayúsculas): títulos dentro de las placas. Guía, 17px (20px desde 760px); ficha y pies de figura, 15px.
- **Body** (400, 14.5px, line-height 1.55): texto de lectura en las placas, con 68ch de ancho máximo. La guía usa 13.5px y 60ch.
- **Label** (900, 11px, line-height 1, 0.07em, mayúsculas): teclas del tablero. Las teclas de placa usan 11.5px y 0.06em; los encabezados de columna, 10px.
- **Fila** (900, 11.5px, line-height 1, 0.05em, mayúsculas): filas del tablero y anuncios del andén. La fila activa sube a 14px.
- **Casilla** (900, 16px, line-height 1, cifras tabulares): cifras vivas en casillas. 16px en la fila activa y 14px al comparar; en las demás filas hereda su tamaño.
- **Nota** (400, 12.5px, line-height 1.5, `tinta-2`): notas, ayudas y avisos dentro de las placas.

### Named Rules
**The Voz de Tablero Rule.** Mayúsculas en Black con tracking positivo para el tablero, el andén, las teclas y los encabezados de tabla. El texto que se lee en una placa va en frases normales.

**The Kendall Intacta Rule.** La notación de Kendall nunca se pasa a mayúsculas: «M/M/s» conserva su «s».

**The Escala U Rule.** Desde 760px la letra y las medidas del tablero son múltiplos de `u` (clamp(14px, 1.1vw, 20px)), con suelos de 11px o 12px. Las placas no escalan con `u`.

## Layout

La raíz es una capa transparente sobre la escena y no recibe punteros. Solo los reciben las bandas, las placas y la portada.

- **Bandas.** El tablero va arriba y el andén abajo, a 8px del borde (12px desde 760px) y respetando las áreas seguras del teléfono. Miden lo que pide su contenido.
- **Placas.** Se anclan a las bandas con `--t-techo` y `--t-suelo`, que la interfaz mide en vivo. En el teléfono salen a todo el ancho, justo sobre el andén, y el panel no pasa de 46svh. Desde 760px el panel se acopla a la derecha (410px), y la guía (344px) y la ficha (280px) flotan a la izquierda.
- **Tabla.** Encabezados y filas comparten una misma rejilla de columnas. En el teléfono son cuatro: modelo, lugar, ocupación y en fila. Desde 760px entran espera y estado; desde 960px, quién atiende; desde 1270px el rótulo se pone al lado de la tabla.
- **Recogido.** En el teléfono, con una placa abierta, el tablero queda en sus encabezados y sus filas encendidas, y el andén suelta los anuncios.
- **Anuncios.** Dos líneas en el teléfono y tres en pantallas anchas (dos si la ventana mide menos de 800px de alto).
- **Portada.** Diálogo a pantalla completa en una columna. Desde 900px, dos columnas: a la derecha, las cuatro rutas.
- **Ritmo.** 6px entre teclas, 8px de margen y entre celdas, 10px de relleno en las bandas y 16px de margen de lectura en las placas (20px desde 760px).

### Named Rules
**The Escena Libre Rule.** Ningún elemento ocupa el centro. Las bandas van a los bordes y las placas, a los lados o sobre el andén. La interfaz le dice a la escena cuánto tapa, para que se encuadre en lo que queda libre.

## Elevation & Depth

Esmalte plano: sin degradados, sin desenfoques y sin capas tonales apiladas. Una sola sombra ambiental despega las bandas y las placas de la escena. Dentro de cada superficie separan las líneas de 1px. El orden de apilado es corto: panel, luego guía y ficha, luego el menú del teléfono.

### Shadow Vocabulary
- **Sombra** (`box-shadow: 0 14px 34px rgba(8,36,12,.26)`; en tema oscuro, `0 14px 34px rgba(0,0,0,.55)`): bandas y placas.
- **Filete de carcasa** (`box-shadow: inset 0 0 0 1px rgba(255,255,255,.16)`): canto interior del tablero y del andén, sumado a la sombra.
- **Pulgar** (`box-shadow: 0 2px 7px rgba(8,36,12,.4)`): pulgar del deslizador.

### Named Rules
**The Una Sombra Rule.** Lo que flota sobre la escena lleva la misma sombra. Dentro de una banda o de una placa nada proyecta sombra, salvo el pulgar del deslizador.

## Shapes

El tablero es más recto que las placas. Casillas con canto de 2px; fila activa y banda de colapso, 4px; tablero, andén, teclas y campos, 6px; placas, 12px. No hay formas de píldora.

- **Bordes.** 1,5px en teclas y campos: blanco al 72% sobre verde y `tinta` sobre placa. Líneas de 1px para separar (`filete` y `regla`).
- **Casilla partida.** Una bisagra de 1px a media altura, detrás de la letra para no tacharla.
- **Sello.** Es el único elemento inclinado (-1,5°).
- **Logosímbolo.** Siempre dentro de una placa blanca cuadrada. No se recolorea, no se deforma y no se rota.
- **Iconos.** SVG propios en rejilla de 20px, con un trazo de 2px y extremos redondos. Solo reproducir lleva relleno.

## Components

### Buttons
Teclas rectas y firmes, en mayúsculas Black.
- **Shape:** canto de 6px y borde de 1,5px.
- **Tecla del tablero:** transparente, con texto `tiza` y borde blanco al 72%. Alto mínimo de 38px y relleno de 0 12px. El rótulo del teléfono usa una variante compacta de 32px. Desde 760px mide 2,9 `u`.
- **Tecla clara:** fondo `tiza` y texto `verde`. Es la tecla principal (pausar, empezar) y también el estado activado de cualquier tecla del tablero.
- **Tecla de placa:** fondo `placa`, con texto y borde `tinta`. Alto mínimo de 42px y relleno de 0 14px.
- **Tecla llena:** fondo de acento y texto blanco. Es la acción principal de una placa y el estado activado de una tecla de placa.
- **Solo icono:** cuadrada, del mismo alto que su tecla. En placa pierde el borde (cerrar).
- **Hover / Focus:** el hover pone un velo (blanco al 14% sobre verde, `placa-2` en placa, `tiza-2` en la clara). Al pulsar baja 1px. El foco es un contorno de 3px separado 2px: `tiza` sobre verde y acento sobre placa. Deshabilitada, opacidad .45 (.35 en placa). El color cambia en 120ms.

### Cards / Containers
Placas: lo que se lee, flotando sobre la escena.
- **Corner Style:** 12px.
- **Background:** `placa` (`placa-oscuro` en tema oscuro).
- **Shadow Strategy:** la sombra única (ver Elevation & Depth).
- **Border:** ninguno.
- **Internal Padding:** 14px 16px 20px en el panel (18px 20px 24px desde 760px); de 10px a 16px en guía y ficha.
- **Panel:** cabecera verde en voz de tablero, con su tecla de cerrar, y cuerpo con scroll propio.
- **Guía:** placa pequeña y flotante: título, texto, y un pie con el paso, la barra de pasos, anterior y «Siguiente». Junto a la equis lleva la tecla de voz: tecla de placa de solo icono, llena de acento mientras la narración está activa (el altavoz late mientras suena) y sin relleno, con el altavoz tachado, cuando está en silencio.
- **Ficha:** datos de lo que se tocó en la escena. Se oculta mientras hay un panel o la guía.
- **Entrada:** un único gesto de 220ms con cubic-bezier(.16,1,.3,1): sube 10px y aparece.

### Inputs / Fields
- **Campo:** desplegable de 44px, con borde de 1,5px `tinta`, canto de 6px, Lato 700 de 14px y flecha propia a la derecha.
- **Deslizador:** riel de 4px en `regla` y pulgar cuadrado de 24px con canto de 6px, en acento y con borde de 3px del color de la placa. Encima van el nombre (13px, `tinta-2`), el valor (900, 22px, cifras tabulares) y la ayuda (12.5px).
- **Desplegable del tablero:** la velocidad es una tecla del tablero con flecha blanca.
- **Focus:** el mismo contorno de 3px.

### Navigation
Los accesos del andén son una fila de teclas del tablero que abren placas. La abierta pasa a tecla clara. En el teléfono solo se ven «Guía» y «Más»; «Más» abre sobre el andén una placa con las demás, como teclas de placa de 42px sin borde. Desde 760px se ven todas, sobre un filete.

### Tabla de modelos
Cada fila es un botón que elige su modelo. La activa crece (38px de alto, letra de 14px y casillas de 16px) sobre `campo-hondo`. Las apagadas van en `tiza-2` y muestran lo que prevé la teoría, marcado con «≈». El hover pone un velo blanco al 10%. Al comparar los cuatro, ninguna crece y todas van en vivo con casillas de 14px.

### Casillas partidas
Una casilla por carácter, con fondo `casilla`, cifra blanca y 1px de separación. Solo voltean las que cambian: dos golpes secos (`steps`), 170ms, en cascada de 30ms de izquierda a derecha. Voltean la ocupación y la fila; la espera y el reloj cambian sin animar, porque se mueven de continuo. En la portada voltean una vez al abrir (190ms, cascada de 40ms). Con `prefers-reduced-motion` no voltea nada.

### Anuncios del andén
Una línea por evento: el minuto en cuatro cifras y el texto en voz de fila. La más reciente va en `tiza`; las demás, en `tiza-2`. Una línea no parte: se corta con puntos suspensivos. La nueva voltea como una casilla, como mucho una vez cada 600ms.

### Sello de colapso
Etiqueta roja con texto blanco en Black, canto de 3px e inclinada -1,5°, en la columna de estado de la fila sin equilibrio. La acompañan sus casillas de ocupación en rojo y una banda roja a todo el ancho del andén. Las cifras no se borran: quedan selladas.

### Portada
Un tablero a pantalla completa: el logosímbolo en su placa, el título en Display, las cuatro rutas (Kendall en casillas y su lugar del campus), los créditos entre filetes y dos teclas, una clara y una de contorno.

## Do's and Don'ts

### Do:
- **Do** poner lo vivo y lo que se manda sobre verde con `tiza`, y lo que se lee sobre placa con `tinta`.
- **Do** escribir las cifras vivas en casillas, una por carácter y con cifras tabulares.
- **Do** hacer crecer la fila activa y dejar las demás como contexto en `tiza-2`.
- **Do** anclar cada placa a `--t-techo` y `--t-suelo` y dejar el centro para la escena.
- **Do** separar con líneas de 1px: `filete` sobre verde y `regla` en placa.
- **Do** usar el contorno de foco de 3px: `tiza` sobre verde y acento sobre placa.
- **Do** mostrar el logosímbolo siempre sobre su placa blanca, sin recolorear, deformar ni rotar.
- **Do** respetar `prefers-reduced-motion`: sin volteo, sin entrada y sin transiciones.
- **Do** comprobar cada pantalla en el teléfono (393×660) y proyectada.

### Don't:
- **Don't** usar el rojo para otra cosa que «Sin equilibrio». La leyenda de espera del panel «Qué estás viendo» muestra colores de la escena, no de la interfaz.
- **Don't** oscurecer el tablero en tema oscuro: solo cambian las placas.
- **Don't** añadir un tercer color de fondo ni mostrar muchos colores a la vez.
- **Don't** tapar la escena en el teléfono ni convertir la guía en un panel grande: la guía es una placa pequeña y flotante.
- **Don't** construir tarjetas blancas con un acento verde: eso «parece plantilla».
- **Don't** añadir más movimiento: solo existen el volteo de las casillas, la entrada única de cada placa y el cambio de color de 120ms en teclas y filas.
- **Don't** usar degradados, desenfoques ni sombras dentro de una superficie.
- **Don't** usar glifos Unicode como iconos: los iconos son SVG propios de 20px con trazo de 2px.
- **Don't** pasar a mayúsculas la notación de Kendall ni el texto de lectura de una placa.
- **Don't** cambiar Lato por otra familia: es compromiso de marca.
