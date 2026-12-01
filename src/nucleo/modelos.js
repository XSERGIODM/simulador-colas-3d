import { TIPOS_SERVICIO, cvEfectivo } from './distribuciones.js'

/**
 * Límites que ofrece la interfaz en sus controles. El motor acepta cualquier
 * valor positivo; estos límites son solo para los deslizadores.
 * Unidad de tiempo: minuto. λ y μ van en clientes por minuto.
 */
export const LIMITES = {
  lambdaMin: 1 / 60, // 1 cliente por hora
  lambdaMax: 60 / 60, // 60 clientes por hora
  muMin: 4 / 60, // servicio medio de 15 minutos
  muMax: 60 / 60, // servicio medio de 1 minuto
  servidoresMin: 1,
  servidoresMax: 6,
}

/**
 * Catálogo de los cuatro modelos, en notación de Kendall A/S/c:
 * A = cómo llegan los clientes, S = cómo es el tiempo de servicio, c = servidores.
 * `metafora` y `color` los comparten la escena 3D y la interfaz. Los lugares son servicios de
 * un campus universitario. Los cuatro modelos llevan el mismo color, el verde institucional de
 * la Universidad de la Amazonia: se distinguen por su nombre y su lugar, no por el color.
 */
export const MODELOS = [
  {
    id: 'mm1',
    kendall: 'M/M/1',
    nombre: 'Un servidor, servicio exponencial',
    letras: { llegadas: 'M', servicio: 'M', servidores: '1' },
    eligeServidores: false,
    eligeServicio: false,
    servicioFijo: { tipo: 'exponencial', cv: 1 },
    color: '#0B750E',
    metafora: {
      lugar: 'Cafetería del campus',
      servidor: 'Cajero',
      frase: 'Una sola caja en la cafetería. Casi todos los estudiantes pagan rápido, pero de vez en cuando uno tarda muchísimo.',
    },
    porDefecto: { lambda: 10 / 60, mu: 12 / 60, servidores: 1, servicio: { tipo: 'exponencial', cv: 1 } },
  },
  {
    id: 'mms',
    kendall: 'M/M/s',
    nombre: 'Varios servidores, servicio exponencial',
    letras: { llegadas: 'M', servicio: 'M', servidores: 's' },
    eligeServidores: true,
    eligeServicio: false,
    servicioFijo: { tipo: 'exponencial', cv: 1 },
    color: '#0B750E',
    metafora: {
      lugar: 'Registro y Control',
      servidor: 'Ventanilla',
      frase: 'Varias ventanillas iguales para los trámites de matrícula y una sola fila: pasa el primero a la ventanilla que se desocupe.',
    },
    porDefecto: { lambda: 30 / 60, mu: 12 / 60, servidores: 3, servicio: { tipo: 'exponencial', cv: 1 } },
  },
  {
    id: 'md1',
    kendall: 'M/D/1',
    nombre: 'Un servidor, servicio constante',
    letras: { llegadas: 'M', servicio: 'D', servidores: '1' },
    eligeServidores: false,
    eligeServicio: false,
    servicioFijo: { tipo: 'constante', cv: 0 },
    color: '#0B750E',
    metafora: {
      lugar: 'Carnetización',
      servidor: 'Impresora de carnés',
      frase: 'Una máquina imprime cada carné estudiantil en exactamente el mismo tiempo: el servicio no tiene azar.',
    },
    porDefecto: { lambda: 10 / 60, mu: 12 / 60, servidores: 1, servicio: { tipo: 'constante', cv: 0 } },
  },
  {
    id: 'mg1',
    kendall: 'M/G/1',
    nombre: 'Un servidor, servicio general',
    letras: { llegadas: 'M', servicio: 'G', servidores: '1' },
    eligeServidores: false,
    eligeServicio: true,
    servicioFijo: null,
    color: '#0B750E',
    metafora: {
      lugar: 'Bienestar Universitario',
      servidor: 'Médico',
      frase: 'En el consultorio cada consulta dura distinto, con la distribución que elijas: importan la duración media y cuánto varía.',
    },
    porDefecto: { lambda: 10 / 60, mu: 12 / 60, servidores: 1, servicio: { tipo: 'gamma', cv: 0.6 } },
  },
]

export function obtenerModelo(id) {
  const modelo = MODELOS.find((m) => m.id === id)
  if (!modelo) throw new Error(`Modelo de colas desconocido: ${id}`)
  return modelo
}

/**
 * Devuelve una configuración completa y válida para un modelo: aplica lo que el
 * modelo fija (un servidor salvo en M/M/s; servicio exponencial en M/M/1 y
 * M/M/s; constante en M/D/1) y acota la variabilidad al rango de la distribución.
 *
 * @param {Partial<ConfigSimulacion>} entrada
 * @returns {ConfigSimulacion}
 *
 * @typedef {Object} ConfigSimulacion
 * @property {'mm1'|'mms'|'md1'|'mg1'} modelo
 * @property {number} lambda      tasa de llegadas, en clientes por minuto
 * @property {number} mu          tasa de servicio de cada servidor, en clientes por minuto (E[S] = 1/mu)
 * @property {number} servidores  número de servidores s
 * @property {{tipo: string, cv: number}} servicio distribución del servicio y su coeficiente de variación
 * @property {number} semilla     semilla del generador aleatorio
 */
export function normalizarConfig(entrada = {}) {
  const modelo = obtenerModelo(entrada.modelo ?? 'mm1')
  const base = modelo.porDefecto
  const lambda = positivo(entrada.lambda, base.lambda)
  const mu = positivo(entrada.mu, base.mu)
  const servidores = modelo.eligeServidores
    ? Math.min(50, Math.max(1, Math.round(positivo(entrada.servidores, base.servidores))))
    : 1
  let servicio
  if (modelo.eligeServicio) {
    const tipo = TIPOS_SERVICIO.includes(entrada.servicio?.tipo) ? entrada.servicio.tipo : base.servicio.tipo
    const cv = Number.isFinite(entrada.servicio?.cv) ? entrada.servicio.cv : base.servicio.cv
    servicio = { tipo, cv: cvEfectivo(tipo, cv) }
  } else {
    servicio = { ...modelo.servicioFijo }
  }
  const semilla = Number.isFinite(entrada.semilla) ? entrada.semilla >>> 0 : 2026
  return { modelo: modelo.id, lambda, mu, servidores, servicio, semilla }
}

function positivo(valor, porDefecto) {
  return Number.isFinite(valor) && valor > 0 ? valor : porDefecto
}
