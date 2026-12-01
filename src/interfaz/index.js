import './estilos.css'
import { crearDistribucion, crearRng } from '../nucleo/index.js'
import { ESCALA_ESPERA, ZONAS } from '../compartido.js'
import { GLOSARIO, RECORRIDO } from './contenido.js'
import { numero as n, escapar as h, serie, histograma, distribucion, comparacion } from './graficas.js'
import { formulas } from './formulas.js'
import { icono } from './iconos.js'
import { NARRACION } from './narracion.js'
import logoUdla from './recursos/logo-udla.png'

/**
 * Interfaz del simulador: un tablero de llegadas y salidas como el de una terminal.
 *
 * - Banda superior (el tablero): cada modelo es una fila viva con su ocupación, su fila y su
 *   espera en casillas que voltean al cambiar.
 * - Banda inferior (el andén): los eventos de la simulación anunciados uno a uno y las teclas.
 * - Placas blancas para leer: paneles, guía flotante y ficha de lo que se toca en la escena.
 * - La guía, además, se oye: cada paso trae su narración.
 *
 * No llama a la escena ni al motor: todo cambio pasa por `acciones`.
 */

const MEDIDAS = [
  ['L', 'Personas en el sistema', 'clientes'],
  ['Lq', 'Personas en la fila', 'clientes'],
  ['W', 'Tiempo total por cliente', 'min'],
  ['Wq', 'Espera en la fila', 'min'],
  ['rho', 'Ocupación de los servidores', '%'],
  ['P0', 'Probabilidad de sistema vacío', '%'],
  ['pEspera', 'Probabilidad de esperar', '%'],
]
const SIMBOLO = { rho: 'ρ', pEspera: 'P(esperar)' }
const PANELES = {
  controles: 'Prueba otra situación',
  ver: 'Qué estás viendo',
  medidas: 'Simulación frente a teoría',
  graficas: 'Mira cómo cambia',
  formulas: 'Las cuentas, paso a paso',
  glosario: 'Palabras para entender',
}
const ACCESOS = [
  ['ver', 'Qué veo'],
  ['controles', 'Controles'],
  ['medidas', 'Medidas'],
  ['graficas', 'Gráficas'],
  ['formulas', 'Fórmulas'],
  ['glosario', 'Glosario'],
]
const NOMBRE_ZONA = { llegadas: 'Llegadas', cola: 'Fila', servicio: 'Servicio', salida: 'Salida' }
const ANUNCIOS_MAXIMOS = 3
/** Una casilla voltea en dos golpes secos, como la paleta de un tablero mecánico. */
const GIRO = [
  { transform: 'scaleY(1)', easing: 'steps(1, end)' },
  { transform: 'scaleY(0.1)', offset: 0.45, easing: 'steps(1, end)' },
  { transform: 'scaleY(1)' },
]

const valor = (v, unidad) => (unidad === '%' ? `${n(v * 100, 1)} %` : n(v))

/** Lo que distingue a cada modelo, en dos piezas: quién atiende y cómo es la duración del servicio. */
function rasgo(modelo, servidores) {
  if (modelo.id === 'mm1') return ['Un cajero', 'al azar']
  if (modelo.id === 'mms') {
    return [servidores ? `${servidores} ${servidores === 1 ? 'ventanilla' : 'ventanillas'}` : 'Ventanillas', 'al azar']
  }
  if (modelo.id === 'md1') return ['Una máquina', 'fija']
  return ['Un médico', 'variable']
}

export function crearInterfaz(raiz, { modelos, distribuciones, limites, velocidades, creditos, acciones }) {
  const cancelar = new AbortController()
  const { signal } = cancelar
  const reducido = matchMedia('(prefers-reduced-motion: reduce)')
  let ultimo = null
  let panel = null
  let guiaAbierta = false
  let destruyendo = false
  let firma = ''
  let firmaVista = ''
  let firmaFormula = ''
  let firmaPreview = ''
  let relojGrafica = 0
  let paso = 0
  let zonaFijada = null
  let ultimoDisparador = null
  let anuncios = []
  let anunciosSucios = true
  const registros = new Map()
  const registro = (id) => {
    if (!registros.has(id)) registros.set(id, { puntos: [], llegadas: [], servicios: [], t: -1, observado: -1, salto: false })
    return registros.get(id)
  }
  const modeloDe = (id) => modelos.find((m) => m.id === id) || modelos[0]
  const firmaCreditos = `${h(creditos.materia)} · Docente: ${h(creditos.docente)} · ${h(creditos.universidad)} · ${h(creditos.periodo)} · ${h(creditos.autor)}`

  raiz.classList.add('t-app')
  raiz.innerHTML = `
    <header class="t-tablero">
      <div class="t-rotulo">
        <img class="t-placa-logo" src="${logoUdla}" alt="Universidad de la Amazonia" width="44" height="44">
        <div class="t-titulo">
          <h1>${h(creditos.titulo)}</h1>
          <p class="t-creditos"><span>${h(creditos.materia)}</span><span>Docente: ${h(creditos.docente)}</span></p>
        </div>
        <div class="t-rotulo-teclas">
          <button class="t-tecla" data-accion="comparar" aria-pressed="false" aria-label="Comparar los cuatro modelos a la vez">${icono('cuatro')}<span>Los 4</span></button>
          <button class="t-tecla t-solo-icono" data-accion="tema" aria-label="Cambiar al tema oscuro"></button>
        </div>
      </div>
      <div class="t-tabla" role="group" aria-label="Modelos de colas">
        <div class="t-encabezados" aria-hidden="true">
          <span>Modelo</span><span>Lugar</span><span class="t-c-servicio">Atiende · duración</span>
          <span class="t-c-num">Ocupación</span><span class="t-c-num">En fila</span>
          <span class="t-c-num t-c-espera">Espera, min</span><span class="t-c-estado">Estado</span>
        </div>
        ${modelos.map((m) => `
        <button class="t-fila" data-modelo="${m.id}" aria-pressed="false">
          <span class="t-c-modelo">${h(m.kendall)}</span>
          <span class="t-c-lugar">${h(m.metafora.lugar)}</span>
          <span class="t-c-servicio" data-celda="servicio"><span></span><span></span></span>
          <span class="t-c-num t-casillas" data-celda="ocup"></span>
          <span class="t-c-num t-casillas" data-celda="fila"></span>
          <span class="t-c-num t-c-espera t-casillas" data-celda="espera"></span>
          <span class="t-c-estado" data-celda="estado"></span>
        </button>`).join('')}
      </div>
    </header>

    <aside class="t-ficha t-placa" hidden aria-label="Lo que tocaste en la escena">
      <button class="t-tecla-placa t-solo-icono" data-accion="deseleccionar" aria-label="Cerrar la ficha">${icono('cerrar')}</button>
      <div data-ref="seleccion"></div>
    </aside>

    <aside class="t-guia t-placa" hidden aria-label="Recorrido guiado">
      <div class="t-guia-cabecera">
        <h2 data-ref="guia-titulo"></h2>
        <button class="t-tecla-placa t-solo-icono" data-accion="voz" aria-pressed="true" aria-label="Silenciar la narración">${icono('voz')}</button>
        <button class="t-tecla-placa t-solo-icono" data-accion="saltar" aria-label="Cerrar el recorrido">${icono('cerrar')}</button>
      </div>
      <p class="t-guia-texto" data-ref="guia-texto"></p>
      <div class="t-guia-pie">
        <span class="t-guia-paso" data-ref="paso"></span>
        <div class="t-guia-puntos" aria-hidden="true">${RECORRIDO.map(() => '<i></i>').join('')}</div>
        <button class="t-tecla-placa t-solo-icono" data-accion="anterior" aria-label="Paso anterior">${icono('anterior')}</button>
        <button class="t-tecla-placa t-llena" data-accion="siguiente">Siguiente</button>
      </div>
    </aside>

    <section class="t-panel t-placa" hidden aria-labelledby="t-titulo-panel">
      <div class="t-panel-cabecera">
        <h2 id="t-titulo-panel"></h2>
        <button class="t-tecla t-solo-icono" data-accion="cerrar" aria-label="Cerrar el panel">${icono('cerrar')}</button>
      </div>
      <div class="t-panel-cuerpo">
        <section data-seccion="controles" hidden>
          <p class="q-nota">Cambia una cosa y mira la fila. Al cambiar un parámetro empieza una medición nueva; los estudiantes presentes siguen su recorrido.</p>
          <label class="t-control" for="t-lambda">
            <span class="t-control-nombre">Llegan en promedio</span>
            <strong data-ref="lambda"></strong>
            <span class="t-ayuda">Tasa de llegadas · λ</span>
            <input id="t-lambda" type="range" min="${limites.lambdaMin * 60}" max="${limites.lambdaMax * 60}" step="0.1">
          </label>
          <label class="t-control" for="t-media">
            <span class="t-control-nombre">Atender a cada uno toma en promedio</span>
            <strong data-ref="media"></strong>
            <span class="t-ayuda" data-ref="mu"></span>
            <input id="t-media" type="range" min="${1 / limites.muMax}" max="${1 / limites.muMin}" step="0.1">
          </label>
          <label class="t-control" for="t-servidores" data-ref="control-servidores">
            <span class="t-control-nombre">Ventanillas que atienden</span>
            <strong data-ref="servidores"></strong>
            <span class="t-ayuda">Servidores en M/M/s · una sola fila</span>
            <input id="t-servidores" type="range" min="${limites.servidoresMin}" max="${limites.servidoresMax}" step="1">
          </label>
          <div data-ref="control-servicio">
            <label class="t-control" for="t-forma">
              <span class="t-control-nombre">Forma del tiempo de servicio</span>
              <select id="t-forma" class="t-campo">${distribuciones.map((d) => `<option value="${d.id}">${h(d.nombre)}</option>`).join('')}</select>
            </label>
            <p class="q-nota" data-ref="forma-descripcion"></p>
            <label class="t-control" for="t-cv">
              <span class="t-control-nombre">Variabilidad del servicio</span>
              <strong data-ref="cv"></strong>
              <span class="t-ayuda">cv = desviación estándar / media</span>
              <input id="t-cv" type="range" step="0.01">
            </label>
            <p class="q-nota">Con cv = 0 el servicio es fijo, como en M/D/1. Con cv = 1 da los mismos promedios que M/M/1; con la forma Gamma, además, es exponencial.</p>
            <figure>
              <figcaption>Así pueden variar las consultas</figcaption>
              <div data-ref="preview"></div>
              <p class="q-nota">Vista previa de 2.000 muestras independientes; no altera a los estudiantes de la simulación.</p>
            </figure>
          </div>
          <h3>Escenarios de un toque</h3>
          <div class="t-escenarios">
            <button class="t-tecla-placa" data-escenario="0.5"><b>Tranquilo</b><small>ρ ≈ 0,5</small></button>
            <button class="t-tecla-placa" data-escenario="0.9"><b>Hora pico</b><small>ρ ≈ 0,9</small></button>
            <button class="t-tecla-placa" data-escenario="1.1"><b>Colapso</b><small>ρ > 1</small></button>
          </div>
          <p class="q-nota">Al comparar, el escenario usa la capacidad de los modelos con un servidor. M/M/s tiene capacidad adicional.</p>
          <h3>Repite el experimento</h3>
          <div class="t-acciones">
            <button class="t-tecla-placa" data-accion="reiniciar">Reiniciar</button>
            <button class="t-tecla-placa" data-accion="semilla">Otra tanda aleatoria</button>
            <button class="t-tecla-placa" data-accion="adelantar">Adelantar 8 horas</button>
            <button class="t-tecla-placa" data-accion="adelantarLargo">Adelantar 1.000 horas</button>
          </div>
          <p class="q-nota">Con 1.000 horas pasan miles de estudiantes: lo simulado queda mucho más cerca de la teoría.</p>
          <p class="q-nota" data-ref="semilla"></p>
        </section>

        <section data-seccion="ver" hidden>
          <div data-ref="explicacion"></div>
          <h3>Cómo se lee el tablero</h3>
          <p>La fila encendida va en vivo: cuenta lo que pasa ahora en la escena. Las apagadas muestran lo que la teoría prevé para ese modelo, marcado con ≈. Toca una fila para verla en vivo.</p>
          <h3>Recorre las cuatro zonas</h3>
          <div class="t-zonas">${ZONAS.map((z) => `<button class="t-tecla-placa" data-zona="${z}" aria-pressed="false">${NOMBRE_ZONA[z]}</button>`).join('')}</div>
          <p class="q-nota">Toca una zona para resaltarla en la escena. Tócala otra vez para quitar el énfasis.</p>
          <h3>El color cuenta cuánto esperan</h3>
          <div class="t-escala">${ESCALA_ESPERA.colores.map((c, i) => `<span><i style="background:${c}" aria-hidden="true"></i>${['Acaba de llegar', 'Espera intermedia', 'Espera larga'][i]}</span>`).join('')}</div>
          <p class="q-nota" data-ref="escala"></p>
          <button class="t-tecla-placa t-llena t-ancha" data-abrir="guia">Empezar el recorrido guiado</button>
          <p class="t-firma">${firmaCreditos}</p>
        </section>

        <section data-seccion="medidas" hidden>
          <p class="q-nota">Las cifras simuladas se acercan a la teoría cuanto más tiempo se observa. Una tanda corta puede diferir mucho, sobre todo cerca de ρ = 1.</p>
          <div data-ref="medidas"></div>
          <p class="q-nota">L y Lq son promedios sobre el tiempo. W usa a quienes ya salieron; Wq, a quienes ya empezaron servicio. Al inicio puede no haber observaciones.</p>
        </section>

        <section data-seccion="graficas" hidden>
          <label class="t-control" for="t-estacion-grafica">
            <span class="t-control-nombre">Estación que observas</span>
            <select id="t-estacion-grafica" class="t-campo"></select>
          </label>
          <div data-ref="graficas"></div>
        </section>

        <section data-seccion="formulas" hidden>
          <label class="t-control" for="t-estacion-formula">
            <span class="t-control-nombre">Modelo del tablero</span>
            <select id="t-estacion-formula" class="t-campo"></select>
          </label>
          <div data-ref="formulas"></div>
        </section>

        <section data-seccion="glosario" hidden>
          <div class="t-glosario">${GLOSARIO.map((g) => `<details><summary>${h(g.termino)}${icono('siguiente')}</summary><p>${h(g.definicion)}</p></details>`).join('')}</div>
          <p class="t-firma">${firmaCreditos}</p>
        </section>
      </div>
    </section>

    <footer class="t-anden">
      <p class="t-colapso" data-ref="colapso" hidden>Sin equilibrio: <span>llegan más de los que se pueden atender y </span>la fila crece sin parar.</p>
      <ol class="t-anuncios" data-ref="anuncios" aria-label="Últimos eventos de la simulación"></ol>
      <div class="t-mando">
        <button class="t-tecla t-tecla-clara" data-accion="pausa"></button>
        <label class="t-sr" for="t-velocidad">Velocidad, en minutos simulados por segundo real</label>
        <select id="t-velocidad" class="t-tecla">${velocidades.map((v) => `<option value="${v}">${v} min/s</option>`).join('')}</select>
        <div class="t-reloj"><span class="t-etiqueta">Minuto</span><span class="t-casillas" data-ref="reloj"></span></div>
        <button class="t-tecla t-solo-ancho" data-accion="adelantar" aria-label="Adelantar 8 horas simuladas">${icono('adelantar')}<span>8 h</span></button>
        <button class="t-tecla t-solo-ancho" data-accion="reiniciar" aria-label="Volver al minuto cero">${icono('reiniciar')}<span>Reiniciar</span></button>
      </div>
      <nav class="t-accesos" aria-label="Herramientas para aprender">
        <button class="t-tecla" data-abrir="guia" aria-expanded="false">Guía</button>
        <div class="t-accesos-resto">${ACCESOS.map(([id, texto]) => `<button class="t-tecla" data-abrir="${id}" aria-controls="t-titulo-panel" aria-expanded="false">${texto}</button>`).join('')}</div>
        <button class="t-tecla t-solo-estrecho" data-accion="menu" aria-expanded="false" aria-label="Más herramientas">${icono('mas')}<span>Más</span></button>
      </nav>
    </footer>

    <div class="t-sr" data-ref="aviso" role="status" aria-live="polite"></div>

    <dialog class="t-bienvenida" aria-labelledby="t-bienvenida-titulo">
      <div class="t-bienvenida-caja">
        <img class="t-placa-logo" src="${logoUdla}" alt="Universidad de la Amazonia" width="88" height="88">
        <h2 id="t-bienvenida-titulo">${h(creditos.titulo)}</h2>
        <ol class="t-bienvenida-modelos" aria-label="Los cuatro modelos y su lugar del campus">${modelos.map((m) => `<li><span class="t-sr">${h(m.kendall)}, ${h(m.metafora.lugar)}</span><span class="t-casillas" aria-hidden="true">${[...m.kendall].map((c) => `<span class="t-casilla">${h(c)}</span>`).join('')}</span><span class="t-bienvenida-lugar" aria-hidden="true">${h(m.metafora.lugar)}</span></li>`).join('')}</ol>
        <p class="t-bienvenida-texto">Mira cómo se forma una fila en cuatro lugares del campus. Los estudiantes llegan al azar, esperan su turno, los atienden y salen.</p>
        <dl class="t-bienvenida-creditos">
          <div><dt>Materia</dt><dd>${h(creditos.materia)}</dd></div>
          <div><dt>Docente</dt><dd>${h(creditos.docente)}</dd></div>
          <div><dt>Universidad</dt><dd>${h(creditos.universidad)} · ${h(creditos.periodo)}</dd></div>
          <div><dt>Autores</dt><dd>${h(creditos.autor)}</dd></div>
        </dl>
        <div class="t-bienvenida-teclas">
          <button class="t-tecla t-tecla-clara" data-accion="empezarGuia">Empezar el recorrido guiado</button>
          <button class="t-tecla" data-accion="explorar">Explorar por mi cuenta</button>
        </div>
      </div>
    </dialog>`

  const $ = (selector) => raiz.querySelector(selector)
  const $$ = (selector) => [...raiz.querySelectorAll(selector)]
  const refs = Object.fromEntries($$('[data-ref]').map((el) => [el.dataset.ref, el]))
  const tablero = $('.t-tablero')
  const anden = $('.t-anden')
  const hoja = $('.t-panel')
  const cuerpo = $('.t-panel-cuerpo')
  const guia = $('.t-guia')
  const ficha = $('.t-ficha')
  const accesos = $('.t-accesos')
  const bienvenida = $('.t-bienvenida')
  const filas = Object.fromEntries(
    $$('.t-fila').map((el) => [
      el.dataset.modelo,
      { el, ...Object.fromEntries([...el.querySelectorAll('[data-celda]')].map((c) => [c.dataset.celda, c])) },
    ]),
  )

  const escribir = (el, texto) => {
    if (el.textContent !== texto) el.textContent = texto
  }
  const fijar = (id, v) => {
    const el = $(id)
    if (document.activeElement !== el) el.value = String(v)
  }
  const avisar = (texto) => escribir(refs.aviso, texto)
  const estacionElegida = (id) => ultimo.estaciones.find((e) => e.id === $(id).value) || ultimo.estaciones[0]

  /**
   * Escribe un texto en casillas de tablero, una por carácter, y voltea solo las que cambian,
   * en cascada de izquierda a derecha.
   * @param {HTMLElement} el contenedor `.t-casillas`
   * @param {string} texto
   * @param {boolean} voltear animar el cambio (solo donde el cambio es un hecho, no un reloj)
   */
  function casillas(el, texto, voltear = false) {
    const letras = [...texto]
    while (el.children.length < letras.length) {
      const casilla = document.createElement('span')
      casilla.className = 't-casilla'
      el.append(casilla)
    }
    while (el.children.length > letras.length) el.lastChild.remove()
    letras.forEach((letra, i) => {
      const casilla = el.children[i]
      if (casilla.textContent === letra) return
      const estreno = casilla.textContent === ''
      casilla.textContent = letra
      if (voltear && !estreno && !reducido.matches && casilla.animate) casilla.animate(GIRO, { duration: 170, delay: i * 30 })
    })
  }

  // ── Geometría: dónde termina el tablero y dónde empieza el andén ────────────

  const ajustarGeometria = () => {
    raiz.style.setProperty('--t-techo', `${tablero.getBoundingClientRect().bottom + 10}px`)
    raiz.style.setProperty('--t-suelo', `${window.innerHeight - anden.getBoundingClientRect().top + 10}px`)
  }
  const observador = new ResizeObserver(ajustarGeometria)
  observador.observe(tablero)
  observador.observe(anden)
  window.addEventListener('resize', ajustarGeometria, { signal })

  // ── Narración de la guía ────────────────────────────────────────────────────
  // Un solo reproductor para todos los pasos: una vez que suena por un toque del usuario, el
  // navegador le deja seguir sonando al cambiar de paso (también en el iPhone).

  const voz = new Audio()
  voz.preload = 'auto'
  const teclaVoz = $('[data-accion="voz"]')
  let narrar = true
  try {
    narrar = localStorage.getItem('colas3d.narracion') !== '0'
  } catch {
    /* sin almacenamiento: la narración empieza activa */
  }
  function marcarVoz() {
    const iconoVoz = narrar ? 'voz' : 'silencio'
    if (teclaVoz.dataset.icono !== iconoVoz) {
      teclaVoz.dataset.icono = iconoVoz
      teclaVoz.innerHTML = icono(iconoVoz)
      teclaVoz.setAttribute('aria-pressed', String(narrar))
      teclaVoz.setAttribute('aria-label', narrar ? 'Silenciar la narración' : 'Activar la narración')
    }
    teclaVoz.classList.toggle('t-sonando', narrar && !voz.paused && !voz.ended)
  }
  function callar() {
    voz.pause()
    marcarVoz()
  }
  /** Cuenta el paso actual desde el principio, si la narración está activa. */
  function narrarPaso() {
    voz.pause()
    if (narrar && NARRACION[paso]) {
      voz.src = NARRACION[paso]
      // Sin un toque previo del usuario el navegador no deja sonar: la guía sigue, en silencio.
      voz.play().catch(() => {})
    }
    marcarVoz()
  }
  for (const evento of ['play', 'pause', 'ended']) voz.addEventListener(evento, marcarVoz, { signal })
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) voz.pause()
    },
    { signal },
  )
  marcarVoz()

  // ── Paneles, guía y menú ────────────────────────────────────────────────────

  function marcarAccesos() {
    for (const el of $$('[data-abrir]')) {
      el.setAttribute('aria-expanded', String(el.dataset.abrir === 'guia' ? guiaAbierta : el.dataset.abrir === panel))
    }
  }
  function cerrarMenu() {
    accesos.classList.remove('t-menu-abierto')
    $('[data-accion="menu"]').setAttribute('aria-expanded', 'false')
  }
  function abrir(id, disparador) {
    cerrarMenu()
    if (id === 'guia') {
      if (guiaAbierta) cerrarGuia()
      else abrirGuia(disparador)
      return
    }
    if (guiaAbierta) cerrarGuia()
    panel = panel === id ? null : id
    hoja.hidden = !panel
    raiz.classList.toggle('t-con-panel', Boolean(panel))
    for (const el of $$('[data-seccion]')) el.hidden = el.dataset.seccion !== panel
    marcarAccesos()
    if (panel) {
      ultimoDisparador = disparador || document.activeElement
      escribir($('#t-titulo-panel'), PANELES[panel])
      cuerpo.scrollTop = 0
      firmaFormula = ''
      relojGrafica = 0
      if (ultimo) actualizar(ultimo)
      $('[data-accion="cerrar"]').focus({ preventScroll: true })
    } else {
      zonaFijada = null
      acciones.resaltar(null)
      if (ultimoDisparador?.isConnected) ultimoDisparador.focus({ preventScroll: true })
    }
  }
  const cerrar = () => {
    if (panel) abrir(panel)
  }

  function mostrarPaso() {
    const p = RECORRIDO[paso]
    escribir(refs.paso, `${paso + 1} / ${RECORRIDO.length}`)
    escribir(refs['guia-titulo'], p.titulo)
    escribir(refs['guia-texto'], p.texto)
    $('[data-accion="anterior"]').disabled = paso === 0
    escribir($('[data-accion="siguiente"]'), paso === RECORRIDO.length - 1 ? 'Terminar' : 'Siguiente')
    $$('.t-guia-puntos i').forEach((el, i) => el.classList.toggle('t-activo', i === paso))
    if (p.modelo) acciones.cambiarModelo(p.modelo)
    if (p.comparar) acciones.cambiarModo('comparar')
    acciones.resaltar(p.zona || null)
    narrarPaso()
  }
  // La guía es una tarjeta flotante, no un panel: explica sin tapar la escena.
  function abrirGuia(disparador) {
    if (panel) abrir(panel)
    guiaAbierta = true
    guia.hidden = false
    raiz.classList.add('t-con-guia')
    paso = 0
    mostrarPaso()
    marcarAccesos()
    ultimoDisparador = disparador || document.activeElement
    $('[data-accion="siguiente"]').focus({ preventScroll: true })
  }
  function cerrarGuia() {
    if (!guiaAbierta) return
    guiaAbierta = false
    guia.hidden = true
    callar()
    raiz.classList.remove('t-con-guia')
    zonaFijada = null
    acciones.resaltar(null)
    marcarAccesos()
  }

  function escenario(rho) {
    const p = ultimo.parametros
    const s = ultimo.modo === 'comparar' ? 1 : modeloDe(ultimo.modeloActivo).eligeServidores ? p.servidores : 1
    const mu = Math.max(limites.muMin, Math.min(p.mu, limites.lambdaMax / (s * rho)))
    acciones.cambiarParametros({ mu, lambda: Math.max(limites.lambdaMin, Math.min(limites.lambdaMax, mu * s * rho)) })
    avisar(`Escenario aplicado. Ocupación objetivo ${n(rho, 1)}.`)
  }

  function limpiarAnuncios() {
    anuncios = []
    anunciosSucios = true
  }

  const ejecutores = {
    tema: () => acciones.cambiarTema(ultimo.tema === 'claro' ? 'oscuro' : 'claro'),
    comparar: () => acciones.cambiarModo(ultimo.modo === 'comparar' ? 'uno' : 'comparar'),
    pausa: () => acciones.alternarReproduccion(),
    cerrar,
    deseleccionar: () => acciones.seleccionar(null),
    menu: () => {
      const abierto = accesos.classList.toggle('t-menu-abierto')
      $('[data-accion="menu"]').setAttribute('aria-expanded', String(abierto))
    },
    reiniciar: () => {
      registros.clear()
      limpiarAnuncios()
      acciones.reiniciar()
      avisar('Simulación reiniciada con la misma tanda.')
    },
    semilla: () => {
      registros.clear()
      limpiarAnuncios()
      acciones.nuevaSemilla()
      avisar('Nueva tanda aleatoria.')
    },
    adelantar: () => {
      acciones.avanzarRapido(480)
      avisar('Han pasado 8 horas simuladas. Los histogramas solo incluyen eventos vistos durante la reproducción.')
    },
    // Salto largo: miles de estudiantes de golpe, para ver cómo lo simulado se acerca a la teoría.
    adelantarLargo: () => {
      acciones.avanzarRapido(60000)
      avisar('Han pasado 1.000 horas simuladas. Compara ahora lo simulado con la teoría.')
    },
    empezarGuia: () => {
      bienvenida.close()
      abrirGuia()
    },
    explorar: () => bienvenida.close(),
    anterior: () => {
      if (paso > 0) {
        paso--
        mostrarPaso()
      }
    },
    siguiente: () => {
      if (paso < RECORRIDO.length - 1) {
        paso++
        mostrarPaso()
      } else {
        cerrarGuia()
        avisar('Recorrido terminado. Sigue experimentando.')
      }
    },
    saltar: cerrarGuia,
    // Silencia o vuelve a contar el paso actual; la elección se recuerda.
    voz: () => {
      narrar = !narrar
      try {
        localStorage.setItem('colas3d.narracion', narrar ? '1' : '0')
      } catch {
        /* sin almacenamiento */
      }
      if (narrar) narrarPaso()
      else callar()
      avisar(narrar ? 'Narración activada.' : 'Narración silenciada.')
    },
  }

  raiz.addEventListener(
    'click',
    (ev) => {
      const boton = ev.target.closest('button')
      if (!boton || !ultimo) return
      if (boton.dataset.abrir) abrir(boton.dataset.abrir, boton)
      else if (boton.dataset.modelo) acciones.cambiarModelo(boton.dataset.modelo)
      else if (boton.dataset.escenario) escenario(Number(boton.dataset.escenario))
      else if (boton.dataset.zona) {
        zonaFijada = zonaFijada === boton.dataset.zona ? null : boton.dataset.zona
        acciones.resaltar(zonaFijada)
      } else if (boton.dataset.accion) ejecutores[boton.dataset.accion]?.()
    },
    { signal },
  )

  const alCambiar = (id, fn) => $(id).addEventListener('input', (ev) => fn(ev.target.value), { signal })
  alCambiar('#t-lambda', (v) => acciones.cambiarParametros({ lambda: Number(v) / 60 }))
  alCambiar('#t-media', (v) => acciones.cambiarParametros({ mu: 1 / Number(v) }))
  alCambiar('#t-servidores', (v) => acciones.cambiarParametros({ servidores: Number(v) }))
  alCambiar('#t-forma', (v) => {
    const d = distribuciones.find((x) => x.id === v)
    acciones.cambiarParametros({ servicio: { tipo: v, cv: Math.min(d.cvMax, Math.max(d.cvMin, ultimo.parametros.servicio.cv)) } })
  })
  alCambiar('#t-cv', (v) => acciones.cambiarParametros({ servicio: { cv: Number(v) } }))
  alCambiar('#t-velocidad', (v) => acciones.cambiarVelocidad(Number(v)))
  alCambiar('#t-estacion-grafica', () => {
    relojGrafica = 0
    actualizar(ultimo)
  })
  alCambiar('#t-estacion-formula', () => {
    firmaFormula = ''
    actualizar(ultimo)
  })

  // Bienvenida: la portada. Se da por vista al cerrarla, no al mostrarla, para que una recarga
  // a medias no se la salte. Sin almacenamiento disponible se muestra en cada carga.
  let bienvenidaVista = false
  try {
    bienvenidaVista = sessionStorage.getItem('colas3d.bienvenida') === '1'
  } catch {
    /* sin almacenamiento */
  }
  bienvenida.addEventListener(
    'close',
    () => {
      try {
        sessionStorage.setItem('colas3d.bienvenida', '1')
      } catch {
        /* sin almacenamiento */
      }
    },
    { signal },
  )
  if (!bienvenidaVista && typeof bienvenida.showModal === 'function') {
    bienvenida.showModal()
    if (!reducido.matches) {
      $$('.t-bienvenida .t-casilla').forEach((casilla, i) => casilla.animate?.(GIRO, { duration: 190, delay: 300 + i * 40, fill: 'backwards' }))
    }
  }

  document.addEventListener(
    'keydown',
    (ev) => {
      if (ev.key === 'Escape') {
        cerrarMenu()
        cerrar()
        cerrarGuia()
      }
      const enControl = ev.target.closest('input,select,textarea,button,summary,[contenteditable]')
      if (ev.code === 'Space' && !ev.repeat && !ev.altKey && !ev.ctrlKey && !ev.metaKey && !enControl) {
        ev.preventDefault()
        acciones.alternarReproduccion()
      }
    },
    { signal },
  )
  // Tocar fuera del menú de herramientas lo cierra.
  document.addEventListener(
    'pointerdown',
    (ev) => {
      if (accesos.classList.contains('t-menu-abierto') && !accesos.contains(ev.target)) cerrarMenu()
    },
    { signal },
  )

  // ── Anuncios: cada evento de la simulación, dicho como en una terminal ─────

  function anunciar(t, texto) {
    anuncios.unshift({ t, texto })
    if (anuncios.length > ANUNCIOS_MAXIMOS) anuncios.length = ANUNCIOS_MAXIMOS
    anunciosSucios = true
  }
  let ultimoVolteoAnuncio = 0
  function pintarAnuncios() {
    if (!anunciosSucios) return
    anunciosSucios = false
    refs.anuncios.innerHTML = anuncios.length
      ? anuncios.map((a) => `<li><span class="t-anuncio-minuto">${String(Math.floor(a.t)).padStart(4, '0')}</span><span>${h(a.texto)}</span></li>`).join('')
      : '<li class="t-anuncio-vacio"><span>Aquí se anuncia cada llegada y cada salida</span></li>'
    const ahora = performance.now()
    if (anuncios.length && !reducido.matches && ahora - ultimoVolteoAnuncio > 600) {
      ultimoVolteoAnuncio = ahora
      refs.anuncios.firstElementChild.animate?.(GIRO, 170)
    }
  }

  // ── Lo que cambia con el estado ─────────────────────────────────────────────

  /** Cifra prevista por la teoría: «≈4», «≈25,0» o «∞» cuando no hay equilibrio. */
  const previsto = (v, decimales, ancho) => {
    if (!Number.isFinite(v)) return '∞'.padStart(ancho, ' ')
    const tope = decimales ? 999 : 99
    return `≈${v > tope ? `${tope}+` : n(v, decimales)}`.padStart(ancho, ' ')
  }
  /** Espera media observada, en cinco casillas como mucho. */
  const esperaMedida = (v) => (v < 999.95 ? n(v, 1) : String(Math.min(99999, Math.round(v)))).padStart(5, ' ')
  const atributo = (el, nombre, v) => {
    if (el.getAttribute(nombre) !== v) el.setAttribute(nombre, v)
  }

  /**
   * Una fila por modelo. La que se simula va en vivo; las demás muestran lo que la teoría prevé
   * con sus propios parámetros, para que ninguna fila del tablero quede en blanco.
   */
  function pintarFilas(estado) {
    const comparar = estado.modo === 'comparar'
    for (const m of modelos) {
      const fila = filas[m.id]
      const viva = estado.estaciones.find((x) => x.id === m.id)
      const fuente = viva || estado.previstos?.find((x) => x.id === m.id)
      const teoria = fuente?.teoria
      fila.el.classList.toggle('t-apagada', !viva)
      fila.el.classList.toggle('t-colapsada', Boolean(teoria && !teoria.estable))
      fila.el.setAttribute('aria-pressed', String(!comparar && estado.modeloActivo === m.id))
      const [quien, como] = rasgo(m, fuente?.config.servidores)
      escribir(fila.servicio.children[0], quien)
      escribir(fila.servicio.children[1], como)
      if (!teoria) {
        casillas(fila.ocup, '····')
        casillas(fila.fila, '··')
        casillas(fila.espera, '·····')
        escribir(fila.estado, 'Ver modelo')
        continue
      }
      const ocupacion = Math.min(999, Math.round(teoria.rho * 100))
      casillas(fila.ocup, `${ocupacion}`.padStart(3, ' ') + '%', true)
      if (viva) {
        const enFila = Math.min(999, viva.instantanea.enCola)
        casillas(fila.fila, String(enFila).padStart(2, '0'), true)
        casillas(fila.espera, esperaMedida(viva.estadisticas.Wq))
        escribir(fila.estado, teoria.estable ? 'Estable' : 'Sin equilibrio')
        atributo(fila.el, 'aria-label', `${m.kendall}, ${m.metafora.lugar}. En vivo: ocupación ${ocupacion} %, ${enFila} en fila.`)
      } else {
        casillas(fila.fila, previsto(teoria.Lq, 0, 2), true)
        casillas(fila.espera, previsto(teoria.Wq, 1, 5))
        escribir(fila.estado, teoria.estable ? 'Previsto' : 'Sin equilibrio')
        const filaPrevista = teoria.estable ? `unos ${n(teoria.Lq, 0)} en fila` : 'sin equilibrio'
        atributo(fila.el, 'aria-label', `${m.kendall}, ${m.metafora.lugar}. Previsto por la teoría: ocupación ${ocupacion} %, ${filaPrevista}. Tócala para verla en vivo.`)
      }
    }
  }

  function pintarControles(estado, modelo, actual) {
    const p = estado.parametros
    const comparar = estado.modo === 'comparar'
    fijar('#t-velocidad', estado.velocidad)
    fijar('#t-lambda', p.lambda * 60)
    fijar('#t-media', 1 / p.mu)
    fijar('#t-servidores', p.servidores)
    escribir(refs.lambda, `${n(p.lambda * 60, 1)} estudiantes por hora`)
    escribir(refs.media, `${n(1 / p.mu, 1)} minutos`)
    escribir(refs.mu, `Capacidad de cada servidor · μ = ${n(p.mu * 60, 1)} por hora`)
    escribir(refs.servidores, n(p.servidores, 0))
    escribir(refs.semilla, `Tanda ${estado.semilla}. Reiniciar repite a los mismos estudiantes; otra tanda cambia el azar.`)
    refs['control-servidores'].hidden = !comparar && !modelo.eligeServidores
    refs['control-servicio'].hidden = !comparar && !modelo.eligeServicio
    if (comparar || modelo.eligeServicio) {
      const e = estado.estaciones.find((x) => x.id === 'mg1') || actual
      const servicio = e.config.servicio
      const d = distribuciones.find((x) => x.id === servicio.tipo) || distribuciones[0]
      fijar('#t-forma', d.id)
      fijar('#t-cv', servicio.cv)
      $('#t-cv').min = d.cvMin
      $('#t-cv').max = d.cvMax
      escribir(refs.cv, `cv = ${n(servicio.cv)} · σ = ${n(servicio.cv / p.mu)} min`)
      escribir(refs['forma-descripcion'], d.descripcion)
      const clave = JSON.stringify([servicio, p.mu])
      if (panel === 'controles' && clave !== firmaPreview) {
        firmaPreview = clave
        const dist = crearDistribucion({ ...servicio, media: 1 / p.mu }, crearRng(83021, 9))
        refs.preview.innerHTML = histograma(Array.from({ length: 2000 }, () => dist.muestrear()), 'La variabilidad cambia las duraciones de servicio')
      }
    }
    escribir(
      refs.escala,
      `Verde al llegar, amarillo a ${n(ESCALA_ESPERA.multiploMaximo / 2 / p.mu, 1)} min y rojo desde ${n(ESCALA_ESPERA.multiploMaximo / p.mu, 1)} min: ${ESCALA_ESPERA.multiploMaximo} veces el servicio medio.`,
    )
  }

  function pintarMedidas(estado) {
    refs.medidas.innerHTML = estado.estaciones
      .map((e) => {
        const filasTabla = MEDIDAS.map(([campo, nombre, unidad]) => {
          const sinDatos = e.estadisticas.t === 0 || (campo === 'W' && e.estadisticas.atendidos === 0) || (campo === 'Wq' && e.estadisticas.llegadas === 0)
          const sim = e.estadisticas[campo]
          const teo = e.teoria[campo]
          const diferencia = !sinDatos && e.teoria.estable ? (sim - teo > 0 ? '+' : '') + valor(sim - teo, unidad) : e.teoria.estable ? 'pendiente' : 'no aplica'
          return `<tr data-medida="${e.id}-${campo}">
            <th scope="row">${nombre}<span>${SIMBOLO[campo] || campo}${unidad === '%' ? '' : ` · ${unidad}`}</span></th>
            <td>${sinDatos ? 'Sin datos' : valor(sim, unidad)}</td>
            <td>${e.teoria.estable ? valor(teo, unidad) : 'Sin equilibrio'}</td>
            <td>${diferencia}</td>
          </tr>`
        }).join('')
        return `<section class="t-medidas">
          <h3>${h(modeloDe(e.id).kendall)} · ${h(modeloDe(e.id).metafora.lugar)}</h3>
          <p class="q-nota">${n(e.estadisticas.t, 0)} minutos observados</p>
          ${e.teoria.estable ? '' : '<p class="t-alerta">Sin equilibrio: no existe teoría estacionaria para esta configuración.</p>'}
          <table><thead><tr><th scope="col">Medida</th><th scope="col">Simulado</th><th scope="col">Teoría</th><th scope="col">Diferencia</th></tr></thead><tbody>${filasTabla}</tbody></table>
        </section>`
      })
      .join('')
  }

  function pintarGraficas(estado) {
    const comparar = estado.modo === 'comparar'
    const e = estacionElegida('#t-estacion-grafica')
    const r = registro(e.id)
    const m = modeloDe(e.id)
    const teoria = e.teoria
    const figura = (titulo, contenido) => `<figure><figcaption>${titulo}</figcaption>${contenido}</figure>`
    const partes = []
    if (comparar) {
      partes.push(figura('La capacidad y la variabilidad cambian la fila', `<p class="q-nota">Personas en la fila · Lq</p>${comparacion(estado.estaciones, modelos, 'Lq')}`))
      partes.push(figura('Así cambia la espera de los mismos estudiantes', `<p class="q-nota">Espera en minutos · Wq</p>${comparacion(estado.estaciones, modelos, 'Wq')}`))
    }
    partes.push(
      `<p class="q-nota">${h(m.kendall)}: trazo continuo para lo simulado y guiones para la teoría.${r.salto ? ' Hubo un salto: los puntos de antes y después se unen; el tramo intermedio no se observó.' : ''}</p>`,
    )
    partes.push(figura('La cantidad de estudiantes sube y baja con el azar', serie(r.puntos, 'N', teoria.estable ? teoria.L : null, 'Estudiantes en el sistema a lo largo del tiempo', 'Estudiantes')))
    partes.push(
      figura(
        teoria.estable ? 'La espera media se aproxima al valor de equilibrio' : 'Sin equilibrio, la espera media no se estabiliza',
        serie(r.puntos, 'Wq', teoria.estable ? teoria.Wq : null, 'Espera media en la fila a lo largo del tiempo', 'Minutos'),
      ),
    )
    partes.push(figura('Las llegadas al azar dejan intervalos desiguales', histograma(r.llegadas, 'Tiempos entre llegadas')))
    partes.push(figura('No todos los servicios tardan igual', histograma(r.servicios, 'Tiempos de servicio')))
    if (teoria.estable && teoria.Pn) partes.push(figura('Cuántos estudiantes suele haber en el sistema', distribucion(e.estadisticas.distribucionN, teoria.Pn)))
    refs.graficas.style.setProperty('--modelo', m.color)
    refs.graficas.innerHTML = partes.join('')
  }

  function pintarFicha(estado) {
    const s = estado.seleccion
    const e = s && estado.estaciones.find((x) => x.id === s.estacion)
    if (!s || !e || s.tipo === 'estacion') {
      ficha.hidden = true
      return
    }
    const i = e.instantanea
    const m = modeloDe(e.id)
    const dato = (nombre, v) => `<div><dt>${nombre}</dt><dd>${v}</dd></div>`
    let html = ''
    if (s.tipo === 'cliente') {
      const puesto = i.cola.findIndex((c) => c.id === s.cliente)
      const servidor = i.servidores.find((x) => x.cliente === s.cliente)
      if (puesto >= 0) {
        const c = i.cola[puesto]
        html = `<h2>Estudiante ${s.cliente}</h2><dl>${dato('Llegó en el minuto', n(c.tLlegada, 1))}${dato('Puesto en la fila', `${puesto + 1}.º`)}${dato('Lleva esperando', `${n(i.t - c.tLlegada, 1)} min`)}</dl>`
      } else if (servidor) {
        html = `<h2>Estudiante ${s.cliente}</h2><dl>${dato('Llegó en el minuto', n(servidor.tLlegada, 1))}${dato('Esperó en la fila', `${n(servidor.tInicio - servidor.tLlegada, 1)} min`)}${dato('Lleva en servicio', `${n(i.t - servidor.tInicio, 1)} min`)}${dato('Le falta', `${n(Math.max(0, servidor.tFin - i.t), 1)} min`)}</dl>`
      }
    } else if (s.tipo === 'servidor') {
      const servidor = i.servidores[s.servidor]
      if (servidor) {
        const nombre = `${m.metafora.servidor}${i.servidores.length > 1 ? ` ${s.servidor + 1}` : ''}`
        html = servidor.ocupado
          ? `<h2>${h(nombre)}</h2><dl>${dato('Atiende al estudiante', servidor.cliente)}${dato('Este servicio dura', `${n(servidor.tFin - servidor.tInicio, 1)} min`)}${dato('Le falta', `${n(Math.max(0, servidor.tFin - i.t), 1)} min`)}</dl>`
          : `<h2>${h(nombre)}</h2><p>Está libre: atenderá al primero que llegue.</p>`
      }
    }
    if (!html) {
      ficha.hidden = true
      return
    }
    if (refs.seleccion.innerHTML !== html) refs.seleccion.innerHTML = html
    ficha.hidden = false
  }

  function actualizar(estado) {
    if (destruyendo) return
    ultimo = estado
    const modelo = modeloDe(estado.modeloActivo)
    const comparar = estado.modo === 'comparar'
    const actual = estado.estaciones.find((e) => e.id === estado.modeloActivo) || estado.estaciones[0]
    if (!actual) return
    raiz.classList.toggle('t-comparando', comparar)

    // Cambio de configuración: lo registrado ya no describe el mismo sistema.
    const nuevaFirma = JSON.stringify([estado.modo, estado.modeloActivo, estado.semilla, estado.parametros])
    if (firma !== nuevaFirma) {
      firma = nuevaFirma
      const nuevaVista = JSON.stringify([estado.modo, estado.modeloActivo, estado.semilla])
      if (firmaVista !== nuevaVista) {
        firmaVista = nuevaVista
        limpiarAnuncios()
      }
      registros.clear()
      firmaFormula = ''
      relojGrafica = 0
      for (const id of ['#t-estacion-grafica', '#t-estacion-formula']) {
        const el = $(id)
        const elegido = el.value
        el.innerHTML = estado.estaciones.map((e) => `<option value="${e.id}">${h(modeloDe(e.id).kendall)} · ${h(modeloDe(e.id).metafora.lugar)}</option>`).join('')
        if (estado.estaciones.some((e) => e.id === elegido)) el.value = elegido
      }
      raiz.style.setProperty('--modelo', modelo.color)
      refs.explicacion.innerHTML = `
        <h3>${h(modelo.kendall)} · ${h(modelo.metafora.lugar)}</h3>
        <p>${h(modelo.metafora.frase)}</p>
        ${comparar ? '<p>Al comparar, los cuatro lugares reciben a los mismos estudiantes a las mismas horas y con la misma duración media; solo cambia cómo se atiende.</p>' : ''}
        <h3>Cómo se lee A / S / c</h3>
        <dl class="t-kendall">
          <div><dt>${h(modelo.letras.llegadas)}</dt><dd><b>A · Cómo llegan.</b> M: markoviano. Las llegadas son un proceso de Poisson; los tiempos entre llegadas son exponenciales.</dd></div>
          <div><dt>${h(modelo.letras.servicio)}</dt><dd><b>S · Cuánto dura el servicio.</b> ${modelo.letras.servicio === 'M' ? 'M: markoviano; tiempo de servicio exponencial.' : modelo.letras.servicio === 'D' ? 'D: determinista; siempre dura lo mismo.' : 'G: general; cualquier distribución del tiempo de servicio.'}</dd></div>
          <div><dt>${h(modelo.letras.servidores)}</dt><dd><b>c · Cuántos atienden.</b> ${modelo.eligeServidores ? 's servidores iguales trabajan en paralelo.' : '1 servidor atiende de uno en uno.'}</dd></div>
        </dl>
        <p class="q-nota">Supuestos comunes: una sola fila FIFO (primero en llegar, primero en ser atendido), y capacidad de fila y población infinitas.</p>`
    }

    // Tablero y andén.
    pintarFilas(estado)
    $('[data-accion="comparar"]').setAttribute('aria-pressed', String(comparar))
    for (const b of $$('[data-zona]')) b.setAttribute('aria-pressed', String(b.dataset.zona === estado.zonaResaltada))
    const teclaTema = $('[data-accion="tema"]')
    const iconoTema = estado.tema === 'claro' ? 'luna' : 'sol'
    if (teclaTema.dataset.icono !== iconoTema) {
      teclaTema.dataset.icono = iconoTema
      teclaTema.innerHTML = icono(iconoTema)
      teclaTema.setAttribute('aria-label', `Cambiar al tema ${estado.tema === 'claro' ? 'oscuro' : 'claro'}`)
    }
    const teclaPausa = $('[data-accion="pausa"]')
    const accionPausa = estado.corriendo ? 'pausar' : 'reproducir'
    if (teclaPausa.dataset.icono !== accionPausa) {
      teclaPausa.dataset.icono = accionPausa
      teclaPausa.innerHTML = `${icono(accionPausa)}<span>${estado.corriendo ? 'Pausar' : 'Seguir'}</span>`
    }
    casillas(refs.reloj, String(Math.floor(actual.instantanea.t)).padStart(4, '0'))
    refs.colapso.hidden = !estado.estaciones.some((e) => !e.teoria.estable)
    pintarAnuncios()

    pintarControles(estado, modelo, actual)

    // Series para las gráficas: un punto cada cierto tiempo simulado.
    for (const e of estado.estaciones) {
      let r = registro(e.id)
      if (e.instantanea.t < r.t || e.estadisticas.t < r.observado) {
        registros.delete(e.id)
        r = registro(e.id)
        relojGrafica = 0
      }
      if (r.t >= 0 && e.instantanea.t - r.t > 120) r.salto = true
      const ultimoPunto = r.puntos.at(-1)
      if (!ultimoPunto || e.instantanea.t - ultimoPunto.t >= Math.max(0.25, e.instantanea.t / 230)) {
        r.puntos.push({ t: e.instantanea.t, N: e.instantanea.enSistema, Wq: e.estadisticas.Wq })
        if (r.puntos.length > 260) r.puntos.splice(1, 1)
      }
      r.t = e.instantanea.t
      r.observado = e.estadisticas.t
    }

    if (panel === 'medidas') pintarMedidas(estado)
    if (panel === 'formulas') {
      const e = estacionElegida('#t-estacion-formula')
      const clave = JSON.stringify(e.config)
      if (firmaFormula !== clave) {
        firmaFormula = clave
        refs.formulas.innerHTML = formulas(e, modeloDe(e.id))
      }
    }
    if (panel === 'graficas' && (!relojGrafica || performance.now() - relojGrafica > 650)) {
      relojGrafica = performance.now()
      pintarGraficas(estado)
    }
    pintarFicha(estado)
    raiz.classList.toggle('t-con-ficha', !ficha.hidden && !panel && !guiaAbierta)
  }

  return {
    actualizar,

    /** Eventos del cuadro: alimentan los histogramas y se anuncian en el andén. */
    registrarEventos(id, eventos) {
      const r = registro(id)
      for (const e of eventos) {
        if (e.tipo === 'llegada' && Number.isFinite(e.entreLlegadas)) r.llegadas.push(e.entreLlegadas)
        if (e.tipo === 'inicioServicio' && Number.isFinite(e.duracion)) r.servicios.push(e.duracion)
      }
      for (const a of [r.llegadas, r.servicios]) if (a.length > 2000) a.splice(0, a.length - 2000)

      if (!ultimo) return
      const comparar = ultimo.modo === 'comparar'
      const primera = ultimo.estaciones[0]?.id
      const estacion = ultimo.estaciones.find((x) => x.id === id)
      const m = modeloDe(id)
      // A alta velocidad llegan cientos por cuadro: se anuncian solo los últimos.
      for (const e of eventos.slice(-ANUNCIOS_MAXIMOS * 2)) {
        if (e.tipo === 'llegada') {
          // Al comparar, la llegada es la misma en los cuatro lugares: se anuncia una vez.
          if (comparar && id !== primera) continue
          if (comparar) anunciar(e.t, `Llega ${e.cliente} · a los cuatro lugares`)
          else anunciar(e.t, e.enCola > 0 ? `Llega ${e.cliente} · queda ${e.enCola}.º en la fila` : `Llega ${e.cliente} · pasa directo`)
        } else if (e.tipo === 'inicioServicio') {
          if (comparar || !(e.espera > 0)) continue
          const donde = estacion?.config.servidores > 1 ? ` · ${m.metafora.servidor.toLowerCase()} ${e.servidor + 1}` : ''
          anunciar(e.t, `Pasa ${e.cliente} · esperó ${n(e.espera, 1)} min${donde}`)
        } else if (e.tipo === 'salida') {
          anunciar(e.t, `${comparar ? `${m.kendall} · ` : ''}Sale ${e.cliente} · ${n(e.tiempoEnSistema, 1)} min en total`)
        }
      }
    },

    /** Píxeles que tapan las bandas y las placas: la escena se encuadra en lo que queda libre. */
    margenes() {
      ajustarGeometria()
      const arriba = tablero.getBoundingClientRect().bottom + 8
      let abajo = window.innerHeight - anden.getBoundingClientRect().top + 8
      const hueco = (el) => window.innerHeight - el.getBoundingClientRect().top + 8
      // La ficha se oculta por CSS mientras hay un panel o la guía: entonces no ocupa sitio.
      const seVe = (el) => !el.hidden && el.getClientRects().length > 0
      if (window.innerWidth < 760) {
        if (panel) abajo = Math.max(abajo, hueco(hoja))
        if (guiaAbierta) abajo = Math.max(abajo, hueco(guia))
        if (seVe(ficha)) abajo = Math.max(abajo, hueco(ficha))
        return { arriba, derecha: 0, abajo, izquierda: 0 }
      }
      let izquierda = 0
      if (guiaAbierta) izquierda = Math.max(izquierda, guia.getBoundingClientRect().right + 8)
      if (seVe(ficha)) izquierda = Math.max(izquierda, ficha.getBoundingClientRect().right + 8)
      return { arriba, derecha: panel ? hoja.offsetWidth + 24 : 0, abajo, izquierda }
    },

    destruir() {
      destruyendo = true
      voz.pause()
      voz.removeAttribute('src')
      cancelar.abort()
      observador.disconnect()
      registros.clear()
      raiz.replaceChildren()
      raiz.classList.remove('t-app', 't-con-panel', 't-con-guia', 't-con-ficha', 't-comparando')
    },
  }
}
