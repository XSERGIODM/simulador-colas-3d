import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { MODELOS } from '../nucleo/modelos.js'
import { colorEspera, UDLA } from '../compartido.js'

const MAX_FILA = 28
const CAPACIDAD = 42
const ZONAS = ['llegadas', 'cola', 'servicio', 'salida']
const entrada = new THREE.Vector3(-8.2, 0.12, 3.1)
const salida = new THREE.Vector3(8.4, 0.12, 2.1)
const auxiliar = new THREE.Object3D()
const colorAuxiliar = new THREE.Color()
const pieles = ['#edbd99', '#aa7251', '#d79d73', '#80543e']
// Los clientes son estudiantes: llevan morral. Es neutro para que el único color de cada persona
// sea el de su espera.
const colorMorral = '#3f4541'

function geometria(recursos, tipo) {
  if (!recursos.geometrias.has(tipo)) {
    const g = tipo === 'caja' ? new THREE.BoxGeometry(1, 1, 1)
      : tipo === 'cabeza' ? new THREE.IcosahedronGeometry(1, 1)
      : tipo === 'aro' ? new THREE.TorusGeometry(1, 0.12, 6, 24)
      : tipo === 'cono' ? new THREE.ConeGeometry(1, 1, 3)
      : new THREE.CylinderGeometry(tipo === 'cuerpo' ? 0.75 : 1, 1, 1, 8)
    recursos.geometrias.set(tipo, g)
  }
  return recursos.geometrias.get(tipo)
}

function materialComun(recursos, color) {
  if (!recursos.materiales.has(color)) recursos.materiales.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.85 }))
  return recursos.materiales.get(color)
}

/** El índice cero está junto al servicio; las siguientes personas serpentean detrás. */
function posicionFila(indice) {
  const fila = Math.floor(indice / 7), columna = indice % 7
  return new THREE.Vector3(-0.9 - (fila % 2 ? 6 - columna : columna) * 0.73, 0.12, -3 + fila * 1.65)
}

export function crearEstacion(def, recursos, capa) {
  const modelo = MODELOS.find((m) => m.id === def.modelo) || MODELOS[0]
  const grupo = new THREE.Group()
  grupo.name = `estacion-${def.id}`
  const e = {
    def: { ...def }, modelo, grupo, rotulos: [], seleccionables: [], servidores: [], personas: [],
    materiales: [], geometrias: [], clientes: new Map(), clientesDibujados: [], instantanea: null,
    tema: 'claro', zona: null, lotes: new Map(),
  }
  function material(color, zona = null, rol = null) {
    const m = new THREE.MeshStandardMaterial({ color, roughness: 0.84, transparent: true })
    m.userData = { zona, rol, original: color }
    e.materiales.push(m)
    return m
  }
  function pieza(tipo, x, y, z, sx, sy, sz, color, zona = null, rol = null, rotacion = null) {
    const clave = `${color}|${zona}|${rol}`
    if (!e.lotes.has(clave)) e.lotes.set(clave, { material: material(color, zona, rol), partes: [] })
    auxiliar.position.set(x, y, z); auxiliar.scale.set(sx, sy, sz)
    auxiliar.rotation.set(...(rotacion || [0, 0, 0])); auxiliar.updateMatrix()
    let g = geometria(recursos, tipo).clone()
    if (g.index) { const anterior = g; g = g.toNonIndexed(); anterior.dispose() }
    g.deleteAttribute('uv')
    g.applyMatrix4(auxiliar.matrix)
    e.lotes.get(clave).partes.push(g)
  }
  function caja(x, y, z, sx, sy, sz, color, zona, rol) { pieza('caja', x, y, z, sx, sy, sz, color, zona, rol) }
  function rotulo(clase, texto, x, y, z, zona = null) {
    const elemento = document.createElement('div')
    elemento.className = `colas-rotulo ${clase}`
    elemento.textContent = texto
    elemento.style.setProperty('--modelo', modelo.color)
    elemento.dataset.estacion = def.id
    if (zona) elemento.dataset.zona = zona
    capa.append(elemento)
    e.rotulos.push({ elemento, ancla: new THREE.Vector3(x, y, z), zona })
    return elemento
  }
  const titulo = rotulo('colas-titulo', '', 0, 3.4, -5.2)
  const kendall = document.createElement('strong'), lugar = document.createElement('span')
  kendall.textContent = def.kendall; lugar.textContent = def.titulo
  titulo.append(kendall, lugar)

  caja(0, -0.32, 0, 18.3, 0.64, 11.8, '#d9d5cb', null, 'borde')
  const zonas = [
    { x: -7.1, ancho: 3.2, nombre: 'ENTRADA', zona: 'llegadas', color: '#efede6' },
    { x: -2.8, ancho: 5.1, nombre: 'FILA', zona: 'cola', color: '#f7f5ef' },
    { x: 3, ancho: 6.1, nombre: 'SERVICIO', zona: 'servicio', color: '#efede6' },
    { x: 7.5, ancho: 2.5, nombre: 'SALIDA', zona: 'salida', color: '#f7f5ef' },
  ]
  for (const z of zonas) {
    caja(z.x, 0.025, 0, z.ancho, 0.08, 10.9, z.color, z.zona, 'piso')
    rotulo('colas-zona', z.nombre, z.x, 0.18, 5.15, z.zona)
  }
  // Flechas y camino marcan el sentido incluso cuando el sistema está vacío.
  for (const [x, z, zona] of [[-6.5, 3.1, 'llegadas'], [-0.2, -3, 'cola'], [6.6, 2.1, 'salida'], [7.9, 2.1, 'salida']]) {
    for (const signo of [-1, 1]) pieza('caja', x, 0.14, z + signo * 0.15, 0.5, 0.05, 0.12, modelo.color, zona, null, [0, signo * Math.PI / 4, 0])
  }
  for (let i = 0; i < MAX_FILA; i++) {
    const p = posicionFila(i)
    pieza('cilindro', p.x, 0.1, p.z, 0.25, 0.04, 0.25, '#d3cfc4', 'cola', 'marca')
    if (i < MAX_FILA - 1) {
      const siguiente = posicionFila(i + 1), medio = p.clone().add(siguiente).multiplyScalar(0.5)
      caja(medio.x, 0.095, medio.z, Math.abs(p.x - siguiente.x) + 0.045, 0.025, Math.abs(p.z - siguiente.z) + 0.045, '#dcd8ce', 'cola', 'marca')
    }
  }
  // Barreras bajas: los extremos abiertos permiten seguir el recorrido FIFO.
  for (const z of [-2.175, -0.525, 1.125]) {
    for (const x of [-4.9, -1.3]) {
      pieza('cilindro', x, 0.15, z, 0.22, 0.1, 0.22, '#9a9d96', 'cola')
      pieza('cilindro', x, 0.61, z, 0.055, 0.9, 0.055, '#7d817a', 'cola')
      pieza('cabeza', x, 1.06, z, 0.1, 0.1, 0.1, '#7d817a', 'cola')
    }
    caja(-3.1, 0.9, z, 3.6, 0.13, 0.035, modelo.color, 'cola')
  }
  rotulo('colas-nota', '1.º · pasa primero', -0.9, 0.16, -4, 'cola')
  rotulo('colas-nota', def.modelo === 'mms' ? 'Una sola fila · varias ventanillas' : 'Una fila · un servidor', -3.1, 1.4, 2.6, 'cola')
  e.overflow = rotulo('colas-contador', '', -3.1, 1.5, 2.9, 'cola')
  e.overflow.hidden = true

  // Entrada y salida abiertas: no ocultan a los clientes.
  for (const [x, z, zona] of [[-7.9, 3.1, 'llegadas'], [8, 2.1, 'salida']]) {
    for (const dz of [-0.85, 0.85]) {
      caja(x, 1.6, z + dz, 0.2, 3.05, 0.2, modelo.color, zona)
      caja(x, 0.18, z + dz, 0.5, 0.22, 0.5, '#b9b6ac', zona, 'marca')
    }
    caja(x, 3.16, z, 0.25, 0.24, 1.95, modelo.color, zona)
  }
  e.llegada = rotulo('colas-dato', 'Próxima llegada', -7, 1.7, -2.7, 'llegadas')
  const barraLlegadaMaterial = material(modelo.color, 'llegadas')
  e.barraLlegada = new THREE.Mesh(geometria(recursos, 'caja'), barraLlegadaMaterial)
  e.barraLlegada.position.set(-8, 0.35, -1.7)
  e.barraLlegada.scale.set(0.001, 0.16, 0.4)
  grupo.add(e.barraLlegada)
  caja(-7, 0.2, -1.7, 2.2, 0.12, 0.45, '#c9c6bc', 'llegadas', 'marca')

  const nombreServidor = modelo.metafora.servidor
  for (let i = 0; i < def.servidores; i++) {
    const z = def.servidores === 1 ? 0 : -3.6 + i * 7.2 / (def.servidores - 1)
    const ancho = def.servidores > 4 ? 0.9 : def.servidores > 1 ? 1.2 : 2.5
    const punto = new THREE.Vector3(1.15, 0.12, z)
    // En la impresora de carnés la lámpara y la barra van encima de la máquina, a la vista.
    const esMaquina = def.modelo === 'md1'
    const yBarra = esMaquina ? 2.62 : 1.83
    const ocupadoMaterial = material(UDLA.verdeClaro, 'servicio')
    const lampara = new THREE.Mesh(geometria(recursos, 'cabeza'), ocupadoMaterial)
    lampara.position.set(esMaquina ? 4.2 : 3.05, esMaquina ? 2.62 : 2.15, esMaquina ? z - 0.7 : z); lampara.scale.setScalar(0.19)
    grupo.add(lampara)
    const barra = new THREE.Mesh(geometria(recursos, 'caja'), material(UDLA.verdeClaro, 'servicio'))
    barra.position.set(2.1, yBarra, z + 0.54); barra.scale.set(0.001, 0.24, 0.33)
    grupo.add(barra)
    caja(3.2, yBarra - 0.16, z + 0.54, 2.45, 0.11, 0.4, '#2b312d', 'servicio')
    const estado = rotulo('colas-estado', '', 5.1, def.servidores > 1 ? 2.4 : 2.8, z, 'servicio')
    estado.dataset.servidor = String(i)
    if (def.servidores > 1) estado.classList.add('colas-compacto')
    const nombre = document.createElement('span'), texto = document.createElement('b')
    nombre.textContent = `${nombreServidor}${def.servidores > 1 ? ' ' + (i + 1) : ''}`
    texto.textContent = 'LIBRE'; estado.dataset.estado = 'libre'
    estado.append(nombre, texto)
    const seleccion = new THREE.Mesh(geometria(recursos, 'caja'), new THREE.MeshBasicMaterial({ visible: false }))
    e.materiales.push(seleccion.material)
    seleccion.position.set(3.2, 1.3, z); seleccion.scale.set(3, 2.8, ancho + 0.3)
    seleccion.userData = { estacion: def.id, tipo: 'servidor', servidor: i }
    grupo.add(seleccion); e.seleccionables.push(seleccion)
    const servidor = { punto, barra, lampara, texto, nombre, estado, z, ancho: 2.2, fraccion: 0, indice: i }
    e.servidores.push(servidor)

    if (esMaquina) {
      // Impresora de carnés: cuerpo, tapa del color del modelo, rodillo que gira con el ciclo
      // y bandeja por la que va saliendo el carné a medida que avanza el servicio.
      caja(3.4, 1.15, z, 2.2, 2.2, 2.5, '#efede7', 'servicio', 'mueble')
      caja(3.4, 2.33, z, 2.3, 0.18, 2.6, modelo.color, 'servicio')
      pieza('cilindro', 2.2, 1.55, z, 0.62, 0.18, 0.62, '#2b312d', 'servicio', null, [0, 0, Math.PI / 2])
      const rueda = new THREE.Mesh(geometria(recursos, 'aro'), material('#9aa39b', 'servicio'))
      rueda.rotation.y = Math.PI / 2; rueda.position.set(2.08, 1.55, z); rueda.scale.setScalar(0.58)
      grupo.add(rueda); servidor.rueda = rueda
      caja(2.28, 0.74, z, 0.08, 0.07, 1.05, '#2b312d', 'servicio')
      caja(1.85, 0.62, z, 0.85, 0.07, 1.15, '#c9c6bc', 'servicio', 'mueble')
      const carne = new THREE.Mesh(geometria(recursos, 'caja'), material('#ffffff', 'servicio'))
      carne.scale.set(0.5, 0.035, 0.78); carne.position.set(2.55, 0.7, z); carne.visible = false
      const franja = new THREE.Mesh(geometria(recursos, 'caja'), material(UDLA.verde, 'servicio'))
      franja.scale.set(1.01, 1.5, 0.3); franja.position.set(0, 0.2, -0.33)
      carne.add(franja); grupo.add(carne); servidor.carne = carne
      rotulo('colas-nota', 'Cada carné tarda lo mismo', 3.2, 0.15, 3.8, 'servicio')
    } else {
      caja(3.1, 0.78, z, 1.45, 1.4, ancho, def.modelo === 'mm1' ? '#cfae86' : '#e7e2d6', 'servicio', 'mueble')
      caja(3, 1.55, z, 1.75, 0.2, ancho + 0.13, modelo.color, 'servicio')
      caja(3.25, 1.91, z - ancho * 0.18, 0.13, 0.55, ancho * 0.45, '#2b312d', 'servicio')
      // Cajero, funcionario o médico: silueta detrás del mostrador, de verde oscuro
      // (el médico, de bata blanca).
      pieza('cuerpo', 4.2, 1.15, z, 0.31, 0.8, 0.27, def.modelo === 'mg1' ? '#f8f7f3' : '#35513a', 'servicio')
      pieza('cabeza', 4.2, 1.88, z, 0.3, 0.32, 0.3, '#d89d73', 'servicio')
      for (const dz of [-0.16, 0.16]) pieza('cilindro', 4.2, 0.43, z + dz, 0.11, 0.65, 0.11, '#2b312d', 'servicio')
    }
  }
  if (def.modelo === 'mm1') {
    // Cafetería: vitrina con productos y toldo de franjas.
    caja(4.5, 0.9, -3.4, 2.1, 1.7, 0.65, '#cfae86', 'servicio', 'mueble')
    for (let nivel = 0; nivel < 2; nivel++) for (let k = 0; k < 5; k++) {
      caja(3.7 + k * 0.4, 0.58 + nivel * 0.7, -3.4, 0.24, 0.47, 0.45, ['#e4d9c4', '#bfd0b8', '#b99873'][k % 3], 'servicio')
    }
    for (let i = 0; i < 7; i++) caja(2.8 + i * 0.5, 2.3, -3.4, 0.5, 0.18, 1.1, i % 2 ? '#f7f5ef' : modelo.color, 'servicio')
    rotulo('colas-nota', 'Cada pago tarda distinto', 3.2, 0.15, 3.8, 'servicio')
  } else if (def.modelo === 'mms') {
    caja(5.2, 0.15, -4.8, 2.8, 0.2, 0.8, '#d9d5cb', 'servicio', 'mueble')
    for (const x of [4.2, 5.2, 6.2]) pieza('cilindro', x, 1, -4.8, 0.18, 1.6, 0.18, '#ece9e1', 'servicio', 'mueble')
    caja(5.2, 1.9, -4.8, 2.9, 0.25, 0.9, modelo.color, 'servicio')
  } else if (def.modelo === 'mg1') {
    caja(5.6, 0.65, -3.2, 1.5, 0.35, 2.3, '#f3f1eb', 'servicio', 'mueble')
    caja(5.6, 0.91, -3.8, 1.2, 0.17, 0.6, '#cfe0cb', 'servicio')
    for (const dz of [-4, -2.4]) caja(5.6, 0.32, dz, 1.2, 0.6, 0.15, '#c9c6bc', 'servicio', 'mueble')
    caja(5.8, 2.1, 2.7, 0.75, 0.18, 0.18, UDLA.rojo, 'servicio')
    caja(5.8, 2.1, 2.7, 0.18, 0.75, 0.18, UDLA.rojo, 'servicio')
    rotulo('colas-nota', 'Cada consulta dura distinto', 3.2, 0.15, 3.8, 'servicio')
  }

  // Campus amazónico. Palmas y materas al fondo, donde no tapan a nadie, y un tucán —el ave
  // del logosímbolo de la universidad— posado en el arco de entrada, mirando hacia adelante.
  function palma(x, z, alto) {
    pieza('cilindro', x, alto / 2 + 0.05, z, 0.13, alto, 0.13, '#a68a6a', null, 'planta')
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2
      pieza('caja', x + Math.cos(a) * 0.55, alto + 0.02, z + Math.sin(a) * 0.55, 1.2, 0.05, 0.3, k % 2 ? UDLA.verde : '#2f8f33', null, 'planta', [0, -a, -0.38])
    }
  }
  function matera(x, z) {
    pieza('cilindro', x, 0.3, z, 0.34, 0.5, 0.34, '#b9b6ac', null, 'planta')
    for (const [dx, dz, alto] of [[0, 0, 0.95], [0.16, 0.1, 0.7], [-0.15, -0.08, 0.75]]) {
      pieza('cono', x + dx, 0.55 + alto / 2, z + dz, 0.26, alto, 0.26, UDLA.verde, null, 'planta')
    }
  }
  function tucan(x, y, z) {
    pieza('cabeza', x, y + 0.3, z, 0.2, 0.3, 0.19, UDLA.negro, null, 'planta')
    pieza('cabeza', x + 0.08, y + 0.54, z, 0.15, 0.15, 0.14, UDLA.negro, null, 'planta')
    pieza('cabeza', x + 0.1, y + 0.36, z, 0.13, 0.16, 0.15, '#f5f0dc', null, 'planta')
    pieza('cono', x + 0.42, y + 0.52, z, 0.085, 0.5, 0.085, UDLA.rojo, null, 'planta', [0, 0, -Math.PI / 2])
    pieza('caja', x - 0.22, y + 0.16, z, 0.3, 0.05, 0.12, UDLA.negro, null, 'planta', [0, 0, 0.5])
  }
  palma(-8.3, -5, 3.4)
  palma(8.3, -5.1, 2.8)
  matera(-5.6, -5.35)
  matera(1.9, -5.35)
  tucan(-7.9, 3.28, 3.1)

  // Una malla por material y zona. No una llamada de dibujo por paquete o marca.
  for (const lote of e.lotes.values()) {
    const g = mergeGeometries(lote.partes)
    for (const parte of lote.partes) parte.dispose()
    e.geometrias.push(g)
    const mesh = new THREE.Mesh(g, lote.material)
    mesh.userData = { estacion: def.id, tipo: 'estacion' }
    grupo.add(mesh); e.seleccionables.push(mesh)
  }
  e.lotes.clear()

  // Sombras de contacto, dos discos tenues por volumen. Sin mapa de sombras.
  const sombraObjetos = new THREE.MeshBasicMaterial({ color: '#1f2a22', transparent: true, opacity: 0.075, depthWrite: false })
  sombraObjetos.userData = { opacidadBase: 0.075, zona: 'servicio' }
  e.materiales.push(sombraObjetos)
  e.sombrasObjetos = new THREE.InstancedMesh(geometria(recursos, 'cilindro'), sombraObjetos, def.servidores * 2)
  e.servidores.forEach((s, indice) => {
    for (let capa = 0; capa < 2; capa++) {
      auxiliar.position.set(3.3, 0.13 + capa * 0.005, s.z)
      auxiliar.rotation.set(0, 0, 0); auxiliar.scale.set(1.5 - capa * 0.25, 0.012, s.ancho * 0.7 + 0.1 - capa * 0.1)
      auxiliar.updateMatrix(); e.sombrasObjetos.setMatrixAt(indice * 2 + capa, auxiliar.matrix)
    }
  })
  grupo.add(e.sombrasObjetos)

  for (const [tipo, divisor] of [['cuerpo', 1], ['cabeza', 1], ['cilindro', 2], ['cabeza', 2], ['cilindro', 1], ['caja', 1]]) {
    const mesh = new THREE.InstancedMesh(geometria(recursos, tipo), materialComun(recursos, '#ffffff'), CAPACIDAD * divisor)
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    mesh.count = 0; mesh.frustumCulled = false
    mesh.userData = { estacion: def.id, personas: true, divisor }
    if (e.personas.length === 4) {
      const sombra = new THREE.MeshBasicMaterial({ color: '#1f2a22', transparent: true, opacity: 0.13, depthWrite: false })
      sombra.userData.opacidadBase = 0.13
      e.materiales.push(sombra); mesh.material = sombra; mesh.userData.sombra = true
    }
    grupo.add(mesh); e.personas.push(mesh); e.seleccionables.unshift(mesh)
  }
  e.aplicarTema = (tema) => {
    e.tema = tema
    for (const m of e.materiales) {
      if (!m.userData.original) continue
      m.color.set(m.userData.original)
      if (tema === 'oscuro') {
        if (m.userData.rol === 'piso') m.color.multiplyScalar(0.045)
        else if (m.userData.rol === 'borde') m.color.set('#1b211d')
        else if (m.userData.rol === 'planta') m.color.multiplyScalar(0.78)
        else if (m.userData.rol === 'mueble') m.color.multiplyScalar(0.6)
        else if (m.userData.rol === 'marca') m.color.multiplyScalar(0.42)
        // Sobre fondo oscuro, el verde institucional de la estructura se aclara para que se lea.
        else if (m.userData.original === modelo.color) m.color.set('#3fa845')
      }
    }
  }
  e.resaltar = (zona) => {
    e.zona = ZONAS.includes(zona) ? zona : null
    for (const m of e.materiales) {
      const atenuado = e.zona && m.userData.zona && m.userData.zona !== e.zona
      m.opacity = (m.userData.opacidadBase ?? 1) * (atenuado ? 0.19 : 1)
      m.depthWrite = !atenuado
    }
    for (const r of e.rotulos) {
      r.elemento.classList.toggle('colas-atenuado', Boolean(e.zona && r.zona && r.zona !== e.zona))
      r.elemento.classList.toggle('colas-elegido', Boolean(e.zona && r.zona === e.zona))
    }
  }
  return e
}

export function actualizarEstacion(e, instantanea, eventos) {
  if (e.instantanea && instantanea.t < e.instantanea.t) e.clientes.clear()
  const anterior = e.instantanea
  e.instantanea = instantanea
  const presentes = new Set()
  const llegadas = new Set(), salidas = new Set()
  // Acotar trabajo a la instantánea. Los eventos nunca acumulan clientes invisibles.
  for (const evento of eventos) {
    if (evento.tipo === 'llegada') llegadas.add(evento.cliente)
    else if (evento.tipo === 'salida') salidas.add(evento.cliente)
  }
  function ubicar(id, tLlegada, destino, zona, tInicio = null) {
    presentes.add(id)
    let cliente = e.clientes.get(id)
    if (!cliente) {
      cliente = { id, posicion: destino.clone(), destino: destino.clone(), tLlegada, zona, tInicio, saliendo: false, nuevo: false, paso: id * 0.7 }
      if (llegadas.has(id) && anterior && instantanea.t - anterior.t < 2) { cliente.posicion.copy(entrada); cliente.nuevo = true }
      e.clientes.set(id, cliente)
    }
    cliente.destino.copy(destino); cliente.tLlegada = tLlegada; cliente.zona = zona; cliente.tInicio = tInicio
  }
  instantanea.cola.slice(0, MAX_FILA).forEach((c, i) => ubicar(c.id, c.tLlegada, posicionFila(i), 'cola'))
  instantanea.servidores.forEach((s, i) => {
    if (s.ocupado && e.servidores[i]) ubicar(s.cliente, s.tLlegada, e.servidores[i].punto, 'servicio', s.tInicio)
  })
  for (const [id, cliente] of e.clientes) if (!presentes.has(id)) {
    if (salidas.has(id) && !cliente.saliendo && e.clientes.size <= CAPACIDAD) {
      cliente.saliendo = true; cliente.zona = 'salida'; cliente.destino.copy(salida); cliente.resta = 0.55
    } else if (!cliente.saliendo) e.clientes.delete(id)
  }
  const extra = Math.max(0, instantanea.enCola - Math.min(MAX_FILA, instantanea.cola.length))
  const texto = extra ? `+${extra} más` : ''
  if (e.overflow.textContent !== texto) e.overflow.textContent = texto
  e.overflow.hidden = !extra
}

function cambiarTexto(elemento, texto) { if (elemento.textContent !== texto) elemento.textContent = texto }
function minutos(t) { return t < 0.1 ? '<0,1' : t.toFixed(1).replace('.', ',') }

export function dibujarClientes(e, dt, velocidad, tiempo, reducido) {
  const i = e.instantanea
  if (!i) return
  const rapido = velocidad >= 16 || reducido
  const restoLlegada = Math.max(0, i.proximaLlegada - i.t)
  cambiarTexto(e.llegada, `Próxima llegada\n${minutos(restoLlegada)} min`)
  const intervalo = i.proximaLlegada - i.ultimaLlegada
  const progresoLlegada = intervalo > 0 ? THREE.MathUtils.clamp((i.t - i.ultimaLlegada) / intervalo, 0, 1) : 0
  e.barraLlegada.scale.x = Math.max(0.001, 2 * progresoLlegada)
  e.barraLlegada.position.x = -8 + progresoLlegada
  i.servidores.forEach((s, indice) => {
    const servidor = e.servidores[indice]
    if (!servidor) return
    const fraccion = s.ocupado ? THREE.MathUtils.clamp((i.t - s.tInicio) / Math.max(0.00001, s.tFin - s.tInicio), 0, 1) : 0
    servidor.fraccion = fraccion
    servidor.barra.scale.set(Math.max(0.001, servidor.ancho * (s.ocupado ? 1 - fraccion : 0)), 0.24, 0.33)
    servidor.barra.position.x = 2.1 + servidor.barra.scale.x / 2
    servidor.lampara.material.color.set(s.ocupado ? UDLA.amarillo : UDLA.verdeClaro)
    servidor.lampara.material.emissive.set(s.ocupado ? '#5a3d05' : '#0a3d07')
    servidor.estado.dataset.estado = s.ocupado ? 'ocupado' : 'libre'
    const compacto = e.def.servidores > 1
    cambiarTexto(servidor.nombre, compacto ? `V${indice + 1} · ${s.ocupado ? 'OCUPADO' : 'LIBRE'}` : `${e.modelo.metafora.servidor}${e.def.servidores > 1 ? ' ' + (indice + 1) : ''}`)
    cambiarTexto(servidor.texto, s.ocupado ? `${compacto ? '' : 'OCUPADO\n'}${minutos(Math.max(0, s.tFin - i.t))} / ${minutos(s.tFin - s.tInicio)} min` : compacto ? '' : 'LIBRE')
    servidor.estado.title = s.ocupado ? `Servicio de ${minutos(s.tFin - s.tInicio)} min; completado ${Math.round(fraccion * 100)} %` : 'Disponible para el primero de la fila'
    if (servidor.rueda) servidor.rueda.rotation.x = fraccion * Math.PI * 6
    // El carné sale por la ranura hacia la bandeja a medida que avanza la impresión.
    if (servidor.carne) { servidor.carne.visible = s.ocupado; servidor.carne.position.x = 2.55 - fraccion * 0.72 }
  })
  for (const [id, c] of e.clientes) {
    if (c.saliendo && (rapido || (velocidad > 0 && (c.resta -= dt) <= 0))) { e.clientes.delete(id); continue }
    c.andando = c.posicion.distanceTo(c.destino) > 0.05
    if (rapido || c.posicion.distanceTo(c.destino) > 13) c.posicion.copy(c.destino)
    else if (velocidad > 0) c.posicion.lerp(c.destino, 1 - Math.exp(-dt * (c.saliendo ? 8 : 10 + velocidad * 0.8)))
  }
  // Priorizar siempre presentes sobre animaciones de salida; máximo fijo de instancias.
  e.clientesDibujados = [...e.clientes.values()].filter((c) => !c.saliendo).concat([...e.clientes.values()].filter((c) => c.saliendo)).slice(0, CAPACIDAD)
  const [cuerpos, cabezas, piernas, brazos, sombras, morrales] = e.personas
  function instancia(mesh, indice, x, y, z, sx, sy, sz, color, angulo = 0) {
    auxiliar.position.set(x, y, z); auxiliar.rotation.set(0, 0, angulo); auxiliar.scale.set(sx, sy, sz); auxiliar.updateMatrix()
    mesh.setMatrixAt(indice, auxiliar.matrix); colorAuxiliar.set(color)
    mesh.setColorAt(indice, colorAuxiliar)
  }
  e.clientesDibujados.forEach((c, indice) => {
    const p = c.posicion
    const espera = Math.max(0, i.t - c.tLlegada)
    const color = colorEspera(espera, e.def.tiempoMedioServicio)
    const atenuado = e.zona && c.zona !== e.zona
    colorAuxiliar.set(color)
    if (atenuado) colorAuxiliar.lerp(new THREE.Color(e.tema === 'oscuro' ? '#1b211d' : '#e3e0d8'), 0.8)
    const camisa = '#' + colorAuxiliar.getHexString()
    const piel = atenuado ? e.tema === 'oscuro' ? '#444a45' : '#cfccc3' : pieles[c.id % pieles.length]
    const balanceo = !reducido && c.andando && velocidad > 0 ? Math.sin(tiempo * 15 + c.paso) * 0.35 : 0
    instancia(cuerpos, indice, p.x, p.y + 0.98, p.z, 0.29, 0.74, 0.28, camisa)
    instancia(cabezas, indice, p.x, p.y + 1.65, p.z, 0.3, 0.34, 0.3, piel)
    instancia(sombras, indice, p.x, 0.15, p.z, 0.43, 0.012, 0.37, '#ffffff')
    instancia(morrales, indice, p.x - 0.27, p.y + 1.02, p.z, 0.17, 0.5, 0.36, atenuado ? (e.tema === 'oscuro' ? '#343a36' : '#cfccc3') : colorMorral)
    for (let lado = 0; lado < 2; lado++) {
      const signo = lado ? 1 : -1
      instancia(piernas, indice * 2 + lado, p.x, p.y + 0.35, p.z + signo * 0.16, 0.11, 0.65, 0.11, atenuado ? '#a3a69f' : '#2b312d', signo * balanceo)
      instancia(brazos, indice * 2 + lado, p.x + signo * balanceo * 0.2, p.y + 0.93, p.z + signo * 0.4, 0.11, 0.4, 0.11, piel, -signo * balanceo)
    }
  })
  for (const mesh of e.personas) {
    mesh.count = e.clientesDibujados.length * mesh.userData.divisor
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    if (mesh.count) mesh.computeBoundingSphere()
  }
}

export function liberarEstacion(e) {
  e.grupo.removeFromParent()
  e.sombrasObjetos.dispose()
  for (const mesh of e.personas) mesh.dispose()
  for (const g of e.geometrias) g.dispose()
  for (const m of e.materiales) m.dispose()
  for (const r of e.rotulos) r.elemento.remove()
  e.clientes.clear(); e.grupo.clear()
}
