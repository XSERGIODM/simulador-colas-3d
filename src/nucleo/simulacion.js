import { crearRng } from './rng.js'
import { crearDistribucion } from './distribuciones.js'
import { normalizarConfig } from './modelos.js'

/** La distribución observada de clientes en el sistema se guarda para n = 0…MAX_N_DISTRIBUCION (el último agrupa «o más»). */
export const MAX_N_DISTRIBUCION = 20
/** Máximo de clientes de la fila que se detallan en una instantánea (el total va en `enCola`). */
export const MAX_COLA_INSTANTANEA = 80

/**
 * Simulación de eventos discretos de una cola con llegadas de Poisson, `s`
 * servidores iguales en paralelo, una sola fila FIFO, capacidad infinita y
 * servicio con la distribución configurada. Cubre M/M/1, M/M/s, M/D/1 y M/G/1.
 *
 * El reloj solo avanza cuando se llama a `avanzar(dt)`: quien la usa decide el
 * ritmo (tiempo real, cámara rápida o un salto de varias horas).
 *
 * Usa dos flujos aleatorios independientes de la misma semilla: uno para las
 * llegadas y otro para los servicios. Dos simulaciones con la misma semilla y la
 * misma λ reciben exactamente a los mismos clientes a las mismas horas, aunque
 * sean modelos distintos (números aleatorios comunes).
 *
 * @param {Partial<import('./modelos.js').ConfigSimulacion>} configEntrada
 */
export function crearSimulacion(configEntrada) {
  let config = normalizarConfig(configEntrada)
  let rngLlegadas, rngServicio, distribucion
  let t, proximaLlegada, ultimaLlegada, ultimoId
  let cola, cabeza // fila FIFO: los clientes en espera son cola[cabeza…]
  let servidores, ocupados
  let acc

  const enCola = () => cola.length - cabeza
  const entreLlegadas = () => -Math.log(1 - rngLlegadas()) / config.lambda

  function nuevosAcumuladores() {
    return {
      t0: t,
      areaN: 0,
      areaQ: 0,
      areaOcupados: 0,
      tiempoN: new Float64Array(MAX_N_DISTRIBUCION + 1),
      llegadas: 0,
      iniciados: 0,
      atendidos: 0,
      esperaron: 0,
      sumaWq: 0,
      sumaW: 0,
      sumaServicio: 0,
      maxCola: 0,
      maxEspera: 0,
    }
  }

  function iniciar() {
    rngLlegadas = crearRng(config.semilla, 0)
    rngServicio = crearRng(config.semilla, 1)
    distribucion = crearDistribucion({ ...config.servicio, media: 1 / config.mu }, rngServicio)
    t = 0
    ultimoId = 0
    ultimaLlegada = 0
    proximaLlegada = entreLlegadas()
    cola = []
    cabeza = 0
    servidores = Array.from({ length: config.servidores }, () => ({ cliente: null, tInicio: 0, tFin: Infinity }))
    ocupados = 0
    acc = nuevosAcumuladores()
  }

  /** Lleva el reloj hasta `instante` sumando las áreas de los promedios en el tiempo. */
  function acumularHasta(instante) {
    const dt = instante - t
    if (dt > 0) {
      const q = enCola()
      const n = q + ocupados
      acc.areaN += n * dt
      acc.areaQ += q * dt
      acc.areaOcupados += ocupados * dt
      acc.tiempoN[Math.min(n, MAX_N_DISTRIBUCION)] += dt
    }
    t = instante
  }

  function iniciarServicio(cliente, indice, eventos) {
    const duracion = distribucion.muestrear()
    const espera = t - cliente.tLlegada
    const servidor = servidores[indice]
    servidor.cliente = cliente
    servidor.tInicio = t
    servidor.tFin = t + duracion
    ocupados++
    acc.iniciados++
    acc.sumaWq += espera
    acc.sumaServicio += duracion
    if (espera > 1e-12) acc.esperaron++
    if (espera > acc.maxEspera) acc.maxEspera = espera
    if (eventos) eventos.push({ tipo: 'inicioServicio', t, cliente: cliente.id, servidor: indice, espera, duracion })
  }

  function procesarLlegada(eventos) {
    const cliente = { id: ++ultimoId, tLlegada: t }
    const separacion = t - ultimaLlegada
    ultimaLlegada = t
    proximaLlegada = t + entreLlegadas()
    acc.llegadas++
    const libre = ocupados < servidores.length ? servidores.findIndex((s) => s.cliente === null) : -1
    if (libre < 0) {
      cola.push(cliente)
      if (enCola() > acc.maxCola) acc.maxCola = enCola()
    }
    if (eventos) {
      eventos.push({
        tipo: 'llegada',
        t,
        cliente: cliente.id,
        entreLlegadas: separacion,
        enCola: enCola(),
        enSistema: enCola() + ocupados + (libre >= 0 ? 1 : 0),
      })
    }
    if (libre >= 0) iniciarServicio(cliente, libre, eventos)
  }

  function procesarSalida(indice, eventos) {
    const servidor = servidores[indice]
    const cliente = servidor.cliente
    acc.atendidos++
    acc.sumaW += t - cliente.tLlegada
    if (eventos) {
      eventos.push({
        tipo: 'salida',
        t,
        cliente: cliente.id,
        servidor: indice,
        espera: servidor.tInicio - cliente.tLlegada,
        servicio: servidor.tFin - servidor.tInicio,
        tiempoEnSistema: t - cliente.tLlegada,
      })
    }
    servidor.cliente = null
    servidor.tFin = Infinity
    ocupados--
    if (enCola() > 0) {
      const siguiente = cola[cabeza++]
      // Compacta el arreglo de vez en cuando para no crecer sin límite.
      if (cabeza > 1024 && cabeza * 2 > cola.length) {
        cola = cola.slice(cabeza)
        cabeza = 0
      }
      iniciarServicio(siguiente, indice, eventos)
    }
  }

  iniciar()

  return {
    /** Configuración vigente, ya normalizada. */
    get config() {
      return { ...config, servicio: { ...config.servicio } }
    },

    /**
     * Avanza el reloj `dt` minutos y procesa, en orden, todos los eventos que
     * ocurren en ese tramo.
     * @param {number} dt minutos simulados
     * @param {{sinEventos?: boolean}} [opciones] con `sinEventos` no arma la lista (para saltos largos)
     * @returns {Evento[]} eventos ocurridos, en orden cronológico (vacía con `sinEventos`)
     */
    avanzar(dt, opciones) {
      const objetivo = t + Math.max(0, Number.isFinite(dt) ? dt : 0)
      const eventos = opciones?.sinEventos ? null : []
      for (;;) {
        let indice = -1
        let tSalida = Infinity
        for (let i = 0; i < servidores.length; i++) {
          if (servidores[i].tFin < tSalida) {
            tSalida = servidores[i].tFin
            indice = i
          }
        }
        const tEvento = Math.min(tSalida, proximaLlegada)
        if (tEvento > objetivo) break
        acumularHasta(tEvento)
        // En un empate sale primero el cliente que termina y después entra el que llega.
        if (tSalida <= proximaLlegada) procesarSalida(indice, eventos)
        else procesarLlegada(eventos)
      }
      acumularHasta(objetivo)
      return eventos ?? []
    },

    /**
     * Estado del sistema en este instante, para dibujarlo.
     * @returns {Instantanea}
     */
    instantanea() {
      const q = enCola()
      const visibles = Math.min(q, MAX_COLA_INSTANTANEA)
      const fila = new Array(visibles)
      for (let i = 0; i < visibles; i++) {
        const c = cola[cabeza + i]
        fila[i] = { id: c.id, tLlegada: c.tLlegada }
      }
      return {
        t,
        enSistema: q + ocupados,
        enCola: q,
        cola: fila,
        servidores: servidores.map((s) =>
          s.cliente
            ? { ocupado: true, cliente: s.cliente.id, tLlegada: s.cliente.tLlegada, tInicio: s.tInicio, tFin: s.tFin }
            : { ocupado: false, cliente: null, tLlegada: NaN, tInicio: NaN, tFin: NaN },
        ),
        ultimaLlegada,
        proximaLlegada,
      }
    },

    /**
     * Medidas de desempeño observadas desde el último reinicio de estadísticas.
     * @returns {Estadisticas}
     */
    estadisticas() {
      const T = t - acc.t0
      const porTiempo = (area) => (T > 0 ? area / T : 0)
      return {
        t: T,
        reloj: t,
        llegadas: acc.llegadas,
        atendidos: acc.atendidos,
        enSistema: enCola() + ocupados,
        enCola: enCola(),
        L: porTiempo(acc.areaN),
        Lq: porTiempo(acc.areaQ),
        rho: porTiempo(acc.areaOcupados) / servidores.length,
        P0: porTiempo(acc.tiempoN[0]),
        W: acc.atendidos ? acc.sumaW / acc.atendidos : 0,
        Wq: acc.iniciados ? acc.sumaWq / acc.iniciados : 0,
        pEspera: acc.iniciados ? acc.esperaron / acc.iniciados : 0,
        servicioMedio: acc.iniciados ? acc.sumaServicio / acc.iniciados : 0,
        maxCola: acc.maxCola,
        maxEspera: acc.maxEspera,
        distribucionN: Array.from(acc.tiempoN, porTiempo),
      }
    },

    /**
     * Cambia λ, μ o la distribución del servicio sin vaciar el sistema. Los
     * servicios en curso terminan a la hora que ya tenían. Para cambiar de
     * modelo o de número de servidores hay que crear otra simulación.
     * @param {Partial<import('./modelos.js').ConfigSimulacion>} parcial
     */
    actualizarConfig(parcial = {}) {
      const nueva = normalizarConfig({
        ...config,
        ...parcial,
        servicio: { ...config.servicio, ...(parcial.servicio ?? {}) },
      })
      if (nueva.modelo !== config.modelo || nueva.servidores !== config.servidores) {
        throw new Error('Para cambiar de modelo o de número de servidores hay que crear otra simulación')
      }
      if (nueva.lambda !== config.lambda) {
        // Reescala lo que falta para la próxima llegada: equivale a volver a
        // sortearla con la nueva tasa (la exponencial no tiene memoria).
        proximaLlegada = t + (proximaLlegada - t) * (config.lambda / nueva.lambda)
      }
      config = { ...nueva, semilla: config.semilla }
      distribucion = crearDistribucion({ ...config.servicio, media: 1 / config.mu }, rngServicio)
    },

    /** Pone a cero las medidas observadas sin tocar a los clientes que hay en el sistema. */
    reiniciarEstadisticas() {
      acc = nuevosAcumuladores()
    },

    /** Vacía el sistema y vuelve al minuto 0 con la misma semilla (o con la configuración dada). */
    reiniciar(parcial) {
      if (parcial) config = normalizarConfig({ ...config, ...parcial })
      iniciar()
    },
  }
}

/**
 * @typedef {Object} Evento
 * @property {'llegada'|'inicioServicio'|'salida'} tipo
 * @property {number} t        minuto en que ocurre
 * @property {number} cliente  identificador del cliente (1, 2, 3… por orden de llegada)
 * @property {number} [servidor]       índice del servidor (inicioServicio y salida)
 * @property {number} [entreLlegadas]  minutos desde la llegada anterior (llegada)
 * @property {number} [enCola]         clientes en la fila justo después de llegar (llegada)
 * @property {number} [enSistema]      clientes en el sistema justo después de llegar (llegada)
 * @property {number} [espera]         minutos que esperó en la fila (inicioServicio y salida)
 * @property {number} [duracion]       minutos que durará su servicio (inicioServicio)
 * @property {number} [servicio]       minutos que duró su servicio (salida)
 * @property {number} [tiempoEnSistema] minutos entre que llegó y salió (salida)
 *
 * @typedef {Object} Instantanea
 * @property {number} t           reloj de la simulación, en minutos desde el inicio
 * @property {number} enSistema   clientes en la fila más clientes en servicio
 * @property {number} enCola      clientes en la fila (total, aunque `cola` venga recortada)
 * @property {{id: number, tLlegada: number}[]} cola  fila en orden FIFO (el índice 0 es el siguiente); como mucho MAX_COLA_INSTANTANEA
 * @property {{ocupado: boolean, cliente: number|null, tLlegada: number, tInicio: number, tFin: number}[]} servidores
 * @property {number} ultimaLlegada   minuto de la última llegada (0 si aún no llega nadie)
 * @property {number} proximaLlegada  minuto en que llegará el siguiente cliente
 *
 * @typedef {Object} Estadisticas
 * @property {number} t          minutos observados desde el último reinicio de estadísticas
 * @property {number} reloj      reloj de la simulación
 * @property {number} llegadas   clientes que llegaron
 * @property {number} atendidos  clientes que salieron ya atendidos
 * @property {number} enSistema
 * @property {number} enCola
 * @property {number} L          promedio en el tiempo de clientes en el sistema
 * @property {number} Lq         promedio en el tiempo de clientes en la fila
 * @property {number} rho        fracción del tiempo que cada servidor estuvo ocupado, en promedio
 * @property {number} P0         fracción del tiempo con el sistema vacío
 * @property {number} W          minutos promedio en el sistema (clientes que ya salieron)
 * @property {number} Wq         minutos promedio en la fila (clientes que ya empezaron servicio)
 * @property {number} pEspera    fracción de clientes que tuvo que esperar
 * @property {number} servicioMedio minutos promedio de servicio observados
 * @property {number} maxCola    fila más larga observada
 * @property {number} maxEspera  espera más larga observada, en minutos
 * @property {number[]} distribucionN fracción del tiempo con n clientes en el sistema, n = 0…MAX_N_DISTRIBUCION (el último agrupa «o más»)
 */
