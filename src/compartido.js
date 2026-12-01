/** Constantes y utilidades comunes a la escena 3D y a la interfaz. */

/** Zonas de una estación, en el orden en que las recorre un cliente. */
export const ZONAS = ['llegadas', 'cola', 'servicio', 'salida']

/** Velocidades disponibles, en minutos simulados por segundo real. */
export const VELOCIDADES = [1, 2, 4, 8, 16, 60]
export const VELOCIDAD_INICIAL = 4

/**
 * El color de cada cliente indica cuánto lleva esperando en la fila, medido en
 * múltiplos del tiempo medio de servicio E[S] = 1/μ: verde al llegar, amarillo a
 * mitad de escala y rojo cuando la espera llega a `multiploMaximo` servicios.
 * Son el verde claro, el amarillo y el rojo de la paleta de la Universidad de la Amazonia.
 * La escena pinta con esta escala y la interfaz la explica en su leyenda.
 */
export const ESCALA_ESPERA = {
  colores: ['#34AB1E', '#EDB02E', '#E81312'],
  multiploMaximo: 3,
}

/**
 * Paleta del Manual de Imagen e Identidad Institucional (versión 2) de la Universidad de la
 * Amazonia. Principal: verde, rojo y negro tipográfico. El resto es la paleta secundaria.
 * Los colores de la marca no se alteran: aquí solo se nombran para usarlos igual en la escena
 * y en la interfaz.
 */
export const UDLA = {
  verde: '#0B750E', // Pantone 356 C
  rojo: '#E81312', // Pantone 185 C
  negro: '#222222', // Pantone Black C
  amarillo: '#EDB02E', // 143 C
  naranja: '#E47113', // 158 C
  azul: '#005A7E', // 634 C
  granate: '#A6141D', // 7621 C
  gris: '#A1A4A6', // Cool Gray 6 C
  verdeAzulado: '#169586', // 7473 C
  verdeClaro: '#34AB1E', // 361 C
  lila: '#E1DDE4', // 663 C
}

/**
 * Color (#rrggbb) de un cliente que lleva `espera` minutos en la fila.
 * @param {number} espera minutos esperando
 * @param {number} tiempoMedioServicio E[S] en minutos
 */
export function colorEspera(espera, tiempoMedioServicio) {
  const tope = ESCALA_ESPERA.multiploMaximo * tiempoMedioServicio
  const f = tope > 0 ? Math.min(1, Math.max(0, espera / tope)) : 0
  const [a, b, c] = ESCALA_ESPERA.colores.map(aRgb)
  const [desde, hasta, u] = f < 0.5 ? [a, b, f * 2] : [b, c, (f - 0.5) * 2]
  const mezcla = desde.map((v, i) => Math.round(v + (hasta[i] - v) * u))
  return '#' + mezcla.map((v) => v.toString(16).padStart(2, '0')).join('')
}

function aRgb(hex) {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
