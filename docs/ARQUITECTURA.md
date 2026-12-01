# Arquitectura del Simulador 3D de colas

Materia: Modelos Probabilísticos y Simulación · Universidad de la Amazonia · 2026-2
Docente: Sergio Darío Barón Porras · Autores: Sergio Mosquera y Mateo Torres Guerrero

Este documento explica cómo está construido el simulador: sus piezas, qué hace cada una, cómo se
hablan y por qué se decidió así. El manual de uso y la teoría están en
[`DOCUMENTACION.md`](DOCUMENTACION.md). Las interfaces exactas entre piezas están en
[`../CONTRATO.md`](../CONTRATO.md).

## 1. Qué resuelve

Mostrar en 3D, y de forma que lo entienda alguien que no conoce el tema, cómo se comportan
cuatro modelos de líneas de espera: **M/M/1, M/M/s, M/D/1 y M/G/1**. El simulador hace tres
cosas a la vez:

1. **Simula** cada cola cliente por cliente (llegadas al azar, fila, servicio, salida).
2. **Dibuja** esa simulación en un mundo 3D donde se ve a los clientes llegar, formarse, ser
   atendidos y salir.
3. **Compara** lo que mide la simulación con lo que predicen las fórmulas de la teoría de colas.

## 2. Vista general

El sistema tiene cuatro piezas con una frontera clara entre ellas.

```mermaid
flowchart LR
  subgraph N["Núcleo · src/nucleo (sin pantalla)"]
    RNG["rng.js<br/>azar con semilla"]
    DIST["distribuciones.js<br/>tiempos de servicio"]
    MOD["modelos.js<br/>catálogo y configuración"]
    SIM["simulacion.js<br/>motor de eventos discretos"]
    TEO["teoria.js<br/>fórmulas de estado estable"]
    RNG --> SIM
    DIST --> SIM
    MOD --> SIM
    MOD --> TEO
  end
  APP["app.js<br/>estado, bucle y acciones"]
  ESC["escena/<br/>mundo 3D (three.js)"]
  UI["interfaz/<br/>controles, medidas y gráficas"]
  SIM -- "instantánea + eventos" --> APP
  TEO -- "valores teóricos" --> APP
  APP -- "sincronizar · cuadro" --> ESC
  APP -- "actualizar(estado)" --> UI
  UI -- "acciones" --> APP
  ESC -- "selección" --> APP
```

| Pieza | Carpeta | Responsabilidad | No hace |
|---|---|---|---|
| Núcleo | `src/nucleo/` | Simular la cola y calcular la teoría | No sabe nada de pantalla ni de three.js |
| Aplicación | `src/app.js` | Guardar el estado, mover el reloj y repartir los datos | No dibuja ni calcula |
| Escena | `src/escena/` | Dibujar el mundo 3D a partir del estado | No decide nada de la simulación |
| Interfaz | `src/interfaz/` | Controles, explicaciones, medidas y gráficas | No toca la escena ni el motor |

La regla que sostiene todo: **la escena y la interfaz nunca se llaman entre sí**. La interfaz
pide cambios a través de `acciones` de la aplicación, y tanto la escena como la interfaz reciben
el estado ya calculado. Así cada pieza se puede probar y reemplazar por separado.

## 3. Decisiones de diseño

| Decisión | Motivo |
|---|---|
| Web estática con three.js, sin servidor | Se abre con doble clic en cualquier computador o celular, también sin internet (el salón de clase). |
| Un solo `index.html` autocontenido (`vite-plugin-singlefile`) | Se comparte como un archivo. Por eso no se carga nada externo: ni CDN, ni fuentes remotas, ni modelos 3D en archivos. Todo lo que se ve es geometría generada por código. |
| Motor de **eventos discretos**, no de pasos fijos | El reloj salta de evento en evento (llegada o salida), así los tiempos son exactos sea cual sea la velocidad de reproducción, y un salto de 8 horas simuladas cuesta milisegundos. |
| El motor no tiene reloj propio: `avanzar(dt)` | Quien lo usa decide el ritmo: cuadro a cuadro para animar, o un salto largo para ver la convergencia. El mismo motor sirve en el navegador y en las pruebas de Node. |
| Un solo motor para los cuatro modelos | Los cuatro son una cola con llegadas de Poisson, fila FIFO y `s` servidores; solo cambian el número de servidores y la distribución del servicio. Un motor general evita cuatro implementaciones que se desvíen entre sí. |
| Azar con semilla y **dos flujos** (llegadas y servicios) | La simulación se puede repetir exactamente. Y al comparar modelos, todos reciben a los mismos clientes a las mismas horas: lo que cambia entre estaciones es solo el servicio, que es justo lo que se quiere mostrar. |
| La escena se dibuja **desde la instantánea**, no solo desde los eventos | A velocidad alta ocurren cientos de eventos por cuadro. La instantánea dice quién está dónde ahora; los eventos solo adornan (entradas y salidas). Así lo dibujado nunca se desincroniza. |
| Servicio definido por media y **coeficiente de variación** | Es lo único que usa la fórmula de Pollaczek-Khinchine. Permite un control llano («variabilidad») que pasa de M/D/1 (0) a M/M/1 (1) de forma continua. |
| Tiempo en minutos, tasas por hora en pantalla | El motor trabaja en una sola unidad (minutos). La interfaz habla como la gente: «10 clientes por hora», «5 minutos por cliente». |
| Estadísticas que se reinician al cambiar parámetros | Un promedio que mezcla dos sistemas distintos no describe a ninguno. |
| Identidad y lugares de la Universidad de la Amazonia | Es un trabajo de esa universidad. Paleta, tipografía y logosímbolo salen de su Manual de Imagen e Identidad Institucional (versión 2), y los cuatro modelos son servicios del campus. La paleta es de un solo acento, el verde, sobre neutros cálidos: una primera versión con un color por modelo y morrales de colores se veía recargada. El color queda para lo que significa algo (la espera de cada estudiante, libre u ocupado, sin equilibrio). Los valores viven en un solo sitio: `UDLA` en `src/compartido.js` y los tokens `--udla-*` de `estilos.css`. |

## 4. Núcleo (`src/nucleo/`)

JavaScript puro, sin DOM. Se ejecuta igual en el navegador y en Node (pruebas y validación).

### 4.1 `rng.js` — azar repetible

`crearRng(semilla, flujo)` devuelve un generador uniforme en [0, 1) (algoritmo mulberry32, con
una mezcla de bits previa para separar semillas y flujos vecinos). Con la misma semilla y el
mismo flujo, la secuencia es siempre la misma.

### 4.2 `distribuciones.js` — tiempos de servicio

`crearDistribucion({ tipo, media, cv }, rng)` devuelve un objeto con `muestrear()`. Todas las
distribuciones se describen con su media `E[S]` y su coeficiente de variación `cv = σ / E[S]`:

| Tipo | Uso | Cómo se sortea | Rango de cv |
|---|---|---|---|
| `exponencial` | M/M/1 y M/M/s | Inversa: `−E[S]·ln(1 − U)` | fijo en 1 |
| `constante` | M/D/1 | Siempre `E[S]` | fijo en 0 |
| `gamma` | M/G/1 | Marsaglia y Tsang (2000), forma `1/cv²` | 0 a 2 |
| `uniforme` | M/G/1 | `E[S] ± E[S]·cv·√3` | 0 a 0,57 |
| `lognormal` | M/G/1 | Exponencial de una normal (Box-Muller) | 0 a 2 |
| `bimodal` | M/G/1 | 80 % trámites rápidos, 20 % lentos | 0 a 1,9 |

`cvEfectivo(tipo, cv)` acota la variabilidad al rango de cada distribución, para que el motor y
la teoría usen siempre el mismo valor.

### 4.3 `modelos.js` — catálogo y configuración

`MODELOS` describe los cuatro modelos: notación de Kendall, qué fija cada uno (servidores,
distribución del servicio), su color, su metáfora (cafetería, Registro y Control, carnetización, Bienestar Universitario) y sus
valores por defecto. `normalizarConfig(entrada)` convierte cualquier entrada en una configuración
completa y válida: es la única puerta de entrada al motor y a la teoría.

```js
ConfigSimulacion = {
  modelo: 'mm1' | 'mms' | 'md1' | 'mg1',
  lambda,                 // llegadas, clientes por minuto
  mu,                     // servicio de cada servidor, clientes por minuto (E[S] = 1/mu)
  servidores,             // s (1 salvo en M/M/s)
  servicio: { tipo, cv }, // distribución del servicio y su variabilidad
  semilla,
}
```

### 4.4 `simulacion.js` — motor de eventos discretos

`crearSimulacion(config)` mantiene el estado de una cola: el reloj `t`, la hora de la próxima
llegada, la fila FIFO y los servidores (cada uno con su cliente y la hora en que termina).

Algoritmo de `avanzar(dt)`:

```text
objetivo ← t + dt
repetir:
    próxima salida  ← el menor «fin de servicio» entre los servidores ocupados
    próximo evento  ← el menor entre próxima salida y próxima llegada
    si próximo evento > objetivo: terminar
    sumar a los promedios el tramo [t, próximo evento] y llevar t hasta ahí
    si es una salida:
        registrar al cliente atendido y liberar el servidor
        si hay fila: el primero pasa a ese servidor y se sortea su tiempo de servicio
    si es una llegada:
        crear el cliente y sortear cuándo llega el siguiente
        si hay servidor libre: empieza su servicio; si no, se forma al final de la fila
sumar el tramo final [t, objetivo]
devolver los eventos ocurridos
```

En un empate entre salida y llegada, primero sale el que termina y después entra el que llega.

Las medidas se acumulan mientras avanza el reloj:

- **Promedios en el tiempo** (`L`, `Lq`, `ρ`, `P0`): se suma el área «clientes × minutos» de
  cada tramo entre eventos y se divide entre el tiempo observado.
- **Promedios por cliente** (`W`, `Wq`, probabilidad de esperar): se suman los tiempos de cada
  cliente al empezar su servicio o al salir.
- **Distribución de n**: fracción del tiempo con 0, 1, 2… 20 o más clientes en el sistema.

Otras operaciones: `instantanea()` (estado para dibujar), `estadisticas()`, `actualizarConfig()`
(cambia λ, μ o el servicio sin vaciar el sistema; al cambiar λ reescala lo que falta para la
próxima llegada, que equivale a sortearla de nuevo porque la exponencial no tiene memoria),
`reiniciarEstadisticas()` y `reiniciar()`.

### 4.5 `teoria.js` — lo que predicen las fórmulas

`calcularTeoria(config)` devuelve los valores de estado estable:

- Servicio exponencial (M/M/1 y M/M/s): fórmulas de **Erlang C**.
- Un servidor con cualquier servicio (M/D/1 y M/G/1): **Pollaczek-Khinchine**,
  `Lq = ρ²(1 + cv²) / (2(1 − ρ))`.
- El resto, con la ley de Little: `Wq = Lq/λ`, `W = Wq + 1/μ`, `L = λ·W`.

Si `ρ ≥ 1` el sistema es inestable: devuelve `estable: false` y medidas infinitas, y la interfaz
lo explica en vez de mostrar números.

## 5. Aplicación (`src/app.js`)

Es la dueña del estado (modo, modelo activo, parámetros, velocidad, tema, selección) y del
bucle. Tiene dos modos:

- **`uno`**: una estación con el modelo elegido. Cada modelo recuerda sus propios parámetros.
- **`comparar`**: las cuatro estaciones a la vez, con la misma λ, el mismo servicio medio y la
  misma semilla, es decir, con los mismos clientes llegando a las mismas horas.

Lo que pasa en cada cuadro de animación:

```mermaid
sequenceDiagram
  participant B as Navegador (requestAnimationFrame)
  participant A as app.js
  participant S as Simulación (una por estación)
  participant E as Escena 3D
  participant I as Interfaz
  B->>A: cuadro(ahora)
  A->>S: avanzar(dtReal × velocidad)
  S-->>A: eventos del tramo
  A->>S: instantanea()
  A->>E: sincronizar(id, instantánea, eventos)
  A->>I: registrarEventos(id, eventos)
  A->>E: cuadro(dtReal, velocidad)
  Note over A,I: cada 100 ms
  A->>I: actualizar(estado completo)
  I-->>A: acciones (cuando el usuario toca algo)
```

Las **acciones** son la única vía para cambiar algo: `cambiarModo`, `cambiarModelo`,
`cambiarParametros`, `reproducir`, `pausar`, `cambiarVelocidad`, `reiniciar`, `nuevaSemilla`,
`avanzarRapido`, `resaltar`, `enfocar`, `seleccionar` y `cambiarTema`. Cada acción valida su
entrada, actualiza el estado y las simulaciones, y avisa a la escena y a la interfaz.

`src/compartido.js` guarda lo que la escena y la interfaz deben mostrar igual: las zonas de una
estación, las velocidades y la escala de color de la espera. `src/creditos.js` guarda la
materia, el docente y el autor.

## 6. Escena (`src/escena/`)

La escena convierte la instantánea del motor en un mundo de three.js. No tiene un reloj de
simulación propio: `sincronizar()` recibe los datos y `cuadro()` actualiza las animaciones y dibuja.

### 6.1 Archivos, cámara y encuadre
`index.js` exporta `crearMundo`: crea WebGL, luces, cámara, controles y capa de rótulos; administra
las estaciones, el encuadre y la selección. `estacion.js` construye cada estación y reconcilia sus
clientes. `rotulos.js` coloca los rótulos; `escena.css` define sus variantes de tema y tamaño.
`README.md` explica el funcionamiento del módulo y cómo comprobarlo por separado.

La cámara es ortográfica y arranca en tres cuartos, a unos 32,5° sobre el horizonte y 38,3° de
azimut. En vertical estrecha con un modelo o uno enfocado, el azimut es 75°; la cámara se
reajusta al cambiar de formato. OrbitControls permite girar y acercar, sin desplazar libremente
el centro ni cruzar el piso. `margenes()` recibe los píxeles tapados por la interfaz: WebGL y los rótulos usan la misma área
libre. Un ResizeObserver vuelve a calcularla al cambiar el tamaño del contenedor. Para comparar, se prueban las cantidades de columnas y se elige la rejilla que permite ampliar
más cada estación. El encuadre proyecta los vértices de cada volumen. `enfocar(id)` acerca la
cámara suavemente a una estación; con `null` vuelve a mostrarlas todas.

### 6.2 Construcción de las estaciones
Cada estación es un grupo con piso de cierto grosor, zonas de entrada, fila, servicio y salida,
flechas, arcos y postes con cinta. Se construye con cajas, cilindros y otras geometrías básicas,
sin descargar modelos ni texturas. El catálogo `MODELOS` aporta el color y la metáfora comunes.
M/M/1 es la cafetería, con vitrina, toldo y cajero; M/M/s dispone las ventanillas de Registro y
Control en paralelo frente a una sola fila. M/D/1 es la impresora de carnés: su rodillo gira y el
carné sale por la bandeja según la fracción del ciclo fijo.
Las palmas, las materas y el tucán del arco de entrada son ambientación del campus amazónico y
se fusionan en lotes como el resto de la decoración.
M/G/1 muestra médico, camilla y cruz; sus duraciones variables llegan calculadas desde el motor.
Una lámpara indica libre u ocupado. Una barra verde elevada muestra la fracción de servicio
restante a partir de `tInicio`, `tFin` y el reloj recibido; el texto muestra minutos restantes y
duración total. La entrada tiene otra barra para el intervalo entre llegadas y un único rótulo
indica los minutos hasta la próxima llegada.

### 6.3 Clientes e instantáneas
Los clientes se guardan por identificador. En cada sincronización se obtiene el conjunto de
personas presentes en la fila y en los servidores. Un desconocido aparece directamente en su
destino, salvo que un evento de llegada reciente permita animarlo desde la entrada. Los clientes
conocidos reciben su nuevo destino: el índice cero de la fila queda delante y los demás serpentean.
Si alguien desaparece de la instantánea, se elimina; cuando existe un evento de salida puede
caminar hacia el arco durante un máximo de 0,55 segundos de animación. Un retroceso del reloj
vacía el conjunto, y `reiniciarEstacion()` quita inmediatamente las personas de esa estación.
Se muestran hasta 28 clientes en fila; el resto se calcula con `enCola` y aparece como «+N más».
La reserva es de 42 personas, con prioridad para las presentes sobre las salidas animadas.
El movimiento interpola posiciones y balancea extremidades. Se acelera al subir la velocidad;
desde 16 min/s, con movimiento reducido o ante distancias excesivas, se coloca al cliente en su
destino. En pausa se congela el movimiento; barras, rodillo y carné siguen la instantánea sin adelantarla.
El color usa `colorEspera(t - tLlegada, tiempoMedioServicio)` de `compartido.js`.

### 6.4 Rótulos, zonas y selección

Los rótulos son elementos DOM proyectados desde anclas 3D, no textos dibujados en una textura.
Se colocan según su tamaño DOM real y prioridad, dentro del área libre y separados al menos 4 px;
las notas secundarias pueden ocultarse si falta espacio. En comparación móvil se conservan Kendall
y estados compactos, separados de los clientes; los datos secundarios se ocultan. A 600 px o menos
se ocultan todas las frases `.colas-nota`, incluso con un modelo, y se reduce el cartel Kendall.
`resaltar()` atenúa materiales, personas y rótulos de otras zonas y marca los de la elegida. `tema()` cambia fondo, luces, materiales y contraste del texto.
La selección lanza un rayo sobre personas instanciadas, volúmenes de servidores y estación.
Devuelve el identificador seleccionado, o `null` al tocar el vacío. Más de 6 px de arrastre cancela
el clic, y una pulsación de más de 700 ms tampoco selecciona.

### 6.5 Rendimiento y límites

Las geometrías básicas y el material de las personas se comparten. La decoración se fusiona por
material y zona: cada objeto pequeño no añade una llamada de dibujo. Cuerpos, cabezas, piernas,
brazos, morrales y sombras personales usan seis InstancedMesh por estación; las sombras de objetos usan
otro. El número de llamadas de esos grupos no crece con cada cliente. El DPR se limita a 2 y las
sombras son discos transparentes, sin mapas de sombras ni postprocesado. Al reconstruir se liberan
lotes, materiales e instancias; `destruir()` libera además recursos comunes, WebGL, DOM y oyentes.
La escena está diseñada para 1–6 servidores y trayectorias interpoladas, sin colisiones físicas.
El encuadre depende de que la interfaz declare todos sus paneles en `margenes()`. La comparación
móvil sacrifica información secundaria; el rendimiento en un iPhone físico no está medido.

## 7. Interfaz (`src/interfaz/`)

`crearInterfaz(raiz, opciones)` construye la capa DOM sobre la escena y devuelve
`actualizar`, `registrarEventos`, `margenes` y `destruir`. Recibe los catálogos, los
créditos y las acciones de `app.js`; no llama al mundo 3D ni modifica la simulación.

La interfaz se rehízo el 2026-11-19 con una idea única: es el **tablero de llegadas y salidas
de una terminal**. Cada modelo es una fila viva y cada evento de la simulación, un anuncio.
El sistema de diseño (colores, letra, casillas, teclas y reglas) está en
[`../DESIGN.md`](../DESIGN.md); el contexto del producto, en [`../PRODUCT.md`](../PRODUCT.md).

| Archivo | Responsabilidad |
|---|---|
| `index.js` | Construcción del DOM, tabla de modelos, anuncios, controles, recorrido, selección y presentación del estado. |
| `estilos.css` | Tokens del tablero y de la placa, temas, disposición adaptable, foco visible y movimiento reducido. |
| `iconos.js` | Iconos SVG propios, en rejilla de 20 px y con un solo trazo. |
| `contenido.js` | Definiciones del glosario y pasos del recorrido guiado. |
| `graficas.js` | Formato numérico, escape de texto y gráficas SVG/HTML sin librerías. |
| `formulas.js` | Sustitución de parámetros y resultados del motor en fórmulas explicadas. |
| `recursos/logo-udla.png` | Logosímbolo oficial de la universidad. |
| `narracion.js` y `narracion/` | Un MP3 por paso de la guía, su guion (`guion.json`) y su ficha (`narracion.json`). |
| `prueba-navegador.js` | Función de Playwright para verificar la interacción. |
| `README.md` | Descripción y verificación del módulo. |

### Las dos superficies

| Superficie | Aspecto | Qué lleva |
|---|---|---|
| Tablero | Verde institucional `#0B750E` a plena superficie, mayúsculas blancas en Lato Black y casillas casi negras con una bisagra a media altura. | Lo vivo y lo que se manda: la tabla de modelos, los anuncios, el reloj y las teclas. |
| Placa | Blanca, con tinta `#222222`. | Lo que se lee: paneles, guía flotante y ficha de selección. |

El rojo `#E81312` se reserva para el colapso: la casilla de ocupación, el sello «Sin equilibrio»
y el aviso del andén. En tema oscuro el tablero y el andén conservan el verde institucional;
solo cambian las placas, que pasan a un casi negro verdoso, y la escena.

### Estructura

| Pieza | Elemento | Contenido |
|---|---|---|
| Tablero | `header.t-tablero` | Placa del logo, título, créditos, teclas «Los 4» y tema, y la tabla de cuatro filas. |
| Andén | `footer.t-anden` | Aviso de colapso, anuncios, mando (pausa, velocidad, reloj, «8 h», «Reiniciar») y accesos. |
| Panel | `section.t-panel` | Seis secciones: qué veo, controles, medidas, gráficas, fórmulas y glosario. Se abre una cada vez. |
| Guía | `aside.t-guia` | Tarjeta flotante del recorrido: título, texto corto, paso, «Anterior» y «Siguiente». |
| Ficha | `aside.t-ficha` | Datos del estudiante o del servidor que se toca en la escena. |
| Portada | `dialog.t-bienvenida` | Tablero a pantalla completa con el título, los cuatro modelos, los créditos y dos teclas. |

Cada fila de la tabla es un botón que llama a `cambiarModelo`. La fila activa crece y va en
vivo. Las demás quedan apagadas, pero no en blanco: muestran lo que la teoría prevé para ese
modelo con sus propios parámetros (ρ, «≈ Lq», «≈ Wq» y el estado «Previsto»). Esos datos
llegan en `estado.previstos`, que `app.js` calcula con `calcularTeoria` para los cuatro
modelos sin simularlos. «Los 4» llama a `cambiarModo('comparar')` y enciende las cuatro. Las columnas
son modelo, lugar, quién atiende y cómo dura el servicio, ocupación (ρ teórica), personas en
fila, espera media observada (Wq) y estado. «Quién atiende» y «cómo dura» son dos piezas
separadas por un punto medio; si no caben juntas, la segunda baja de renglón sin separador. En el teléfono quedan modelo, lugar, ocupación y fila.

### DOM y actualización

La estructura principal se arma una vez mediante `raiz.innerHTML`. Se guardan
referencias a los elementos que muestran datos. Los controles llaman a `acciones`;
la siguiente actualización recibe el estado completo ya resuelto por la aplicación.
`actualizar(estado)` cambia textos y valores, sin sustituir la estructura principal.
Una firma de modo, modelo, semilla y parámetros detecta cambios de configuración.
Con ella se actualizan los selectores y la explicación, y se limpian los registros.
El panel de medidas reconstruye su contenido dinámico solo mientras está abierto.
Las fórmulas se regeneran al cambiar la configuración de la estación elegida.

Las cifras del tablero se escriben con `casillas(el, texto, voltear)`: una casilla por
carácter, y solo se toca la que cambia. Con `voltear`, la casilla que cambia gira en dos
golpes (Web Animations, `steps`, 170 ms), en cascada de izquierda a derecha. Voltean la ocupación y la fila, que cambian por
hechos; la espera y el reloj cambian de continuo y no se animan. Con
`prefers-reduced-motion` no voltea ninguna.

### Anuncios

`registrarEventos(id, eventos)` alimenta los histogramas y además anuncia en el andén:

| Evento | Anuncio |
|---|---|
| `llegada` | «Llega 125 · queda 3.º en la fila» o «Llega 125 · pasa directo». |
| `inicioServicio` con espera | «Pasa 121 · esperó 3,8 min», con la ventanilla si hay varias. |
| `salida` | «Sale 119 · 8,9 min en total». |

Cada línea lleva delante su minuto simulado. Al comparar, la llegada se anuncia una sola vez
(«a los cuatro lugares», porque es la misma en todos), las salidas llevan su modelo y no se
anuncian los pasos a servicio. A alta velocidad solo se anuncian los últimos eventos de cada
cuadro. Los anuncios se limpian al cambiar de modelo, de modo o de tanda.

### Series, histogramas y fórmulas

Cada estación conserva hasta 260 puntos de tiempo, clientes presentes y Wq media.
Los puntos se toman de las instantáneas y estadísticas recibidas en `actualizar`;
el intervalo de muestreo aumenta con el tiempo total para acotar el registro.
`registrarEventos` toma los intervalos de las llegadas y las duraciones sorteadas
al comenzar un servicio. Conserva hasta 2.000 muestras por tipo y estación.
Las gráficas abiertas se regeneran como máximo cada 650 ms, salvo actualización
inmediata al abrirlas o cambiar su estación. Se distinguen trazo continuo y guiones.
La comparación P(n) excluye la celda observada «20 o más»: no equivale a P(20).
Los saltos actualizan las series, pero no inventan eventos ni muestras intermedias.
La vista previa del servicio genera sus 2.000 muestras con un RNG propio y fijo.
Los resultados de equilibrio de las fórmulas vienen de `estacion.teoria`.

### Espacio libre y presentación

La raíz deja pasar eventos de puntero; solo las bandas, las placas y la portada los
capturan. Un `ResizeObserver` mide el tablero y el andén y publica las variables CSS
`--t-techo` y `--t-suelo`, con las que se colocan el panel, la guía y la ficha.
`margenes()` mide los rectángulos visibles y devuelve los píxeles ocupados por lado; una
placa cuenta solo si se ve de verdad (la ficha se oculta por CSS mientras hay un panel o la guía).
En el teléfono incluye el panel, la guía y la ficha, que van sobre el andén. En pantallas
anchas reserva la derecha para el panel y la izquierda para la guía y la ficha.
La aplicación pasa esos márgenes al mundo para ajustar su área de dibujo.

| Ancho | Disposición |
|---|---|
| Menos de 760 px | Tabla de cuatro columnas, dos anuncios y las herramientas dentro de «Más». El panel es una hoja inferior. |
| Desde 760 px | La tabla añade espera y estado; el panel va a la derecha y la guía arriba a la izquierda. |
| Desde 960 px | La tabla añade la columna de quién atiende. |
| Desde 1.270 px | El rótulo (logo, título, créditos) y la tabla van lado a lado, sin partir ningún nombre. |

Desde 760 px la variable `--u` hace crecer la letra, las columnas y las teclas del tablero
con el ancho (de 14 a 20 px), para que se lea proyectado. A 1280 px los encabezados miden
11,3 px, las filas apagadas 13,1 px y la fila activa 17,6 px, con sus casillas a 23,9 px.
Las columnas de cifras miden lo justo para sus casillas; el resto del ancho es para el lugar
y para quién atiende. El andén va siempre en dos renglones: anuncios y mando arriba, accesos
abajo. En pantallas anchas de menos de 800 px de alto muestra dos anuncios en vez de tres.

En un teléfono la escena tiene que seguir siendo la protagonista. Medido a 393×660, el área
visible de un iPhone con las barras de Safari: el tablero ocupa 190 px, el andén 96 px y la
escena dispone de 343 px. Con un panel o la guía abiertos, el tablero se recoge a su
encabezado y a las filas encendidas (68 px con un modelo), para que la cifra que se mueve
siga a la vista; el andén deja solo los accesos con un panel y oculta los anuncios con la
guía o la ficha. Con la guía abierta la escena conserva 334 px.

La guía no es un panel: es una tarjeta flotante (`.t-guia`) con el paso, un texto corto y los
botones. Abrir un panel cierra la guía y abrir la guía cierra el panel.

Al arrancar se abre la portada (`<dialog>` modal). Se da por vista al cerrarla y se recuerda
en `sessionStorage`, así que sale una vez por sesión del navegador.

Los valores son los de la identidad de la Universidad de la Amazonia: verde y rojo
institucionales, Lato (sus tres pesos van dentro del archivo como WOFF2) y el logosímbolo
oficial, siempre sobre una placa blanca para no alterar sus colores. Hay etiquetas asociadas
a los controles, foco visible (blanco sobre el tablero, verde sobre las placas), estados
`aria-pressed` y `aria-expanded`, títulos en los SVG y un aviso de estado para lectores de
pantalla. Escape cierra el panel y la guía, y devuelve el foco a su acceso. La barra
espaciadora alterna la reproducción fuera de los controles. Los reinicios de CSS van dentro
de `:where()`, para que cualquier regla del tablero los venza.

### Narración de la guía

Cada paso del recorrido tiene un audio. `narracion.js` importa los once MP3 en el mismo orden
que `RECORRIDO` y el build los incrusta en el HTML como datos en base64, igual que el logo y
la tipografía: la guía habla sin internet.

| Pieza | Qué hace |
|---|---|
| `narracion/guion.json` | El texto que dice la voz en cada paso. Es más largo y más hablado que el texto en pantalla. |
| `scripts/narrar.py` | Pide cada audio al servicio de voz de Microsoft Edge (biblioteca `edge-tts`, voz `es-CO-SalomeNeural`) y lo pasa por ffmpeg. |
| `narracion/paso-NN.mp3` | El resultado: MP3 mono de 24 kHz a 40 kbit/s, de 13 a 19 segundos por paso. |
| `narracion/narracion.json` | Voz, velocidad, tono, duración y peso de cada audio. |

El tono cálido sale de tres cosas: la voz habla un 10 % más despacio y 12 Hz más grave que de
serie; el guion usa frases cortas y puntos suspensivos, que la voz convierte en pausas; y
ffmpeg realza los graves, suaviza la zona áspera, comprime un poco y nivela el volumen
(objetivo: −17 LUFS). Para cambiarlo: `python scripts/narrar.py --rate -15% --pitch -16Hz` y después
`npm run build`. Generar la narración necesita internet y manda a Microsoft solo el texto
del guion.

En la interfaz hay un único reproductor (`new Audio()`). `mostrarPaso()` le pone el audio del
paso y lo reproduce; cerrar la guía lo detiene. Se reutiliza el mismo elemento porque, una
vez que suena tras un toque del usuario, el navegador le deja seguir sonando al cambiar de
paso, también en el iPhone. Si el navegador bloquea el sonido (no hubo toque previo), la
promesa de `play()` se descarta y la guía sigue en silencio. La tecla de voz de la tarjeta
silencia o vuelve a contar el paso y guarda la elección en `localStorage`
(`colas3d.narracion`). Al ocultarse la pestaña, el audio se pausa.

Los audios suman 868 KB; en base64 hacen crecer el HTML de 0,8 a 2,0 MB.

### Prueba de navegador

`prueba-navegador.js` es una función `async page => …`; Vitest no la descubre.
Para lanzarla, sirve el simulador (`npm run dev -- --port 5310`), ábrelo en un navegador
controlado por Playwright y ejecuta la función pasándole el objeto `page`.
Cubre 393×660 y 1280×800: portada, cuatro modelos, comparación, guía completa con su
narración (suena, se silencia, vuelve y calla al cerrar), seis
paneles, colapso y vuelta a la calma, saltos, semilla, reinicio, pausa, barra espaciadora,
velocidad, ficha de selección, ambos temas, filas apagadas con su previsión, ausencia de
desborde horizontal y de textos cortados, y que la escena conserve al menos la mitad del
alto (el 45 % con la guía abierta).
Devuelve `{ fallos, errores, medidas }`; pasa cuando las dos primeras listas están vacías.
`destruir()` cancela oyentes, desconecta el observador, vacía registros y quita el DOM.

## 8. Piezas de reemplazo (`src/dobles/`)

`escena-nula.js` e `interfaz-nula.js` cumplen el mismo contrato que la escena y la interfaz
reales, pero con lo mínimo: una escena de texto y una barra de botones. Se activan con
`?escena=nula` o `?interfaz=nula` en la URL y sirven para desarrollar o depurar una pieza sin
depender de la otra. No forman parte del uso normal.

## 9. Construcción y entrega

| Comando | Qué hace |
|---|---|
| `npm install` | Instala three.js, Vite, Vitest y el empaquetador de un solo archivo. |
| `npm run dev` | Servidor de desarrollo con recarga en caliente. |
| `npm test` | Pruebas del núcleo (Vitest, en Node). |
| `npm run validar` | Simulaciones largas y tabla de simulado frente a teórico (`docs/validacion.md`). |
| `npm run build` | Genera `dist/index.html` autocontenido y lo copia a `Simulador-Colas-3D.html`. |
| `python scripts/narrar.py` | Regenera la narración de la guía (necesita `edge-tts`, ffmpeg e internet). No forma parte del build. |
| `npm run pdf` | Une el manual y esta arquitectura en `Simulador-Colas-3D-Manual-y-Arquitectura.pdf`, con la identidad de la universidad. Necesita Python con `markdown-it-py` y `pymupdf`, y el paquete `playwright`; los detalles están en `scripts/pdf/generar.py`. No forma parte del build. |

El entregable es `Simulador-Colas-3D.html`: un archivo de unos 2 MB con todo dentro (JavaScript,
estilos, three.js, tipografía, logo y la narración de la guía). No necesita Node, servidor ni internet para funcionar.

Ese mismo archivo está publicado en línea. Un contenedor `nginx:1.27-alpine` lo sirve como
`index.html`, con HTTPS, en una aplicación de tipo «drop» de Dokploy (se sube un zip; no hay
repositorio ni build en el servidor). Los archivos de la imagen están en `../despliegue/`; la dirección es
https://simulador-colas-3d-w1hcze-656d34-173-212-209-197.sslip.io/.

## 10. Cómo extenderlo

- **Otra distribución de servicio**: añadirla en `distribuciones.js` (catálogo, rango de cv y
  muestreo). La teoría no cambia: Pollaczek-Khinchine solo usa la media y el cv.
- **Otro modelo de un servidor o de varios con servicio exponencial**: añadirlo en `MODELOS`
  (qué fija y sus valores por defecto). El motor ya lo simula. La escena necesita su metáfora y
  la interfaz su explicación.
- **Un modelo fuera de esa familia** (capacidad finita M/M/1/K, prioridades, llegadas no
  Poisson): exige cambios en el motor (rechazo de clientes, disciplina de la fila o flujo de
  llegadas) y sus propias fórmulas en `teoria.js`.
