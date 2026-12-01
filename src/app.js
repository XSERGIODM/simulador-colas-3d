import { MODELOS, LIMITES, DISTRIBUCIONES_SERVICIO, obtenerModelo, normalizarConfig, crearSimulacion, calcularTeoria } from './nucleo/index.js'
import { VELOCIDADES, VELOCIDAD_INICIAL, ZONAS } from './compartido.js'
import { CREDITOS } from './creditos.js'

/** Parámetros comunes del modo «comparar»: misma λ y mismo servicio medio en los cuatro modelos. */
const PARAMETROS_COMPARAR = { lambda: 10 / 60, mu: 12 / 60, servidores: 2, servicio: { tipo: 'gamma', cv: 0.6 } }
const SEMILLA_INICIAL = 2026
const CLAVE_TEMA = 'colas3d.tema'

/**
 * Arranca la aplicación: crea el estado, las simulaciones, la escena 3D y la
 * interfaz, y los mantiene sincronizados cuadro a cuadro.
 *
 * Flujo de cada cuadro: el motor avanza el tiempo simulado → la escena recibe la
 * instantánea y los eventos → la interfaz recibe el estado completo (10 veces
 * por segundo). La escena y la interfaz nunca se llaman entre sí: todo pasa por
 * las `acciones` de este archivo.
 */
export async function iniciarApp({ contenedorEscena, contenedorInterfaz }) {
  const url = new URLSearchParams(location.search)
  const { crearMundo } =
    url.get('escena') === 'nula' ? await import('./dobles/escena-nula.js') : await import('./escena/index.js')
  const { crearInterfaz } =
    url.get('interfaz') === 'nula' ? await import('./dobles/interfaz-nula.js') : await import('./interfaz/index.js')

  const estado = {
    modo: url.get('modo') === 'comparar' ? 'comparar' : 'uno',
    modeloActivo: MODELOS.some((m) => m.id === url.get('modelo')) ? url.get('modelo') : 'mm1',
    corriendo: url.get('pausa') !== '1',
    velocidad: Number(url.get('velocidad')) > 0 ? Number(url.get('velocidad')) : VELOCIDAD_INICIAL,
    semilla: Number.isFinite(Number(url.get('semilla'))) && url.get('semilla') ? Number(url.get('semilla')) >>> 0 : SEMILLA_INICIAL,
    tema: temaInicial(url),
    zonaResaltada: null,
    foco: null,
    seleccion: null,
  }
  const parametrosPorModelo = Object.fromEntries(MODELOS.map((m) => [m.id, structuredClone(m.porDefecto)]))
  const parametrosComparar = structuredClone(PARAMETROS_COMPARAR)

  /** @type {{id: string, modelo: string, config: object, sim: ReturnType<typeof crearSimulacion>, teoria: object}[]} */
  let estaciones = []

  const parametrosVigentes = () => (estado.modo === 'uno' ? parametrosPorModelo[estado.modeloActivo] : parametrosComparar)

  document.documentElement.dataset.tema = estado.tema
  const mundo = crearMundo(contenedorEscena, { tema: estado.tema })
  mundo.alSeleccionar((seleccion) => {
    estado.seleccion = seleccion
    refrescarInterfaz()
  })

  // ── Estaciones ────────────────────────────────────────────────────────────

  function crearEstacion(idModelo) {
    const config = normalizarConfig({ modelo: idModelo, ...parametrosVigentes(), semilla: estado.semilla })
    return { id: idModelo, modelo: idModelo, config, sim: crearSimulacion(config), teoria: calcularTeoria(config) }
  }

  function definirEstacionesEnMundo() {
    mundo.definirEstaciones(
      estaciones.map((e) => {
        const modelo = obtenerModelo(e.modelo)
        return {
          id: e.id,
          modelo: e.modelo,
          kendall: modelo.kendall,
          titulo: modelo.metafora.lugar,
          servidores: e.config.servidores,
          tiempoMedioServicio: 1 / e.config.mu,
        }
      }),
    )
  }

  /** Crea desde cero las estaciones del modo vigente (una, o las cuatro al comparar). */
  function construirEstaciones() {
    const ids = estado.modo === 'uno' ? [estado.modeloActivo] : MODELOS.map((m) => m.id)
    estaciones = ids.map(crearEstacion)
    estado.seleccion = null
    estado.foco = null
    definirEstacionesEnMundo()
    for (const e of estaciones) mundo.reiniciarEstacion(e.id)
    mundo.enfocar(null)
  }

  // ── Acciones: la única vía por la que la interfaz cambia algo ─────────────

  const acciones = {
    /** @param {'uno'|'comparar'} modo */
    cambiarModo(modo) {
      if (modo !== 'uno' && modo !== 'comparar') return
      if (modo === estado.modo) return
      estado.modo = modo
      construirEstaciones()
      refrescarInterfaz()
    },

    /** Muestra un solo modelo ('mm1' | 'mms' | 'md1' | 'mg1'). */
    cambiarModelo(id) {
      if (!MODELOS.some((m) => m.id === id)) return
      if (estado.modo === 'uno' && estado.modeloActivo === id) return
      estado.modo = 'uno'
      estado.modeloActivo = id
      construirEstaciones()
      refrescarInterfaz()
    },

    /**
     * Cambia parámetros del conjunto vigente: { lambda, mu, servidores, servicio: { tipo, cv } }.
     * λ y μ en clientes por minuto. Cada estación toma lo que su modelo admite.
     * Las estadísticas observadas se reinician, porque ya no describen el mismo sistema.
     */
    cambiarParametros(parcial = {}) {
      const vigentes = parametrosVigentes()
      if (Number.isFinite(parcial.lambda) && parcial.lambda > 0) vigentes.lambda = parcial.lambda
      if (Number.isFinite(parcial.mu) && parcial.mu > 0) vigentes.mu = parcial.mu
      if (Number.isFinite(parcial.servidores)) {
        vigentes.servidores = Math.min(LIMITES.servidoresMax, Math.max(LIMITES.servidoresMin, Math.round(parcial.servidores)))
      }
      if (parcial.servicio) vigentes.servicio = { ...vigentes.servicio, ...parcial.servicio }

      let cambioServidores = false
      for (const e of estaciones) {
        const nueva = normalizarConfig({ modelo: e.modelo, ...vigentes, semilla: estado.semilla })
        if (nueva.servidores !== e.config.servidores) {
          e.sim = crearSimulacion(nueva)
          cambioServidores = true
          mundo.reiniciarEstacion(e.id)
        } else {
          e.sim.actualizarConfig(nueva)
          e.sim.reiniciarEstadisticas()
        }
        e.config = e.sim.config
        e.teoria = calcularTeoria(e.config)
      }
      // El número de servidores o el tiempo medio de servicio pueden cambiar lo que se dibuja.
      definirEstacionesEnMundo()
      if (cambioServidores) estado.seleccion = null
      refrescarInterfaz()
    },

    reproducir() {
      estado.corriendo = true
      refrescarInterfaz()
    },
    pausar() {
      estado.corriendo = false
      refrescarInterfaz()
    },
    alternarReproduccion() {
      estado.corriendo = !estado.corriendo
      refrescarInterfaz()
    },

    /** @param {number} velocidad minutos simulados por segundo real */
    cambiarVelocidad(velocidad) {
      if (!(velocidad > 0)) return
      estado.velocidad = velocidad
      refrescarInterfaz()
    },

    /** Vuelve al minuto 0 con los mismos clientes (misma semilla). */
    reiniciar() {
      for (const e of estaciones) {
        e.sim.reiniciar()
        mundo.reiniciarEstacion(e.id)
      }
      estado.seleccion = null
      refrescarInterfaz()
    },

    /** Vuelve al minuto 0 con otra tanda aleatoria de clientes (otra semilla). */
    nuevaSemilla() {
      estado.semilla = (Math.imul(estado.semilla, 1664525) + 1013904223) >>> 0
      for (const e of estaciones) {
        e.sim.reiniciar({ semilla: estado.semilla })
        e.config = e.sim.config
        mundo.reiniciarEstacion(e.id)
      }
      estado.seleccion = null
      refrescarInterfaz()
    },

    /** Salta `minutos` de tiempo simulado de golpe (para ver cómo lo simulado se acerca a la teoría). */
    avanzarRapido(minutos) {
      if (!(minutos > 0)) return
      for (const e of estaciones) {
        e.sim.avanzar(minutos, { sinEventos: true })
        mundo.reiniciarEstacion(e.id)
      }
      estado.seleccion = null
      refrescarInterfaz()
    },

    /** Resalta una zona en todas las estaciones: 'llegadas' | 'cola' | 'servicio' | 'salida' | null. */
    resaltar(zona) {
      estado.zonaResaltada = ZONAS.includes(zona) ? zona : null
      mundo.resaltar(estado.zonaResaltada)
      refrescarInterfaz()
    },

    /** Acerca la cámara a una estación (su id) o las encuadra todas (null). */
    enfocar(id) {
      estado.foco = estaciones.some((e) => e.id === id) ? id : null
      mundo.enfocar(estado.foco)
      refrescarInterfaz()
    },

    /** Selecciona algo de la escena o limpia la selección (null). */
    seleccionar(seleccion) {
      estado.seleccion = seleccion ?? null
      refrescarInterfaz()
    },

    /** @param {'claro'|'oscuro'} tema */
    cambiarTema(tema) {
      if (tema !== 'claro' && tema !== 'oscuro') return
      estado.tema = tema
      document.documentElement.dataset.tema = tema
      try {
        localStorage.setItem(CLAVE_TEMA, tema)
      } catch {
        /* sin almacenamiento (por ejemplo, abierto como archivo): el tema dura esta sesión */
      }
      mundo.tema(tema)
      refrescarInterfaz()
    },
  }

  // ── Estado que recibe la interfaz ─────────────────────────────────────────

  // Lo que predice la teoría para cada modelo con sus propios parámetros, se simule o no.
  const cachePrevistos = new Map()
  function previstos() {
    return MODELOS.map((m) => {
      const clave = JSON.stringify(parametrosPorModelo[m.id])
      let previsto = cachePrevistos.get(m.id)
      if (!previsto || previsto.clave !== clave) {
        const config = normalizarConfig({ modelo: m.id, ...parametrosPorModelo[m.id], semilla: estado.semilla })
        previsto = { clave, id: m.id, config, teoria: calcularTeoria(config) }
        cachePrevistos.set(m.id, previsto)
      }
      return { id: previsto.id, config: previsto.config, teoria: previsto.teoria }
    })
  }

  /** @returns {EstadoApp} */
  function vista() {
    return {
      modo: estado.modo,
      modeloActivo: estado.modeloActivo,
      corriendo: estado.corriendo,
      velocidad: estado.velocidad,
      semilla: estado.semilla,
      tema: estado.tema,
      zonaResaltada: estado.zonaResaltada,
      foco: estado.foco,
      seleccion: estado.seleccion,
      parametros: structuredClone(parametrosVigentes()),
      previstos: previstos(),
      estaciones: estaciones.map((e) => ({
        id: e.id,
        modelo: e.modelo,
        config: e.config,
        instantanea: e.sim.instantanea(),
        estadisticas: e.sim.estadisticas(),
        teoria: e.teoria,
      })),
    }
  }

  const interfaz = crearInterfaz(contenedorInterfaz, {
    modelos: MODELOS,
    distribuciones: DISTRIBUCIONES_SERVICIO,
    limites: LIMITES,
    velocidades: VELOCIDADES,
    creditos: CREDITOS,
    acciones,
  })

  function refrescarInterfaz() {
    interfaz.actualizar(vista())
  }

  let margenesPrevios = ''
  function aplicarMargenes() {
    const m = interfaz.margenes?.()
    if (!m) return
    const firma = `${m.arriba}|${m.derecha}|${m.abajo}|${m.izquierda}`
    if (firma === margenesPrevios) return
    margenesPrevios = firma
    mundo.margenes(m)
  }

  // ── Bucle ─────────────────────────────────────────────────────────────────

  construirEstaciones()
  refrescarInterfaz()
  aplicarMargenes()

  const SIN_EVENTOS = Object.freeze([])
  let anterior = performance.now()
  let ultimaInterfaz = 0
  let ultimosMargenes = 0

  function cuadro(ahora) {
    const dtReal = Math.min(0.1, Math.max(0, (ahora - anterior) / 1000))
    anterior = ahora
    const dtSim = estado.corriendo ? dtReal * estado.velocidad : 0
    for (const e of estaciones) {
      const eventos = dtSim > 0 ? e.sim.avanzar(dtSim) : SIN_EVENTOS
      mundo.sincronizar(e.id, e.sim.instantanea(), eventos)
      if (eventos.length) interfaz.registrarEventos(e.id, eventos)
    }
    mundo.cuadro(dtReal, estado.corriendo ? estado.velocidad : 0)
    if (ahora - ultimaInterfaz >= 100) {
      ultimaInterfaz = ahora
      refrescarInterfaz()
    }
    if (ahora - ultimosMargenes >= 500) {
      ultimosMargenes = ahora
      aplicarMargenes()
    }
    requestAnimationFrame(cuadro)
  }
  requestAnimationFrame(cuadro)

  // Acceso desde la consola del navegador, para pruebas y depuración.
  window.__colas = { acciones, vista, mundo, interfaz, estaciones: () => estaciones }
  return window.__colas
}

function temaInicial(url) {
  const pedido = url.get('tema')
  if (pedido === 'claro' || pedido === 'oscuro') return pedido
  try {
    const guardado = localStorage.getItem(CLAVE_TEMA)
    if (guardado === 'claro' || guardado === 'oscuro') return guardado
  } catch {
    /* sin almacenamiento */
  }
  return 'claro'
}

/**
 * @typedef {Object} EstadoApp
 * @property {'uno'|'comparar'} modo            un solo modelo, o los cuatro a la vez
 * @property {'mm1'|'mms'|'md1'|'mg1'} modeloActivo modelo visible en el modo 'uno'
 * @property {boolean} corriendo
 * @property {number} velocidad                 minutos simulados por segundo real
 * @property {number} semilla
 * @property {'claro'|'oscuro'} tema
 * @property {string|null} zonaResaltada
 * @property {string|null} foco                 id de la estación enfocada o null
 * @property {object|null} seleccion            lo último que el usuario tocó en la escena
 * @property {{lambda: number, mu: number, servidores: number, servicio: {tipo: string, cv: number}}} parametros conjunto vigente
 * @property {{id: string, config: object, teoria: object}[]} previstos  teoría de los cuatro modelos con sus parámetros del modo 'uno'
 * @property {{id: string, modelo: string, config: object, instantanea: object, estadisticas: object, teoria: object}[]} estaciones
 */
