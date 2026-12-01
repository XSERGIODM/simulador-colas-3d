/**
 * Generador de números pseudoaleatorios con semilla (mulberry32).
 * Con la misma semilla y el mismo flujo devuelve siempre la misma secuencia,
 * así una simulación se puede repetir exactamente.
 *
 * @param {number} semilla entero sin signo
 * @param {number} flujo   0, 1, 2…: flujos independientes de una misma semilla
 *                         (uno para las llegadas y otro para los servicios)
 * @returns {() => number} función que devuelve un número uniforme en [0, 1)
 */
export function crearRng(semilla = 1, flujo = 0) {
  let a = mezclar(((semilla >>> 0) + Math.imul(flujo + 1, 0x9e3779b9)) >>> 0)
  return function rng() {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Mezcla de bits (final de murmur3) para separar semillas y flujos cercanos. */
function mezclar(x) {
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b)
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35)
  return (x ^ (x >>> 16)) >>> 0
}
