# Simulador 3D de colas

**Materia:** Modelos Probabilísticos y Simulación  
**Docente:** Sergio Darío Barón Porras  
**Universidad:** Universidad de la Amazonia  
**Periodo:** 2026-2  
**Autores:** Sergio Mosquera y Mateo Torres Guerrero

## 1. Qué es y para qué sirve

El simulador muestra clientes que llegan, esperan en una fila, reciben un servicio y salen. Permite estudiar cuatro modelos de teoría de colas: M/M/1, M/M/s, M/D/1 y M/G/1. Cada modelo es un lugar del campus de la Universidad de la Amazonia: la cafetería, Registro y Control, carnetización o el consultorio de Bienestar Universitario. Los clientes son estudiantes.

Se pueden cambiar las llegadas, la duración del servicio y los parámetros que admite cada modelo. La pantalla compara las medidas observadas con sus valores teóricos. Sirve para explorar cómo la capacidad y la variabilidad afectan la espera, y para distinguir una realización aleatoria de un promedio de equilibrio.

## 2. Cómo abrirlo

En línea, sin descargar nada: **https://simulador-colas-3d-w1hcze-656d34-173-212-209-197.sslip.io/**. Sirve en computador y en celular.

Sin internet: abre **`Simulador-Colas-3D.html`** con doble clic. Es un solo archivo que contiene el programa, los estilos y la escena. No requiere instalación ni conexión a internet para usarlo. Necesita un navegador actual con **WebGL 2** habilitado.

En el celular, guarda el mismo archivo y ábrelo en un navegador con WebGL 2. La interfaz se adapta a una pantalla estrecha. La vista previa de una aplicación de archivos puede ser distinta del navegador; la compatibilidad en un teléfono físico no se verificó en esta entrega.

Para trabajar con el código fuente se necesita Node.js y npm. Desde la carpeta del proyecto:

```sh
npm install
npm run dev
npm test
npm run validar
npm run build
```

`npm install` descarga las dependencias. `npm run dev` inicia Vite; abre la dirección local que indique la terminal. `npm test` ejecuta las pruebas del núcleo. `npm run validar` genera las tablas de validación. `npm run build` crea `dist/index.html` y lo copia a `Simulador-Colas-3D.html` en la raíz. La instalación inicial sí necesita acceso a las dependencias; el archivo final funciona sin ellas.

## 3. Primeros dos minutos

Al abrir aparece la portada: el título, los cuatro modelos con su lugar del campus, la materia, el docente y dos teclas. **«Empezar el recorrido guiado»** abre la guía; **«Explorar por mi cuenta»** la cierra. La portada sale una vez por sesión del navegador. Si eliges explorar:

1. Mira el tablero de arriba. La fila encendida es **M/M/1**, la cafetería del campus. Al abrir sin parámetros especiales la simulación ya corre. Si está detenida, pulsa **«Seguir»**.
2. Mira el andén de abajo: anuncia cada llegada y cada salida con su minuto, como en una terminal.
3. Pulsa **«Guía»**. Usa **«Siguiente»** para conocer las llegadas, la fila, el servicio y la salida. Las zonas correspondientes se resaltan en la escena y una voz explica cada paso.
4. Mira la casilla **«Ocupación»** de la fila encendida. Compara cuántos estudiantes llegan con la capacidad disponible. Una fila puede formarse aunque la ocupación sea menor que el 100 %.
5. Abre **«Controles»** (en el celular, dentro de **«Más»**), prueba **«Tranquilo»** y después **«Hora pico»**. Cierra el panel con la equis para ver la escena completa.
6. Abre **«Medidas»**. Distingue las columnas **«Simulado»** y **«Teoría»**. Una corrida corta puede alejarse del promedio teórico.

La guía tiene once pasos y termina comparando los cuatro modelos. La flecha retrocede y la equis la cierra. Puedes volver a empezar desde **«Guía»**.

**La guía se oye.** Cada paso trae una narración de 13 a 19 segundos que explica, con otras palabras, lo que muestra la pantalla. Empieza sola al abrir el paso. La tecla del altavoz, junto a la equis, la silencia; al volver a pulsarla cuenta el paso desde el principio. La elección se recuerda si el navegador permite almacenamiento local. Los audios van dentro del archivo, así que también suenan sin internet. Sube el volumen del equipo antes de empezar: en el celular en modo silencio puede no oírse.

La guía es una tarjeta pequeña que flota sobre la escena, sin taparla: en el celular va encima del andén y en el computador arriba a la izquierda.

## 4. La pantalla

La interfaz es el tablero de llegadas y salidas de una terminal. Arriba está el **tablero**, con una fila por modelo. Abajo está el **andén**, con los anuncios y las teclas. En medio queda la escena 3D. Todo lo que se lee con calma (paneles, guía y fichas) va en placas blancas.

### El tablero

![Vista de M/M/1](img/vista-mm1.jpg)

A la izquierda están el logosímbolo de la universidad, el título, la materia y el docente. La tecla **«Los 4»** compara los cuatro modelos a la vez; púlsala otra vez, o toca una fila, para volver a uno solo. La tecla de la luna cambia al tema oscuro y la del sol vuelve al claro. El tema se recuerda si el navegador permite almacenamiento local.

Cada fila de la tabla es un modelo y es también su botón: tócala para verlo. La fila elegida se enciende, crece y va **en vivo**: cuenta lo que pasa ahora en la escena. Las demás quedan apagadas y muestran lo que la **teoría prevé** para ese modelo con sus propios parámetros, marcado con **≈** y con el estado **«Previsto»**. Así ninguna fila queda en blanco y se pueden comparar los cuatro modelos de un vistazo antes de abrirlos.

| Columna | Qué muestra |
|---|---|
| Modelo | La notación de Kendall: M/M/1, M/M/s, M/D/1 o M/G/1. |
| Lugar | El lugar del campus que lo representa. |
| Atiende · duración | Quién atiende y cómo es la duración del servicio: al azar, fija o variable. |
| Ocupación | La ocupación ρ que predice la teoría, en porcentaje. |
| En fila | Cuántos estudiantes esperan en este momento. En una fila apagada, cuántos prevé la teoría en promedio (≈ Lq). |
| Espera, min | La espera media en fila medida hasta ahora (Wq). En una fila apagada, la que prevé la teoría (≈ Wq). |
| Estado | «Estable» en la fila en vivo, «Previsto» en las apagadas o el sello rojo «Sin equilibrio». |

Las cifras van en casillas negras, como las de un tablero mecánico: cuando la ocupación o la fila cambian, las casillas voltean de izquierda a derecha. Las de la fila en vivo son las más grandes del tablero. Si llegan más estudiantes de los que se pueden atender, la ocupación se pone en rojo, la fila lleva el sello **«Sin equilibrio»** y el andén lo avisa.

![Comparación de los cuatro modelos](img/vista-comparar.jpg)

Al comparar, las cuatro filas se encienden y reciben a los mismos estudiantes a las mismas horas, con la misma duración media: lo único que cambia es cómo se atiende.

La escena ocupa el espacio libre. Arrastra para girar la cámara y usa la rueda o el gesto de pellizcar para acercarte. Toca una persona o un servidor para abrir su ficha. La de un estudiante en fila muestra cuándo llegó, su puesto y cuánto lleva esperando. Durante el servicio muestra la espera que tuvo, el tiempo transcurrido y lo que falta. La ficha se cierra con su equis.

### El andén

Arriba a la izquierda salen los **anuncios**, el más reciente primero, cada uno con su minuto simulado:

- **«Llega 125 · queda 3.º en la fila»** o **«Llega 125 · pasa directo»**.
- **«Pasa 121 · esperó 3,8 min»**, con la ventanilla cuando hay varias.
- **«Sale 119 · 8,9 min en total»**.

Al comparar, cada llegada se anuncia una sola vez, porque es la misma en los cuatro lugares, y cada salida dice de qué modelo es.

Las teclas del mando:

- **«Pausar» / «Seguir»** detiene o continúa el reloj. La barra espaciadora hace lo mismo cuando el foco no está en un control.
- El selector de velocidad ofrece **1, 2, 4, 8, 16 y 60 min/s**: minutos simulados por segundo real.
- **«Minuto»** es el reloj de la simulación.
- **«8 h»** avanza ocho horas simuladas de golpe.
- **«Reiniciar»** vuelve al minuto cero con la misma tanda aleatoria.

Los accesos son **«Guía»**, **«Qué veo»**, **«Controles»**, **«Medidas»**, **«Gráficas»**, **«Fórmulas»** y **«Glosario»**. **«Guía»** muestra la tarjeta flotante del recorrido; los demás abren un panel cada vez, a la derecha. Usa la equis o Escape para cerrarlo.

**«Qué veo»** explica el modelo, su notación y los colores de espera. Sus teclas **«Llegadas»**, **«Fila»**, **«Servicio»** y **«Salida»** resaltan la zona correspondiente; un segundo toque quita el resaltado.

### En el celular

![Interfaz en el celular](img/movil.jpg)

En pantallas estrechas el tablero y el andén se reducen para que la escena conserve la mayor parte de la pantalla:

- La tabla deja cuatro columnas: modelo, lugar, ocupación y fila. La espera y el estado están en **«Medidas»**.
- La materia, el docente y la universidad están en la portada, en **«Qué veo»** y al final del **«Glosario»**.
- El andén muestra los dos últimos anuncios, la pausa, la velocidad y el reloj. **«Adelantar 8 horas»** y **«Reiniciar»** están dentro de **«Controles»**.
- **«Más»** despliega las herramientas: qué veo, controles, medidas, gráficas, fórmulas y glosario. El panel sale como hoja inferior.
- Con un panel o la guía abiertos, el tablero se recoge a la fila encendida, para que la cifra que mueves siga a la vista, y el andén deja solo los accesos.
- Si la configuración no tiene equilibrio, la ocupación se pone en rojo y el andén lo avisa: «Sin equilibrio: la fila crece sin parar».

Medido a 393×660, el tamaño visible de un iPhone con las barras de Safari: el tablero ocupa 190 px, el andén 96 px y la escena dispone de 343 px de alto. Con la guía abierta la escena conserva 334 px.

### Controles

![Panel de controles](img/panel-controles.jpg)

El panel se titula **«Prueba otra situación»**. Estos son sus controles:

| Texto visible | Qué modifica |
|---|---|
| «Llegan en promedio … estudiantes por hora» | La tasa λ: de 1 a 60 por hora. |
| «Atender a cada uno toma en promedio … minutos» | La duración media: de 1 a 15 minutos. También muestra μ por hora y por servidor. |
| «Ventanillas que atienden» | De 1 a 6 ventanillas en M/M/s. También aparece al comparar. |
| «Forma del tiempo de servicio» | La distribución de M/G/1: Gamma, Uniforme, Log-normal o Dos tipos de trámite. |
| «Variabilidad del servicio» | El coeficiente de variación cv y su desviación estándar σ. Su rango depende de la forma elegida. |

Los controles de forma y variabilidad aparecen en M/G/1 y en comparación. La vista **«Así pueden variar las consultas»** es un histograma de 2.000 muestras independientes; abrirla no cambia los estudiantes de la simulación.

**«Tranquilo»**, **«Hora pico»** y **«Colapso»** buscan ocupaciones de 0,5, 0,9 y 1,1, respectivamente. Al comparar, se usa como referencia la capacidad de los modelos con un servidor; M/M/s dispone de capacidad adicional. Para respetar los límites de los deslizadores, el escenario puede ajustar también la duración media: revisa ambos controles.

En **«Repite el experimento»** están **«Reiniciar»**, **«Otra tanda aleatoria»**, **«Adelantar 8 horas»** y **«Adelantar 1.000 horas»**. La nueva tanda vuelve al minuto cero con otra semilla. Reiniciar conserva la semilla y repite el experimento. El salto de 1.000 horas hace pasar miles de estudiantes de golpe: sirve para ver cómo lo simulado se acerca a la teoría sin esperar.

### Medidas

![Panel de medidas](img/panel-medidas.jpg)

**«Simulación frente a teoría»** muestra L, Lq, W, Wq, ρ, P0 y la probabilidad de esperar. Cada fila tiene nombre llano, símbolo, valor simulado, valor teórico y diferencia **simulado menos teórico**. Las probabilidades y la ocupación se muestran como porcentajes. Los minutos observados indican el tiempo de la medición vigente.

**«Sin datos»** indica que aún no hay observaciones suficientes para esa medida. **«Sin equilibrio»** indica que la configuración no tiene valores teóricos estacionarios. No son lo mismo.

### Gráficas

![Panel de gráficas](img/panel-graficas.jpg)

**«Mira cómo cambia»** permite escoger la **«Estación que observas»**. Presenta:

- Clientes presentes en el sistema a lo largo del tiempo, con L teórica como referencia.
- Espera media Wq observada, con su referencia teórica cuando hay equilibrio.
- Histogramas de los tiempos entre llegadas y de los servicios registrados durante la reproducción.
- Probabilidades observadas de tener n clientes frente a P(n), cuando el motor proporciona esa distribución: M/M/1 y M/M/s estables.
- En comparación, barras de Lq y Wq para los cuatro modelos.

El trazo continuo o las barras representan observaciones; los guiones representan la teoría. Los ejes indican clientes, minutos o probabilidad. La comparación P(n) usa los estados individuales **n = 0…19**: el motor agrupa «20 o más» en una celda observada y esa celda no equivale a P(20).

Los histogramas conservan hasta 2.000 muestras por tipo y estación. Los saltos de ocho horas actualizan las medidas del motor, pero no añaden muestras a esos histogramas. Las series conservan hasta 260 puntos; después de un salto unen los puntos disponibles, sin mostrar lo que ocurrió entre ellos.

### Fórmulas, glosario y guía

![Panel de fórmulas](img/panel-formulas.jpg)

**«Las cuentas, paso a paso»** sustituye los parámetros actuales en las fórmulas y muestra los resultados teóricos del motor. **«Modelo del tablero»** permite elegir la estación al comparar. Las tasas de las operaciones se expresan por minuto; los números visibles están redondeados.

**«Glosario»** abre **«Palabras para entender»**. Toca una palabra para desplegar su definición. **«Guía»** muestra la tarjeta flotante del recorrido descrito en la sección 3.

## 5. Cómo leer la escena 3D

Cada estación tiene cuatro zonas, rotuladas **«ENTRADA»**, **«FILA»**, **«SERVICIO»** y **«SALIDA»**. El cliente llega por la entrada, espera si no hay un servidor libre, recibe el servicio y sale. En pantallas estrechas, con un solo modelo, el cartel con la notación no se dibuja sobre la escena y los rótulos secundarios se ocultan: el modelo se lee en la fila encendida del tablero.

En la fila rige FIFO: el primero que llega es el primero que comienza a ser atendido. Si hay varias ventanillas, una atiende al primero de la fila cuando queda libre. Dos clientes pueden terminar en un orden distinto del de llegada.

El color de la ropa usa la escala compartida `ESCALA_ESPERA`. Mientras el cliente espera en fila, verde corresponde a una espera nula, amarillo al punto intermedio y rojo a tres veces el servicio medio o más. La escala depende de la duración media elegida. La escena calcula el color con el tiempo desde la llegada; una vez en servicio ese tiempo continúa avanzando.

**«Próxima llegada … min»** muestra cuánto falta para la siguiente llegada ya sorteada. Una barra representa el progreso del intervalo entre la última llegada y la próxima. No significa que las llegadas sean periódicas.

Cada servidor informa si está **«LIBRE»** u **«OCUPADO»**. Cuando está ocupado muestra **minutos restantes / duración total**. La barra de servicio representa la fracción que falta y se acorta al avanzar el reloj. Una lámpara también distingue libre y ocupado. En vistas compactas las ventanillas se identifican como V1, V2 y así sucesivamente.

La escena dibuja hasta **28 personas en fila** por estación. El rótulo **«+N más»** cuenta quienes esperan además de las personas visibles. No son clientes descartados: siguen en el motor y en las medidas. En la comparación móvil se ocultan varios rótulos secundarios, incluido este contador, para dejar espacio a los modelos y sus estados; consulta las medidas o abre una estación para ver más detalle.

### Identidad de la Universidad de la Amazonia

La interfaz y la escena usan la identidad de la universidad, tomada de su Manual de Imagen e Identidad Institucional (versión 2):

- **Colores principales:** verde `#0B750E` (Pantone 356 C), rojo `#E81312` (185 C) y negro tipográfico `#222222`.
- **Verde y blanco:** el tablero y el andén son verde institucional a plena superficie, con letras blancas; lo que se lee va en placas blancas con tinta negra. Los cuatro modelos comparten el verde: se distinguen por su nombre y su lugar.
- **El rojo solo sella el colapso:** la ocupación en rojo, el sello «Sin equilibrio» y el aviso del andén. En la escena, el color queda para la espera de cada estudiante y el estado de cada servidor.
- **Color de la espera:** verde claro 361 C, amarillo 143 C y rojo institucional.
- **Tipografía:** Lato, una de las familias que el manual autoriza. Va dentro del archivo, sin pedirla a internet.
- **Logosímbolo:** el oficial del sitio de la universidad, en el tablero y en la portada, siempre sobre una placa blanca y sin cambiar sus colores ni sus proporciones.
- **Tema oscuro:** el tablero y el andén conservan el verde institucional; solo se oscurecen las placas y la escena.

En la escena, las palmas, las materas y el tucán posado en el arco de entrada son ambientación del campus amazónico; el tucán es el ave del logosímbolo. Los estudiantes llevan morral. Nada de eso cambia la simulación.

## 6. Los cuatro modelos

### Notación de Kendall y relaciones comunes

La notación **A/S/c** se lee de izquierda a derecha:

- **A:** cómo llegan los clientes.
- **S:** cómo se distribuye la duración del servicio.
- **c:** cuántos servidores atienden en paralelo.

**M** significa markoviano: en las llegadas se usa un proceso de Poisson, con tiempos entre llegadas exponenciales; en el servicio significa duración exponencial. **D** significa determinista, siempre igual. **G** significa general. **1** indica un servidor; **s**, un número de servidores.

λ es la tasa media de llegada y μ es la tasa media de servicio **por servidor**. Ambas deben expresarse en la misma unidad. Si el servicio medio es E[S], entonces μ = 1/E[S]. Con s servidores:

```text
ρ = λ/(s·μ)
```

En los modelos de un servidor, s = 1. Las fórmulas de equilibrio requieren **ρ < 1**. Si ρ ≥ 1 no hay distribución estacionaria; con ρ > 1 la demanda supera la capacidad y la fila tiende a crecer.

Las relaciones comunes de equilibrio son:

```text
L  = λ·W                Lq = λ·Wq
W  = Wq + 1/μ           L  = Lq + λ/μ
```

L y Lq son cantidades medias de clientes; W y Wq son tiempos medios. P0 es la probabilidad de un sistema vacío. P(esperar) es la probabilidad de que un cliente deba esperar antes de iniciar servicio.

### M/M/1: cafetería del campus

Representa llegadas de Poisson, un cajero y servicio exponencial. La metáfora es la única caja de la cafetería: muchos pagos son breves y algunos tardan mucho. Observa cómo se forman filas aunque la capacidad media supere las llegadas.

```text
ρ = λ/μ
Lq = ρ²/(1 − ρ)          L = ρ/(1 − ρ)
Wq = ρ/(μ − λ)          W = 1/(μ − λ)
P0 = 1 − ρ              P(esperar) = ρ
```

### M/M/s: Registro y Control

Representa una fila única para varias ventanillas iguales, como las de los trámites de matrícula. Las llegadas son de Poisson y los servicios son exponenciales. Mira qué sucede al añadir una ventanilla manteniendo las mismas llegadas y el mismo tiempo medio por atención.

Con a = λ/μ y ρ = a/s, la fórmula de Erlang C da la probabilidad de esperar:

```text
P0 = [ Σ(n = 0…s−1) aⁿ/n! + aˢ/(s!·(1 − ρ)) ]⁻¹
C = P(esperar) = aˢ·P0/[s!·(1 − ρ)]
Lq = P0·aˢ·ρ/[s!·(1 − ρ)²]
Wq = Lq/λ               W = Wq + 1/μ
L = Lq + a
```

### M/D/1: carnetización

Una impresora de carnés tarda exactamente lo mismo con cada estudiante. En la escena, el carné sale por la bandeja a medida que avanza el servicio. Las llegadas siguen siendo aleatorias. Observa servicios de igual duración y compara la fila con M/M/1 usando la misma λ y μ.

```text
ρ = λ/μ
Lq = ρ²/[2(1 − ρ)]      P0 = 1 − ρ
P(esperar) = ρ
Wq = Lq/λ               W = Wq + 1/μ
L = Lq + ρ
```

Su fila **teórica media** es exactamente la mitad de la de M/M/1 con la misma ocupación. Las filas visibles de dos corridas no tienen por qué guardar esa proporción en cada instante.

### M/G/1: Bienestar Universitario

En el consultorio de Bienestar Universitario un médico atiende consultas de duración variable. Se puede elegir su distribución y su cv, el cociente entre la desviación estándar σ y la duración media. La fórmula de Pollaczek–Khinchine usa la media y la variabilidad del servicio:

```text
ρ = λ/μ                 cv = σ·μ
Lq = (λ²·σ² + ρ²)/[2(1 − ρ)]
   = ρ²·(1 + cv²)/[2(1 − ρ)]
P0 = 1 − ρ              P(esperar) = ρ
Wq = Lq/λ               W = Wq + 1/μ
L = Lq + ρ
```

A igual media y cv, esta fila media no depende de la forma exacta elegida. Con cv = 0 el servicio es constante y coincide con M/D/1. Con cv = 1 las medidas medias anteriores coinciden con las de M/M/1; eso no convierte cualquier distribución en exponencial. En la familia Gamma implementada, cv = 1 sí produce servicio exponencial.

| Forma elegible | Rango de cv | Interpretación |
|---|---:|---|
| Gamma | 0 a 2 | Familia flexible entre servicio constante, exponencial y otras formas. |
| Uniforme | 0 a 0,57 | Duraciones entre un mínimo y un máximo, equiprobables. |
| Log-normal | 0 a 2 | Muchas duraciones cortas y algunas muy largas. |
| Dos tipos de trámite | 0 a 1,9 | 80 % de trámites rápidos y 20 % lentos. |

El caso predeterminado tiene λ = 10 clientes/h, servicio medio de 5 min y σ = 3 min: ρ = 0,8333, Lq = 2,83 clientes, Wq = 17 min, W = 22 min y L = 3,67 clientes, con redondeo.

### Comparación con las mismas tasas

Esta tabla se obtuvo ejecutando `calcularTeoria` del proyecto el 19 de noviembre de 2026. Se fijaron **λ = 10 clientes/h**, **servicio medio = 5 min** y, para M/M/s, **s = 2**. M/G/1 usa Gamma con **cv = 0,6**, equivalente a σ = 3 min. Son los parámetros comunes iniciales del modo de comparación, no los predeterminados individuales de M/M/s.

| Modelo | s | ρ | Lq, clientes | L, clientes | Wq, min | W, min |
|---|---:|---:|---:|---:|---:|---:|
| M/M/1 | 1 | 0,8333 | 4,1667 | 5,0000 | 25,0000 | 30,0000 |
| M/M/s | 2 | 0,4167 | 0,1751 | 1,0084 | 1,0504 | 6,0504 |
| M/D/1 | 1 | 0,8333 | 2,0833 | 2,9167 | 12,5000 | 17,5000 |
| M/G/1 | 1 | 0,8333 | 2,8333 | 3,6667 | 17,0000 | 22,0000 |

| Modelo | P0 | P(esperar) |
|---|---:|---:|
| M/M/1 | 0,1667 | 0,8333 |
| M/M/s, s = 2 | 0,4118 | 0,2451 |
| M/D/1 | 0,1667 | 0,8333 |
| M/G/1, cv = 0,6 | 0,1667 | 0,8333 |

Para reproducirla, ejecuta desde la raíz:

```sh
node --input-type=module -e "import {calcularTeoria} from './src/nucleo/index.js'; for (const modelo of ['mm1','mms','md1','mg1']) console.log(modelo, calcularTeoria({modelo,lambda:10/60,mu:12/60,servidores:modelo==='mms'?2:1,servicio:{tipo:'gamma',cv:0.6}}));"
```

## 7. Experimentos sugeridos

### 1. Superar la capacidad

Selecciona M/M/1, fija un servicio medio de 5 minutos y pulsa **«Colapso»**. Mira el mensaje de ocupación y avanza con **«Adelantar 8 horas»**. No habrá valores teóricos de equilibrio. La fila puede bajar por momentos, pero no tiene un promedio estacionario al que converger.

Comprobación con el motor, λ = 13,2/h, μ = 12/h y semilla 2026: ρ = 1,1; había 17 clientes en fila a los 480 minutos y 64 a los 4.800 minutos. Una tanda distinta puede mostrar otras cantidades.

### 2. Quitar variabilidad sin cambiar la media

Pulsa **«Los 4»**, fija 10 llegadas/h y servicio medio de 5 minutos. En **«Medidas»**, compara M/M/1 y M/D/1. Sus Lq teóricas son 4,1667 y 2,0833 clientes; sus Wq son 25 y 12,5 minutos. La mitad corresponde a los promedios teóricos, no a cada fila instantánea.

### 3. Cambiar la variabilidad en el consultorio

Selecciona M/G/1, usa 10 llegadas/h, servicio medio de 5 minutos y forma **«Gamma»**. Mueve cv a 0, luego a 1 y después a 2. Consulta **«Medidas»** o **«Fórmulas»** después de cada cambio. El motor calcula Wq teóricas de 12,5, 25 y 62,5 minutos, respectivamente. La ocupación sigue siendo 0,8333: la media no cambió, pero la espera sí.

### 4. Añadir una ventanilla

Selecciona M/M/s. Fija 10 llegadas/h y servicio medio de 5 minutos. Compara **«Servidores»** = 1 y = 2. La Wq teórica pasa de 25 a 1,0504 minutos; ρ pasa de 0,8333 a 0,4167. Estás aumentando la capacidad total, porque μ sigue siendo la capacidad de cada servidor. Cambiar el número de servidores reinicia esa estación.

### 5. Observar más tiempo

Usa el caso predeterminado de M/G/1 y pulsa **«Reiniciar»**. Abre **«Medidas»** y repite **«Adelantar 8 horas»** desde Controles, o cierra el panel y usa **«+8 h»**. Compara Wq simulada con 17 minutos de teoría. Más tiempo no garantiza que cada salto mejore la diferencia.

Comprobación independiente del motor con semilla 2026:

| Saltos de 8 h | Minutos simulados | Lq simulada | Wq simulada, min |
|---|---:|---:|---:|
| 1 | 480 | 2,66435 | 17,27020 |
| 10 | 4.800 | 1,93937 | 11,87370 |
| 100 | 48.000 | 2,56893 | 15,51646 |
| 1.000 | 480.000 | 2,84323 | 17,11498 |

La convergencia observada no es monótona. El final se aproxima a Lq = 2,83333 y Wq = 17 min. Estas corridas del motor avanzaron sin tiempo adicional entre saltos; la reproducción de la pantalla puede añadir minutos si no se pausa.

Para no pulsar cien veces, usa **«Adelantar 1.000 horas»** en Controles. Comprobado en el navegador con el caso predeterminado de M/G/1 y la semilla 2026: tras un solo salto había 9.925 clientes atendidos, con Wq simulada de 16,26 min frente a 17,00 de teoría y Lq de 2,69 frente a 2,83. El mismo salto al comparar los cuatro dejó Lq simulada y teórica en 4,14 y 4,17 (M/M/1), 0,17 y 0,18 (M/M/s con 2 servidores), 1,99 y 2,08 (M/D/1) y 2,69 y 2,83 (M/G/1).

### 6. Separar el azar de las diferencias del modelo

Pulsa **«Los 4»** y después **«Reiniciar»**. Mantén iguales las llegadas y el servicio medio. Observa las barras de Lq y Wq en **«Gráficas»**. Las estaciones comparten la secuencia de llegadas, pero pueden tener servicios y cantidades de servidores distintos.

La comprobación del motor con λ = 10/h, semilla 2026 y 480 minutos produjo **76 llegadas en cada modelo**, con identificadores y tiempos de llegada idénticos. **«Otra tanda aleatoria»** cambia la tanda de las cuatro estaciones a la vez.

## 8. Simulado frente a teórico

El motor avanza de evento en evento: llegada o final de servicio. Entre eventos conoce cuántas personas esperan y cuántos servidores están ocupados. Así puede medir promedios en el tiempo sin aproximarlos mediante fotografías de la pantalla.

| Medida | Cómo se obtiene en la simulación |
|---|---|
| L | Área de clientes en el sistema por minutos, dividida por el tiempo observado. |
| Lq | Área de clientes en fila por minutos, dividida por el tiempo observado. |
| ρ | Tiempo acumulado de servidores ocupados, dividido por el tiempo observado y el número de servidores. |
| P0 | Tiempo con el sistema vacío, dividido por el tiempo observado. |
| W | Tiempo total en el sistema de los clientes que ya salieron, dividido por la cantidad de salidas. |
| Wq | Espera acumulada de los clientes que ya comenzaron servicio, dividida por la cantidad de inicios. |
| P(esperar) | Fracción de los clientes que comenzaron servicio cuya espera fue mayor que cero; el código usa una tolerancia de 10⁻¹² min. |

La teoría describe un régimen estacionario de un modelo con parámetros fijos. La simulación comienza vacía y solo observa un número finito de clientes. Los primeros minutos incluyen ese arranque, y los promedios por cliente no incluyen del mismo modo a quienes todavía están esperando o en servicio. Por eso las relaciones de equilibrio no tienen que cumplirse exactamente en una ventana corta.

Con parámetros estables y más observaciones, los promedios pueden aproximarse a la teoría. Cerca de ρ = 1, las filas y esperas varían mucho; una corrida larga también puede conservar una diferencia apreciable. La interfaz no elimina automáticamente un calentamiento inicial. El programa de validación sí descarta una ventana de calentamiento.

Al cambiar λ, μ o el servicio se ponen a cero las estadísticas. Los clientes presentes continúan; los servicios en curso mantienen el final que ya tenían programado. Cambiar el número de servidores reconstruye esa estación desde cero. Cambiar de modelo o de modo también reconstruye las estaciones que se muestran. Los parámetros de cada modelo individual se recuerdan al volver a seleccionarlo; su corrida anterior no se conserva.

**«Reiniciar»** vacía el sistema y conserva parámetros y semilla. **«Otra tanda aleatoria»** también vacía el sistema, pero cambia la semilla. **«Adelantar 8 horas»** y **«Adelantar 1.000 horas»** continúan la corrida actual y conservan sus acumuladores.

## 9. Validación

El informe completo está en [validacion.md](validacion.md), y sus datos en [validacion.json](validacion.json). La ejecución registrada allí se generó el **2026-11-19T19:12:09.946Z**.

El programa de validación recorre **19 configuraciones** con las semillas **17, 2026 y 9103**. Usa un objetivo mínimo de **300.000 llegadas observadas por semilla**. Antes de medir avanza una ventana de calentamiento de duración 4.000/λ minutos y reinicia los acumuladores, conservando los clientes presentes. Ese calentamiento se fija por duración esperada, no por contar exactamente 4.000 llegadas.

El script avanza algo más que el objetivo para evitar terminar por debajo por azar. El informe registra **971.126 llegadas por caso**, sumando las tres semillas. Los valores simulados de sus tablas son el promedio de las medidas de esas semillas. El error relativo es la diferencia absoluta respecto de la teoría, dividida por el valor teórico.

Estas filas se transcriben sin alterar sus cifras; se conserva el punto decimal del informe generado:

| Caso | Medida | Simulado | Teórico | Error relativo |
|---|---|---:|---:|---:|
| M/M/1; ρ=0.5 | Lq | 0.499083 | 0.500000 | 0.183448 % |
| M/D/1; ρ=0.5 | Lq | 0.249657 | 0.250000 | 0.137360 % |
| M/M/1; ρ=0.9 | Lq | 7.714929 | 8.100000 | 4.753959 % |
| M/M/1; ρ=0.9 | Wq | 42.893017 | 45.000000 | 4.682183 % |
| M/G/1; gamma; cv=0.9; ρ=0.62 | Wq | 7.283048 | 7.382895 | 1.352401 % |

El mayor error relativo de las siete medidas y los diecinueve casos es **4.753959 %**, en Lq de M/M/1 con ρ = 0,9. Es una medición de estas corridas; no es una garantía de error máximo para cualquier configuración o semilla.

Se ejecutó de nuevo **`npm test`** para esta documentación, el 19 de noviembre de 2026. Resultado real:

```text
RUN  v5.1.1
Test Files  1 passed (1)
     Tests  27 passed (27)
  Start at  14:15:13
  Duration  3.45s (tests 98%, import 1%, transform 1%)
```

Las pruebas cubren el determinismo y las llegadas comunes, orden temporal y FIFO, balances de clientes, mediciones reconstruidas desde eventos, distribuciones del servicio, teoría, convergencia y operaciones de cambio y reinicio. Su fuente es `pruebas/nucleo.test.js`.

Para reproducir ambas comprobaciones desde la raíz:

```sh
npm test
npm run validar
```

El segundo comando vuelve a generar `docs/validacion.md` y `docs/validacion.json`, incluida su fecha. El núcleo puede ejecutarse sin navegador.

## 10. Supuestos y límites

Los cuatro modelos implementados comparten llegadas de Poisson, una fila única FIFO, población y capacidad de espera infinitas. No hay rechazo de clientes, abandono, prioridades ni cambios de turno. En M/M/s los servidores tienen la misma tasa y distribución de servicio. Las fórmulas estacionarias requieren parámetros constantes y ρ < 1.

«Capacidad infinita» es un supuesto del modelo; el computador tiene memoria finita. Dejar una configuración sobrecargada durante mucho tiempo puede acumular una fila grande.

La instantánea detalla hasta 80 clientes en fila y conserva el total por separado. La escena dibuja hasta 28 de ellos, además de los clientes en servicio y transiciones acotadas. Las estadísticas no se calculan a partir de las personas dibujadas.

La distribución observada del número de clientes agrupa su última celda en «20 o más». La teoría proporciona P(n) hasta exactamente n = 20 en M/M/1 y M/M/s estables. Por eso la gráfica compara solo n = 0…19. No se ofrece P(n) teórica para M/D/1 o M/G/1.

El servicio general se explora mediante cuatro familias con rangos limitados de cv; el selector no permite escribir una distribución arbitraria. Las estadísticas se reinician al cambiar parámetros y conservan el efecto transitorio de los clientes que ya estaban presentes, salvo reconstrucción de la estación.

Las animaciones son una representación del estado del motor. A partir de 16 min/s o con movimiento reducido se omiten desplazamientos intermedios de las personas. Los saltos rápidos no generan eventos para histogramas y no muestran las transiciones de cada cliente. Pausar detiene el reloj; la cámara sigue disponible.

Se verificó la interfaz a 390×844 y 1280×800, en claro y oscuro, con un navegador Chromium automatizado (Playwright). También se revisaron otros anchos. No se hizo una prueba en un iPhone físico ni una medición de cuadros por segundo sobre una gráfica integrada. Las pruebas de JavaScript del núcleo no sustituyen la verificación visual de un navegador.

## 11. Glosario

Las siguientes definiciones son las de `src/interfaz/contenido.js`:

**λ (lambda)**. Tasa media de llegada: cuántos clientes llegan por unidad de tiempo.

**μ (mu)**. Tasa media de servicio de cada servidor: cuántos clientes puede atender por unidad de tiempo.

**ρ (rho)**. Ocupación media: proporción de la capacidad de servicio utilizada. El sistema es estable si es menor que 1.

**L**. Número promedio de clientes en el sistema, incluyendo quienes esperan y quienes reciben servicio.

**Lq**. Número promedio de clientes que esperan en la fila.

**W**. Tiempo promedio de un cliente en el sistema, desde su llegada hasta su salida.

**Wq**. Tiempo promedio que un cliente espera en la fila antes de ser atendido.

**P0**. Probabilidad de que no haya clientes en el sistema.

**Probabilidad de esperar**. Probabilidad de que un cliente que llega tenga que esperar antes de iniciar su servicio.

**FIFO**. Se atiende antes a quien llegó primero. Con varios servidores, el orden de terminación puede ser diferente.

**Proceso de Poisson**. Modelo de llegadas al azar con tasa media constante y cantidades independientes en intervalos separados.

**Distribución exponencial**. Distribución de tiempos aleatorios sin memoria; se usa para los intervalos entre llegadas de Poisson y para el servicio M.

**Notación de Kendall**. La forma A/S/c describe las llegadas, la distribución del tiempo de servicio y el número de servidores. M indica llegadas de Poisson o servicio exponencial; D, servicio determinista; G, servicio general.

**Ley de Little**. Relaciona el número medio de clientes, la tasa de llegada y el tiempo medio: L = λ·W y Lq = λ·Wq, en condiciones estables.

**Pollaczek-Khinchine**. Relación para M/G/1 que permite calcular la espera media a partir de la tasa de llegada y los dos primeros momentos del tiempo de servicio.

**Erlang C**. Fórmula que da la probabilidad de que un cliente de M/M/s tenga que esperar, bajo condiciones estables.

**Coeficiente de variación**. Medida de variabilidad relativa: desviación estándar del tiempo de servicio dividida por su media.

## 12. Referencias

- Hillier y Lieberman. *Introducción a la investigación de operaciones*, cap. 17.
- Taha. *Investigación de operaciones*, capítulo de sistemas de colas.
- Gross, Shortle, Thompson y Harris. *Fundamentals of Queueing Theory*, cap. 6.
