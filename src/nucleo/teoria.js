import { normalizarConfig } from './modelos.js'

/** Hasta qué n se calcula la distribución teórica P(n clientes en el sistema). */
export const MAX_N_TEORIA = 20

/**
 * Resultados teóricos en estado estable del modelo configurado.
 *
 * - Servicio exponencial (M/M/1 y M/M/s): fórmulas de Erlang C.
 * - Un servidor con servicio cualquiera (M/D/1 y M/G/1): fórmula de
 *   Pollaczek-Khinchine, Lq = ρ²(1 + cv²) / (2(1 − ρ)).
 * - Las demás medidas salen de la ley de Little: Wq = Lq/λ, W = Wq + 1/μ, L = λW.
 *
 * Tiempos en minutos y tasas en clientes por minuto, como en el motor.
 *
 * @param {Partial<import('./modelos.js').ConfigSimulacion>} configEntrada
 * @returns {Teoria}
 *
 * @typedef {Object} Teoria
 * @property {string} modelo
 * @property {number} lambda
 * @property {number} mu
 * @property {number} servidores
 * @property {number} esperanzaServicio E[S] = 1/μ
 * @property {number} cv                 coeficiente de variación del servicio
 * @property {number} varianzaServicio   σ² = (cv·E[S])²
 * @property {number} cargaOfrecida      a = λ/μ
 * @property {number} rho                utilización ρ = λ/(sμ)
 * @property {boolean} estable           ρ < 1
 * @property {number} P0                 probabilidad de sistema vacío
 * @property {number} pEspera            probabilidad de que un cliente tenga que esperar
 * @property {number} Lq                 clientes en la fila, en promedio
 * @property {number} L                  clientes en el sistema, en promedio
 * @property {number} Wq                 minutos en la fila, en promedio
 * @property {number} W                  minutos en el sistema, en promedio
 * @property {number[]|null} Pn          P(n en el sistema) para n = 0…MAX_N_TEORIA; null si no hay fórmula simple
 */
export function calcularTeoria(configEntrada) {
  const config = normalizarConfig(configEntrada)
  const { modelo, lambda, mu, servidores: s } = config
  const esperanzaServicio = 1 / mu
  const cv = config.servicio.cv
  const varianzaServicio = (cv * esperanzaServicio) ** 2
  const a = lambda / mu
  const rho = a / s
  const base = { modelo, lambda, mu, servidores: s, esperanzaServicio, cv, varianzaServicio, cargaOfrecida: a, rho }

  if (!(rho < 1)) {
    // Inestable: llegan más clientes de los que se pueden atender y la fila crece sin límite.
    return { ...base, estable: false, P0: 0, pEspera: 1, Lq: Infinity, L: Infinity, Wq: Infinity, W: Infinity, Pn: null }
  }

  let P0, pEspera, Lq, Pn
  if (config.servicio.tipo === 'exponencial') {
    // Erlang C. Con s = 1 se reduce a M/M/1.
    let termino = 1 // a^n / n!
    let suma = 1
    for (let n = 1; n < s; n++) {
      termino *= a / n
      suma += termino
    }
    const ultimo = (termino * a) / s // a^s / s!
    P0 = 1 / (suma + ultimo / (1 - rho))
    pEspera = (ultimo / (1 - rho)) * P0
    Lq = (pEspera * rho) / (1 - rho)
    Pn = []
    let t = 1
    for (let n = 0; n <= MAX_N_TEORIA; n++) {
      if (n > 0) t *= n <= s ? a / n : rho
      Pn.push(P0 * t)
    }
  } else {
    // Pollaczek-Khinchine (un solo servidor).
    P0 = 1 - rho
    pEspera = rho
    Lq = (rho * rho * (1 + cv * cv)) / (2 * (1 - rho))
    Pn = null
  }

  const Wq = Lq / lambda
  const W = Wq + esperanzaServicio
  const L = lambda * W
  return { ...base, estable: true, P0, pEspera, Lq, L, Wq, W, Pn }
}
