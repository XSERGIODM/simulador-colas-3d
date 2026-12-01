import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { crearEstacion, liberarEstacion, actualizarEstacion, dibujarClientes } from './estacion.js'
import { colocarRotulos } from './rotulos.js'
import './escena.css'

/** Mundo procedural. El reloj y los clientes pertenecen siempre al motor. */
export function crearMundo(contenedor, { tema: temaInicial = 'claro' } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.domElement.className = 'colas-lienzo'
  renderer.domElement.setAttribute('aria-label', 'Simulador 3D. Arrastra para girar; rueda o pellizca para acercar. Toca personas o servidores para seleccionarlos.')
  renderer.domElement.setAttribute('role', 'img')
  renderer.domElement.tabIndex = 0
  const etiquetas = document.createElement('div')
  etiquetas.className = 'colas-rotulos'
  contenedor.append(renderer.domElement, etiquetas)
  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(-15, 15, 10, -10, 0.1, 1000)
  // Tres cuartos: 32,5° sobre el horizonte y 38,3° de azimut.
  camera.position.set(-34, 35, 43)
  const controles = new OrbitControls(camera, renderer.domElement)
  controles.enableDamping = true
  controles.dampingFactor = 0.12
  controles.enablePan = false
  controles.minPolarAngle = 0.22
  controles.maxPolarAngle = Math.PI * 0.43
  controles.minZoom = 0.55
  controles.maxZoom = 3.2
  controles.update()
  const ambiente = new THREE.HemisphereLight(0xffffff, 0xb8b4a8, 2.5)
  const sol = new THREE.DirectionalLight(0xffffff, 2.6)
  sol.position.set(-8, 20, 12)
  scene.add(ambiente, sol)
  const estaciones = new Map()
  const recursos = { geometrias: new Map(), materiales: new Map() }
  let temaActual = temaInicial, zona = null, foco = null
  let seleccionar = () => {}
  let ancho = 1, alto = 1
  let viewport = { x: 0, y: 0, ancho: 1, alto: 1 }
  let margenes = { arriba: 0, derecha: 0, abajo: 0, izquierda: 0 }
  let encuadre = null, destruido = false, pulsacion = null, tiempoReal = 0
  let orientacion = 'horizontal'
  const movimientoReducido = matchMedia('(prefers-reduced-motion: reduce)')
  const proyectada = new THREE.Vector3()
  const raycaster = new THREE.Raycaster()

  function aplicarTema(valor) {
    temaActual = valor === 'oscuro' ? 'oscuro' : 'claro'
    const oscuro = temaActual === 'oscuro'
    etiquetas.dataset.tema = temaActual
    const fondo = oscuro ? '#101412' : '#f4f2ec'
    renderer.setClearColor(fondo)
    scene.background = new THREE.Color(fondo)
    ambiente.intensity = oscuro ? 2 : 2.5
    sol.intensity = oscuro ? 2 : 2.6
    for (const e of estaciones.values()) e.aplicarTema(temaActual)
  }
  function distribuir() {
    const lista = [...estaciones.values()]
    const formato = ancho <= 600 && alto > ancho && (lista.length === 1 || foco) ? 'vertical' : 'horizontal'
    if (formato !== orientacion) {
      orientacion = formato
      const azimut = THREE.MathUtils.degToRad(formato === 'vertical' ? 75 : 38.3)
      const elevacion = THREE.MathUtils.degToRad(32.5)
      camera.position.copy(controles.target).add(new THREE.Vector3(-Math.sin(azimut) * Math.cos(elevacion), Math.sin(elevacion), Math.cos(azimut) * Math.cos(elevacion)).multiplyScalar(70))
      controles.update()
    }
    const direccion = camera.position.clone().sub(controles.target).normalize()
    const horizontal = new THREE.Vector3(direccion.z, 0, -direccion.x).normalize()
    const fondo = new THREE.Vector3(-direccion.x, 0, -direccion.z).normalize()
    const vertical = new THREE.Vector3().crossVectors(direccion, horizontal).normalize()
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity
    for (const x of [-9.5, 9.5]) for (const y of [-0.7, 4.5]) for (const z of [-6.4, 6.4]) {
      const p = new THREE.Vector3(x, y, z)
      minX = Math.min(minX, p.dot(horizontal)); maxX = Math.max(maxX, p.dot(horizontal))
      minY = Math.min(minY, p.dot(vertical)); maxY = Math.max(maxY, p.dot(vertical))
    }
    const pasoX = maxX - minX + 1.6, pasoY = maxY - minY + 1.6
    // Probar todas las rejillas: gana la que permite ampliar más cada estación.
    const proporcion = viewport.ancho / viewport.alto
    let columnas = 1, mejorAltura = Infinity
    for (let c = 1; c <= lista.length; c++) {
      const f = Math.ceil(lista.length / c)
      const altura = Math.max((pasoX * c - 1.6) / proporcion, pasoY * f - 1.6)
      if (altura < mejorAltura) { mejorAltura = altura; columnas = c }
    }
    const filas = Math.ceil(lista.length / columnas)
    lista.forEach((e, i) => {
      e.grupo.position.copy(horizontal).multiplyScalar((i % columnas - (columnas - 1) / 2) * pasoX)
        .addScaledVector(fondo, ((filas - 1) / 2 - Math.floor(i / columnas)) * pasoY / Math.max(0.22, direccion.y))
    })
    etiquetas.classList.toggle('colas-comparacion', lista.length > 1)
    encuadrar()
  }
  function encuadrar() {
    const lista = foco && estaciones.has(foco) ? [estaciones.get(foco)] : [...estaciones.values()]
    if (!lista.length) return
    const caja = new THREE.Box3()
    for (const e of lista) {
      const p = e.grupo.position
      caja.expandByPoint(new THREE.Vector3(p.x - 9.5, -0.7, p.z - 6.4))
      caja.expandByPoint(new THREE.Vector3(p.x + 9.5, 4.5, p.z + 6.4))
    }
    const centro = caja.getCenter(new THREE.Vector3())
    centro.y = 1.9
    const direccion = camera.position.clone().sub(controles.target).normalize()
    const derecha = new THREE.Vector3().crossVectors(direccion, camera.up).normalize()
    const arriba = new THREE.Vector3().crossVectors(derecha, direccion).normalize()
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity
    for (const e of lista) for (const x of [-9.5, 9.5]) for (const y of [-0.7, 4.5]) for (const z of [-6.4, 6.4]) {
      const p = new THREE.Vector3(x, y, z).add(e.grupo.position).sub(centro), px = p.dot(derecha), py = p.dot(arriba)
      minX = Math.min(minX, px); maxX = Math.max(maxX, px)
      minY = Math.min(minY, py); maxY = Math.max(maxY, py)
    }
    const altura = Math.max(maxY - minY, (maxX - minX) * viewport.alto / viewport.ancho) * 1.05
    encuadre = { centro, posicion: centro.clone().addScaledVector(direccion, 70), altura }
    camera.zoom = 1
  }
  function redimensionar() {
    if (destruido) return
    ancho = Math.max(1, contenedor.clientWidth); alto = Math.max(1, contenedor.clientHeight)
    renderer.setSize(ancho, alto)
    viewport = {
      x: Math.min(ancho - 1, Math.max(0, margenes.izquierda)), y: Math.min(alto - 1, Math.max(0, margenes.arriba)),
      ancho: Math.max(1, ancho - margenes.izquierda - margenes.derecha), alto: Math.max(1, alto - margenes.arriba - margenes.abajo),
    }
    etiquetas.style.clipPath = `inset(${viewport.y}px ${Math.max(0, ancho - viewport.x - viewport.ancho)}px ${Math.max(0, alto - viewport.y - viewport.alto)}px ${viewport.x}px)`
    distribuir()
  }
  function comenzarCamara() { encuadre = null }
  controles.addEventListener('start', comenzarCamara)
  function pointerDown(evento) {
    if (pulsacion) { pulsacion = null; return }
    pulsacion = { id: evento.pointerId, x: evento.clientX, y: evento.clientY, t: performance.now() }
  }
  function pointerMove(evento) {
    if (pulsacion && Math.hypot(evento.clientX - pulsacion.x, evento.clientY - pulsacion.y) > 6) pulsacion = null
  }
  function pointerUp(evento) {
    const inicio = pulsacion; pulsacion = null
    if (!inicio || inicio.id !== evento.pointerId || performance.now() - inicio.t > 700) return
    const rect = renderer.domElement.getBoundingClientRect()
    const x = evento.clientX - rect.left - viewport.x, y = evento.clientY - rect.top - viewport.y
    if (x < 0 || y < 0 || x > viewport.ancho || y > viewport.alto) return
    raycaster.setFromCamera(new THREE.Vector2(x / viewport.ancho * 2 - 1, 1 - y / viewport.alto * 2), camera)
    const impactos = raycaster.intersectObjects([...estaciones.values()].flatMap((e) => e.seleccionables), false)
    for (const impacto of impactos) {
      const datos = impacto.object.userData
      if (datos.personas) {
        const e = estaciones.get(datos.estacion)
        const cliente = e?.clientesDibujados[Math.floor(impacto.instanceId / (datos.divisor || 1))]
        if (cliente && !cliente.saliendo) { seleccionar({ estacion: datos.estacion, tipo: 'cliente', cliente: cliente.id }); return }
      } else if (datos.tipo) { seleccionar({ ...datos }); return }
    }
    seleccionar(null)
  }
  function cancelarPulsacion() { pulsacion = null }
  renderer.domElement.addEventListener('pointerdown', pointerDown)
  renderer.domElement.addEventListener('pointermove', pointerMove)
  renderer.domElement.addEventListener('pointerup', pointerUp)
  renderer.domElement.addEventListener('pointercancel', cancelarPulsacion)
  const observador = new ResizeObserver(redimensionar)
  observador.observe(contenedor)
  aplicarTema(temaInicial); redimensionar()
  return {
    definirEstaciones(defs) {
      let cambio = false
      const ids = new Set(defs.map((d) => d.id))
      for (const [id, e] of estaciones) if (!ids.has(id)) { liberarEstacion(e); estaciones.delete(id); cambio = true }
      for (const def of defs) {
        let e = estaciones.get(def.id)
        if (e && (e.def.modelo !== def.modelo || e.def.servidores !== def.servidores)) { liberarEstacion(e); estaciones.delete(def.id); e = null }
        if (e) { e.def = { ...def }; continue }
        e = crearEstacion(def, recursos, etiquetas)
        estaciones.set(def.id, e); scene.add(e.grupo)
        e.aplicarTema(temaActual); e.resaltar(zona); cambio = true
      }
      if (cambio) {
        const orden = defs.map((d) => estaciones.get(d.id))
        estaciones.clear()
        for (const e of orden) estaciones.set(e.def.id, e)
        if (!estaciones.has(foco)) foco = null
        distribuir()
      }
    },
    sincronizar(id, instantanea, eventos = []) {
      const e = estaciones.get(id)
      if (e) actualizarEstacion(e, instantanea, eventos)
    },
    reiniciarEstacion(id) {
      const e = estaciones.get(id)
      if (!e) return
      e.clientes.clear(); e.clientesDibujados = []; e.instantanea = null
      for (const mesh of e.personas) mesh.count = 0
      e.overflow.textContent = ''; e.overflow.hidden = true; e.llegada.textContent = 'Próxima llegada'
      for (const s of e.servidores) { s.barra.scale.x = 0.001; s.texto.textContent = 'LIBRE'; s.estado.dataset.estado = 'libre' }
    },
    cuadro(dtReal, velocidad) {
      if (destruido) return
      const dt = Math.min(0.1, Math.max(0, dtReal))
      tiempoReal += velocidad > 0 ? dt : 0
      if (encuadre) {
        const f = movimientoReducido.matches ? 1 : 1 - Math.exp(-dt * 8)
        controles.target.lerp(encuadre.centro, f); camera.position.lerp(encuadre.posicion, f)
        const altura = THREE.MathUtils.lerp(camera.top - camera.bottom, encuadre.altura, f)
        camera.top = altura / 2; camera.bottom = -altura / 2
        camera.right = altura * viewport.ancho / viewport.alto / 2; camera.left = -camera.right
        camera.updateProjectionMatrix()
        if (camera.position.distanceTo(encuadre.posicion) < 0.01 && Math.abs(altura - encuadre.altura) < 0.01) encuadre = null
      }
      controles.update(dt)
      for (const e of estaciones.values()) dibujarClientes(e, dt, velocidad, tiempoReal, movimientoReducido.matches)
      scene.updateMatrixWorld(); camera.updateMatrixWorld()
      const rotulos = []
      for (const e of estaciones.values()) for (const rotulo of e.rotulos) {
        proyectada.copy(rotulo.ancla).add(e.grupo.position).project(camera)
        const visible = proyectada.z > -1 && proyectada.z < 1 && Math.abs(proyectada.x) < 1.15 && Math.abs(proyectada.y) < 1.15
        let x = viewport.x + (proyectada.x + 1) * viewport.ancho / 2
        let y = viewport.y + (1 - proyectada.y) * viewport.alto / 2
        const compararMovil = ancho <= 600 && estaciones.size > 1 && !foco
        const indice = rotulo.elemento.dataset.servidor
        // En miniaturas, dos columnas de rótulos: Kendall a la izquierda,
        // estados a la derecha. Nunca encima de los clientes ni entre sí.
        if ((compararMovil && (rotulo.elemento.classList.contains('colas-titulo') || indice !== undefined)) || (ancho <= 600 && e.def.servidores > 3 && indice !== undefined)) {
          proyectada.copy(e.grupo.position).add(new THREE.Vector3(0, 1.6, 0)).project(camera)
          const centroX = viewport.x + (proyectada.x + 1) * viewport.ancho / 2
          const centroY = viewport.y + (1 - proyectada.y) * viewport.alto / 2
          const escala = viewport.alto * camera.zoom / (camera.top - camera.bottom)
          if (indice !== undefined) {
            x = centroX + (compararMovil ? 6.6 : 7.5) * escala
            y = centroY + (Number(indice) - (e.def.servidores - 1) / 2) * 22
          } else { x = centroX - 6 * escala; y = centroY - 4.8 * escala }
        }
        rotulo.x = x; rotulo.y = y; rotulo.visible = visible
        rotulos.push(rotulo)
      }
      colocarRotulos(rotulos, viewport, `${ancho}|${alto}|${estaciones.size > 1}`)
      renderer.setScissorTest(false); renderer.setViewport(0, 0, ancho, alto); renderer.clear()
      renderer.setViewport(viewport.x, alto - viewport.y - viewport.alto, viewport.ancho, viewport.alto)
      renderer.setScissor(viewport.x, alto - viewport.y - viewport.alto, viewport.ancho, viewport.alto)
      renderer.setScissorTest(true); renderer.render(scene, camera)
    },
    enfocar(id) { foco = estaciones.has(id) ? id : null; distribuir() },
    resaltar(valor) { zona = valor; for (const e of estaciones.values()) e.resaltar(zona) },
    alSeleccionar(cb) { seleccionar = typeof cb === 'function' ? cb : () => {} },
    margenes(valor) {
      const nuevos = { ...margenes, ...valor }
      for (const lado of Object.keys(nuevos)) nuevos[lado] = Number.isFinite(nuevos[lado]) ? Math.max(0, nuevos[lado]) : 0
      if (Object.keys(nuevos).every((lado) => nuevos[lado] === margenes[lado])) return
      margenes = nuevos; redimensionar()
    },
    tema: aplicarTema, redimensionar,
    destruir() {
      if (destruido) return
      destruido = true; observador.disconnect(); controles.removeEventListener('start', comenzarCamara); controles.dispose()
      renderer.domElement.removeEventListener('pointerdown', pointerDown); renderer.domElement.removeEventListener('pointermove', pointerMove)
      renderer.domElement.removeEventListener('pointerup', pointerUp); renderer.domElement.removeEventListener('pointercancel', cancelarPulsacion)
      for (const e of estaciones.values()) liberarEstacion(e)
      estaciones.clear()
      for (const g of recursos.geometrias.values()) g.dispose()
      for (const m of recursos.materiales.values()) m.dispose()
      renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove(); etiquetas.remove()
    },
  }
}
