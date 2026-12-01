# Contrato entre módulos — Simulador 3D de colas

Fuente de verdad de las interfaces entre las piezas. El simulador se construyó con varios
agentes en paralelo (uno coordinaba y los demás hacían la escena, la interfaz y las pruebas);
este contrato es lo que les permitió trabajar por separado e integrar sin retoques.

## Qué es

Simulador 3D didáctico de cuatro modelos de colas: **M/M/1, M/M/s, M/D/1 y M/G/1**. Lo tiene
que entender alguien que no conoce el tema. Materia: Modelos Probabilísticos y Simulación,
Universidad de la Amazonia, 2026-2. Docente: Sergio Darío Barón Porras. Todo el texto visible
va en español.

Se entrega como web estática: `npm run build` produce un único `index.html` autocontenido
(JS y CSS dentro) que se abre con doble clic, sin servidor ni internet. Por eso **no se cargan
recursos externos** (ni CDN, ni fuentes remotas, ni imágenes por URL).

## Mapa y dueños

```
simulador-colas-3d/
  index.html, package.json, vite.config.js   coordinador
  src/main.js        arranque                 coordinador
  src/app.js         estado, bucle, acciones  coordinador
  src/compartido.js  constantes comunes       coordinador
  src/creditos.js    materia, docente, autor  coordinador
  src/base.css       base del documento       coordinador
  src/nucleo/**      motor y teoría           coordinador (pruebas: agente de pruebas)
  src/dobles/**      reemplazos para desarrollar por separado   coordinador
  src/escena/**      mundo 3D con three.js    agente de escena
  src/interfaz/**    interfaz didáctica (DOM) agente de interfaz
  pruebas/**         vitest del núcleo        agente de pruebas
  scripts/**         validación y entrega     agente de pruebas (validar.mjs) / coordinador
  docs/**            documentación            al final, tras integrar
  encargos/**        encargos e informes
```

Cada agente escribe **solo** en su carpeta (más su informe en `encargos/informes/`).

## Unidades

- Tiempo del motor: **minutos**. `lambda` y `mu` van en **clientes por minuto**.
- La interfaz muestra las tasas en clientes por hora (×60) y los tiempos en minutos.
- Velocidad: minutos simulados por segundo real (`VELOCIDADES` de `src/compartido.js`).

## Núcleo (`src/nucleo/index.js`)

Sin DOM ni three.js. Tipos completos en JSDoc dentro de cada archivo.

```js
import { MODELOS, LIMITES, obtenerModelo, normalizarConfig,   // modelos.js
         crearSimulacion, MAX_N_DISTRIBUCION, MAX_COLA_INSTANTANEA, // simulacion.js
         calcularTeoria, MAX_N_TEORIA,                          // teoria.js
         DISTRIBUCIONES_SERVICIO, TIPOS_SERVICIO, cvEfectivo, crearDistribucion, // distribuciones.js
         crearRng } from './nucleo/index.js'
```

- `MODELOS`: los cuatro modelos. De cada uno: `id` (`'mm1'|'mms'|'md1'|'mg1'`), `kendall`,
  `nombre`, `letras {llegadas, servicio, servidores}`, `eligeServidores`, `eligeServicio`,
  `servicioFijo`, `color`, `metafora {lugar, servidor, frase}` y `porDefecto`.
  La metáfora y el color son los mismos en la escena y en la interfaz:
  M/M/1 cafetería del campus (cajero) · M/M/s Registro y Control (ventanillas, fila única) ·
  M/D/1 carnetización (impresora de tiempo fijo) · M/G/1 Bienestar Universitario (médico).
  Lugares y colores siguen la identidad de la Universidad de la Amazonia (`UDLA` en `src/compartido.js`).
- `ConfigSimulacion`: `{ modelo, lambda, mu, servidores, servicio: { tipo, cv }, semilla }`.
  `cv` es el coeficiente de variación del servicio (σ / E[S]). `normalizarConfig` aplica lo que
  el modelo fija (un servidor salvo M/M/s; exponencial en M/M/·; constante en M/D/1).
- `crearSimulacion(config)` devuelve:
  - `avanzar(dt, { sinEventos }?)` → `Evento[]` ocurridos en ese tramo, en orden.
  - `instantanea()` → `Instantanea` (estado para dibujar).
  - `estadisticas()` → `Estadisticas` (medidas observadas).
  - `actualizarConfig(parcial)`, `reiniciarEstadisticas()`, `reiniciar(parcial?)`, `config`.
- `Evento`: `{ tipo: 'llegada'|'inicioServicio'|'salida', t, cliente, … }`
  - llegada: `entreLlegadas`, `enCola`, `enSistema`.
  - inicioServicio: `servidor`, `espera`, `duracion`.
  - salida: `servidor`, `espera`, `servicio`, `tiempoEnSistema`.
- `Instantanea`: `{ t, enSistema, enCola, cola: [{id, tLlegada}], servidores: [{ocupado, cliente,
  tLlegada, tInicio, tFin}], ultimaLlegada, proximaLlegada }`. `cola` va en orden FIFO (el índice
  0 es el siguiente en pasar) y trae como mucho 80 clientes; el total está en `enCola`.
- `Estadisticas`: `{ t, reloj, llegadas, atendidos, enSistema, enCola, L, Lq, rho, P0, W, Wq,
  pEspera, servicioMedio, maxCola, maxEspera, distribucionN[] }`.
- `calcularTeoria(config)` → `Teoria`: `{ estable, rho, cargaOfrecida, esperanzaServicio, cv,
  varianzaServicio, P0, pEspera, Lq, L, Wq, W, Pn }`. Si `rho >= 1`: `estable: false` y
  `Lq, L, Wq, W = Infinity`. `Pn` (P de n en el sistema, n = 0…20) solo existe en M/M/1 y M/M/s.
- Mismas llegadas: dos simulaciones con la misma `semilla` y la misma `lambda` reciben a los
  mismos clientes a las mismas horas (números aleatorios comunes), aunque el modelo sea otro.

## Constantes comunes (`src/compartido.js`)

`ZONAS = ['llegadas','cola','servicio','salida']`, `VELOCIDADES`, `VELOCIDAD_INICIAL`,
`ESCALA_ESPERA` y `colorEspera(espera, tiempoMedioServicio)`: el color de un cliente indica
cuánto lleva en la fila (verde al llegar → amarillo → rojo al llegar a 3 veces el servicio medio).
La escena pinta con esa función y la interfaz explica esa misma escala en su leyenda.

## Aplicación (`src/app.js`)

Dueña del estado y del bucle. En cada cuadro:

1. `eventos = sim.avanzar(dtReal × velocidad)` por cada estación (nada si está en pausa).
2. `mundo.sincronizar(id, sim.instantanea(), eventos)` por cada estación.
3. `interfaz.registrarEventos(id, eventos)` si hubo eventos.
4. `mundo.cuadro(dtReal, velocidad)` (velocidad 0 en pausa).
5. Cada 100 ms: `interfaz.actualizar(estado)`. Cada 500 ms: `mundo.margenes(interfaz.margenes())`.

La escena y la interfaz **nunca se llaman entre sí**: todo pasa por `acciones`.

Modos: `'uno'` (una estación, la del `modeloActivo`) y `'comparar'` (las cuatro a la vez, con la
misma λ y el mismo servicio medio; M/M/s usa `servidores` y M/G/1 usa `servicio`). El `id` de una
estación es el id de su modelo. En el modo `'uno'` cada modelo recuerda sus propios parámetros.

### `EstadoApp` (lo que recibe `interfaz.actualizar`)

```js
{
  modo: 'uno' | 'comparar',
  modeloActivo: 'mm1' | 'mms' | 'md1' | 'mg1',
  corriendo: boolean,
  velocidad: number,            // minutos simulados por segundo real
  semilla: number,
  tema: 'claro' | 'oscuro',
  zonaResaltada: string | null,
  foco: string | null,          // id de la estación enfocada
  seleccion: object | null,     // lo que el usuario tocó en la escena (ver alSeleccionar)
  parametros: { lambda, mu, servidores, servicio: { tipo, cv } },   // conjunto vigente
  previstos: [{ id, config, teoria }],   // teoría de los cuatro modelos con sus parámetros del modo 'uno'
  estaciones: [{ id, modelo, config, instantanea, estadisticas, teoria }],
}
```

### `acciones`

| Acción | Efecto |
|---|---|
| `cambiarModo('uno'｜'comparar')` | Cambia de modo y reconstruye las estaciones. |
| `cambiarModelo(id)` | Pasa al modo `'uno'` con ese modelo. |
| `cambiarParametros({lambda?, mu?, servidores?, servicio?: {tipo?, cv?}})` | Cambia el conjunto vigente. Reinicia las estadísticas observadas; si cambian los servidores, esa estación empieza de cero. |
| `reproducir()`, `pausar()`, `alternarReproduccion()` | Reloj. |
| `cambiarVelocidad(minPorSegundo)` | Velocidad. |
| `reiniciar()` | Minuto 0 con los mismos clientes. |
| `nuevaSemilla()` | Minuto 0 con otra tanda aleatoria. |
| `avanzarRapido(minutos)` | Salta ese tiempo simulado de golpe. |
| `resaltar(zona｜null)` | Resalta una zona en todas las estaciones. |
| `enfocar(id｜null)` | Acerca la cámara a una estación o las encuadra todas. |
| `seleccionar(null)` | Limpia la selección. |
| `cambiarTema('claro'｜'oscuro')` | Tema; también pone `document.documentElement.dataset.tema`. |

## Escena (`src/escena/index.js`)

```js
export function crearMundo(contenedor /* HTMLElement a pantalla completa */, { tema }) → Mundo
```

| Método | Contrato |
|---|---|
| `definirEstaciones(defs)` | `defs: [{ id, modelo, kendall, titulo, servidores, tiempoMedioServicio }]`. Idempotente: una estación con el mismo `id`, `modelo` y `servidores` conserva sus clientes (solo actualiza `tiempoMedioServicio`); las que cambian se reconstruyen; las que faltan se quitan. Reencuadra la cámara si cambia el conjunto. |
| `sincronizar(id, instantanea, eventos)` | Una vez por cuadro y estación. La instantánea manda: un cliente que aparece en ella sin haberse visto llegar se dibuja ya en su sitio; uno que ya no está, se va. `eventos` sirve para animar entradas y salidas; pueden ser cientos a alta velocidad. |
| `reiniciarEstacion(id)` | Quita al instante todos los clientes de esa estación (tras un reinicio o un salto). |
| `cuadro(dtRealSeg, velocidad)` | Avanza animaciones y dibuja un cuadro. `velocidad` 0 = en pausa. |
| `enfocar(id｜null)` | Movimiento suave de cámara a esa estación, o a todas. |
| `resaltar(zona｜null)` | Destaca esa zona en todas las estaciones y atenúa el resto. |
| `alSeleccionar(cb)` | `cb({ estacion, tipo: 'cliente'｜'servidor'｜'estacion', cliente?, servidor? })` al tocar algo, o `cb(null)` al tocar el vacío. |
| `margenes({arriba, derecha, abajo, izquierda})` | Píxeles tapados por la interfaz: las estaciones se encuadran en el área libre. |
| `tema('claro'｜'oscuro')` | Cambia fondo, luces y colores. |
| `redimensionar()` | Opcional si ya usas `ResizeObserver`. |
| `destruir()` | Libera WebGL, oyentes y DOM. |

## Interfaz (`src/interfaz/index.js`)

```js
export function crearInterfaz(raiz /* #interfaz, encima de la escena, pointer-events: none */,
  { modelos, distribuciones, limites, velocidades, creditos, acciones }) → Interfaz
```

| Método | Contrato |
|---|---|
| `actualizar(estado)` | Recibe `EstadoApp` unas 10 veces por segundo y tras cada acción. Debe ser barato: no reconstruyas el DOM entero en cada llamada. Tolera saltos de `instantanea.t` (reinicios y `avanzarRapido`). |
| `registrarEventos(idEstacion, eventos)` | Eventos del cuadro, para histogramas y series. |
| `margenes()` | `{arriba, derecha, abajo, izquierda}` en píxeles que tapan tus paneles. |
| `destruir()` | Quita DOM y oyentes. |

`#interfaz` tiene `pointer-events: none`: reactívalos en cada panel para que el resto de la
pantalla siga moviendo la cámara de la escena.

## Desarrollo por separado

- `?escena=nula` usa una escena de texto (`src/dobles/escena-nula.js`).
- `?interfaz=nula` usa una barra mínima de botones (`src/dobles/interfaz-nula.js`).
- Otros parámetros: `?modo=comparar`, `?modelo=mg1`, `?velocidad=16`, `?pausa=1`, `?semilla=7`,
  `?tema=oscuro`.
- En la consola: `window.__colas` → `{ acciones, vista(), mundo, interfaz, estaciones() }`.
- Puertos de desarrollo usados: escena **5311**, interfaz **5312**, integración **5310**
  (`npx vite --port <puerto> --strictPort`).

## Reglas

- Sin dependencias nuevas, salvo fuentes `@fontsource*` que instale el dueño de la interfaz.
  three.js ya está (`three` y `three/addons/*`).
- Nada de `window.alert`, `confirm` ni `prompt`: usa un `<dialog>` propio.
- Respeta `prefers-reduced-motion`.
- Tiene que ir fluido en un portátil con gráfica integrada y en un iPhone (Safari, WebGL 2).
- El PC tiene poca memoria: un solo navegador por agente, para tu servidor de desarrollo al
  terminar y no lances más de un subagente a la vez.
