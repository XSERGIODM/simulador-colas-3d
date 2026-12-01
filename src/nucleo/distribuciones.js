/**
 * Distribuciones del tiempo de servicio. Todas se definen por su media E[S] y su
 * coeficiente de variación cv = σ / E[S], que es lo único que le importa a la
 * fórmula de Pollaczek-Khinchine.
 */

/** Distribuciones que el usuario puede elegir en M/G/1. */
export const DISTRIBUCIONES_SERVICIO = [
  {
    id: 'gamma',
    nombre: 'Gamma',
    cvMin: 0,
    cvMax: 2,
    descripcion: 'Familia flexible: con variabilidad 0 el servicio es constante y con 1 es exponencial.',
  },
  {
    id: 'uniforme',
    nombre: 'Uniforme',
    cvMin: 0,
    cvMax: 0.57,
    descripcion: 'Cualquier duración entre un mínimo y un máximo, todas igual de probables.',
  },
  {
    id: 'lognormal',
    nombre: 'Log-normal',
    cvMin: 0,
    cvMax: 2,
    descripcion: 'La mayoría tarda poco y unos pocos tardan muchísimo.',
  },
  {
    id: 'bimodal',
    nombre: 'Dos tipos de trámite',
    cvMin: 0,
    cvMax: 1.9,
    descripcion: 'El 80 % son trámites rápidos y el 20 % son lentos.',
  },
]

/** Fracción de trámites rápidos en la distribución bimodal. */
export const BIMODAL_P_RAPIDO = 0.8

/** Tipos válidos de servicio (los dos primeros los fijan M/M/· y M/D/1). */
export const TIPOS_SERVICIO = ['exponencial', 'constante', ...DISTRIBUCIONES_SERVICIO.map((d) => d.id)]

/**
 * Coeficiente de variación que de verdad se usa: fijo en exponencial (1) y
 * constante (0), y acotado al rango de cada distribución en las demás.
 */
export function cvEfectivo(tipo, cv) {
  if (tipo === 'exponencial') return 1
  if (tipo === 'constante') return 0
  const def = DISTRIBUCIONES_SERVICIO.find((d) => d.id === tipo)
  if (!def) throw new Error(`Distribución de servicio desconocida: ${tipo}`)
  const valor = Number.isFinite(cv) ? cv : 0
  return Math.min(def.cvMax, Math.max(def.cvMin, valor))
}

/**
 * Crea una distribución de tiempos de servicio.
 * @param {{tipo: string, media: number, cv?: number}} def
 * @param {() => number} rng uniforme en [0, 1)
 * @returns {{tipo: string, media: number, cv: number, varianza: number, muestrear: () => number}}
 */
export function crearDistribucion({ tipo, media, cv }, rng) {
  if (!(media > 0)) throw new Error('La media del servicio debe ser positiva')
  const c = cvEfectivo(tipo, cv)
  const base = { tipo, media, cv: c, varianza: (c * media) ** 2 }

  // Sin variabilidad, cualquier distribución degenera en un valor constante.
  if (c < 1e-9) return { ...base, muestrear: () => media }

  if (tipo === 'exponencial') {
    return { ...base, muestrear: () => -media * Math.log(1 - rng()) }
  }

  if (tipo === 'gamma') {
    const forma = 1 / (c * c)
    const escala = media / forma
    return { ...base, muestrear: () => escala * gammaEstandar(forma, rng) }
  }

  if (tipo === 'uniforme') {
    const semiancho = media * c * Math.sqrt(3)
    return { ...base, muestrear: () => media + semiancho * (2 * rng() - 1) }
  }

  if (tipo === 'lognormal') {
    const s2 = Math.log(1 + c * c)
    const m = Math.log(media) - s2 / 2
    const s = Math.sqrt(s2)
    return { ...base, muestrear: () => Math.exp(m + s * normalEstandar(rng)) }
  }

  if (tipo === 'bimodal') {
    const p = BIMODAL_P_RAPIDO
    const rapido = media * (1 - c * Math.sqrt((1 - p) / p))
    const lento = media * (1 + c * Math.sqrt(p / (1 - p)))
    return { ...base, rapido, lento, muestrear: () => (rng() < p ? rapido : lento) }
  }

  throw new Error(`Distribución de servicio desconocida: ${tipo}`)
}

/** Normal estándar por Box-Muller. */
function normalEstandar(rng) {
  const u1 = 1 - rng()
  const u2 = rng()
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2)
}

/** Gamma(forma, 1) por el método de Marsaglia y Tsang (2000). */
function gammaEstandar(forma, rng) {
  if (forma < 1) {
    // Gamma(k) = Gamma(k + 1) · U^(1/k)
    return gammaEstandar(forma + 1, rng) * Math.pow(1 - rng(), 1 / forma)
  }
  const d = forma - 1 / 3
  const c = 1 / Math.sqrt(9 * d)
  for (;;) {
    let x, v
    do {
      x = normalEstandar(rng)
      v = 1 + c * x
    } while (v <= 0)
    v = v * v * v
    const u = 1 - rng()
    if (u < 1 - 0.0331 * x * x * x * x) return d * v
    if (Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v
  }
}
