/** Núcleo del simulador: motor de eventos discretos y teoría de colas. Sin DOM ni three.js. */
export { crearRng } from './rng.js'
export {
  DISTRIBUCIONES_SERVICIO,
  TIPOS_SERVICIO,
  BIMODAL_P_RAPIDO,
  cvEfectivo,
  crearDistribucion,
} from './distribuciones.js'
export { MODELOS, LIMITES, obtenerModelo, normalizarConfig } from './modelos.js'
export { crearSimulacion, MAX_N_DISTRIBUCION, MAX_COLA_INSTANTANEA } from './simulacion.js'
export { calcularTeoria, MAX_N_TEORIA } from './teoria.js'
