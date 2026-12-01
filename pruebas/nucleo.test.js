import { describe, expect, it } from 'vitest'
import {
  BIMODAL_P_RAPIDO,
  calcularTeoria,
  crearDistribucion,
  crearRng,
  crearSimulacion,
  cvEfectivo,
  normalizarConfig,
} from '../src/nucleo/index.js'

const MU = 0.2 // 12 servicios por hora; media de servicio de 5 minutos.

function config(modelo, rho, extra = {}) {
  const servidores = extra.servidores ?? (modelo === 'mms' ? 2 : 1)
  return {
    modelo,
    lambda: rho * MU * servidores,
    mu: MU,
    servidores,
    servicio: extra.servicio ?? { tipo: 'gamma', cv: 0.6 },
    semilla: extra.semilla ?? 2026,
  }
}

function assertAbs(actual, expected, tolerance, label) {
  expect(Math.abs(actual - expected), label + ': ' + actual + ' vs ' + expected).toBeLessThanOrEqual(tolerance)
}

function assertRel(actual, expected, tolerance, label) {
  const error = Math.abs(actual - expected) / Math.max(Math.abs(expected), 1e-12)
  expect(error, label + ': error relativo ' + (100 * error).toFixed(2) + '%').toBeLessThanOrEqual(tolerance)
}

function sampleWindow(configuracion, clientes, semilla) {
  const sim = crearSimulacion({ ...configuracion, semilla })
  // 4.000 llegadas de calentamiento cubren muchas veces la escala de relajación
  // de los casos estables, incluso con ρ = 0,9.
  sim.avanzar(4_000 / configuracion.lambda, { sinEventos: true })
  sim.reiniciarEstadisticas()
  // 10 % extra hace despreciable que la ventana termine antes del objetivo por
  // variación Poisson; sinEventos evita guardar eventos de la muestra larga.
  sim.avanzar((clientes * 1.1) / configuracion.lambda, { sinEventos: true })
  return sim.estadisticas()
}

function assertEventInvariants(events, servidores) {
  const llegadas = new Map()
  const inicios = new Map()
  const salidas = new Map()
  const enEspera = new Set()
  const sinIniciar = []
  const ocupados = new Map()
  let nLlegadas = 0
  let nSalidas = 0
  let tAnterior = 0

  for (let i = 0; i < events.length;) {
    const tGrupo = events[i].t
    expect(tGrupo).toBeGreaterThanOrEqual(tAnterior)
    let j = i
    while (j < events.length && events[j].t === tGrupo) j++

    for (; i < j; i++) {
      const e = events[i]
      expect(e.t).toBeGreaterThanOrEqual(0)
      expect(e.t).toBeGreaterThanOrEqual(tAnterior)
      tAnterior = e.t

      if (e.tipo === 'llegada') {
        expect(llegadas.has(e.cliente)).toBe(false)
        expect(e.cliente).toBe(nLlegadas + 1)
        const estabaLlena = ocupados.size === servidores
        const colaEsperada = enEspera.size + (estabaLlena ? 1 : 0)
        llegadas.set(e.cliente, e.t)
        sinIniciar.push(e.cliente)
        nLlegadas++
        if (estabaLlena) enEspera.add(e.cliente)
        expect(e.entreLlegadas).toBeGreaterThan(0)
        expect(e.enCola).toBe(colaEsperada)
        expect(e.enSistema).toBe(nLlegadas - nSalidas)
      } else if (e.tipo === 'inicioServicio') {
        expect(llegadas.has(e.cliente)).toBe(true)
        expect(inicios.has(e.cliente)).toBe(false)
        expect(sinIniciar.shift()).toBe(e.cliente) // FIFO entre todos los servidores.
        expect(e.t).toBeGreaterThanOrEqual(llegadas.get(e.cliente))
        assertAbs(e.espera, e.t - llegadas.get(e.cliente), 1e-10, 'espera de inicio')
        expect(e.duracion).toBeGreaterThan(0)
        expect(ocupados.has(e.servidor)).toBe(false)
        inicios.set(e.cliente, e)
        enEspera.delete(e.cliente)
        ocupados.set(e.servidor, e.cliente)
      } else if (e.tipo === 'salida') {
        expect(inicios.has(e.cliente)).toBe(true)
        expect(salidas.has(e.cliente)).toBe(false)
        const inicio = inicios.get(e.cliente)
        expect(e.t).toBeGreaterThanOrEqual(inicio.t)
        expect(ocupados.get(e.servidor)).toBe(e.cliente)
        assertAbs(e.espera, inicio.espera, 1e-10, 'espera de salida')
        assertAbs(e.servicio, e.t - inicio.t, 1e-9, 'servicio')
        assertAbs(e.servicio, inicio.duracion, 1e-9, 'duración frente al inicio')
        assertAbs(e.tiempoEnSistema, e.t - llegadas.get(e.cliente), 1e-9, 'tiempo en sistema')
        assertAbs(e.tiempoEnSistema, e.espera + e.servicio, 1e-9, 'espera más servicio')
        salidas.set(e.cliente, e)
        ocupados.delete(e.servidor)
        nSalidas++
      } else {
        throw new Error('Evento desconocido: ' + e.tipo)
      }
      expect(ocupados.size).toBeLessThanOrEqual(servidores)
    }

    // Salida e inicio de quien esperaba comparten instante; evaluar la cola al
    // cerrar el grupo evita contar ese paso interno como estado observable.
    expect(enEspera.size).toBe(sinIniciar.length)
    if (enEspera.size > 0) expect(ocupados.size).toBe(servidores)
    expect(nLlegadas - nSalidas).toBe(enEspera.size + ocupados.size)
    tAnterior = tGrupo
  }

  for (const id of salidas.keys()) {
    expect(llegadas.has(id)).toBe(true)
    expect(inicios.has(id)).toBe(true)
  }
  expect(inicios.size + enEspera.size).toBe(llegadas.size)
}

function recomputarDesdeEventos(events, T, servidores) {
  let n = 0
  let q = 0
  let ocupados = 0
  let tAnterior = 0
  let areaN = 0
  let areaQ = 0
  let areaOcupados = 0
  const tiempoN = new Array(21).fill(0)
  let sumaEspera = 0
  let sumaServicio = 0
  let sumaSistema = 0
  let esperaron = 0
  let inicios = 0
  let salidas = 0

  for (let i = 0; i < events.length;) {
    const tGrupo = events[i].t
    const dt = tGrupo - tAnterior
    areaN += n * dt
    areaQ += q * dt
    areaOcupados += ocupados * dt
    tiempoN[Math.min(n, 20)] += dt

    let j = i
    while (j < events.length && events[j].t === tGrupo) j++
    for (; i < j; i++) {
      const e = events[i]
      if (e.tipo === 'llegada') {
        n++
        if (ocupados === servidores) q++
      } else if (e.tipo === 'inicioServicio') {
        if (q > 0) q--
        ocupados++
        inicios++
        sumaEspera += e.espera
        sumaServicio += e.duracion
        if (e.espera > 1e-12) esperaron++
      } else {
        n--
        ocupados--
        salidas++
        sumaSistema += e.tiempoEnSistema
      }
    }
    tAnterior = tGrupo
  }

  const dtFinal = T - tAnterior
  areaN += n * dtFinal
  areaQ += q * dtFinal
  areaOcupados += ocupados * dtFinal
  tiempoN[Math.min(n, 20)] += dtFinal
  return {
    L: areaN / T,
    Lq: areaQ / T,
    rho: areaOcupados / (T * servidores),
    P0: tiempoN[0] / T,
    Wq: sumaEspera / inicios,
    W: sumaSistema / salidas,
    servicioMedio: sumaServicio / inicios,
    pEspera: esperaron / inicios,
    distribucionN: tiempoN.map((x) => x / T),
  }
}

describe('generador y núcleo de simulación', () => {
  it('repite eventos uno a uno con la misma semilla y cambia con otra', () => {
    const cfg = config('mg1', 0.7, { servicio: { tipo: 'lognormal', cv: 0.8 }, semilla: 77 })
    const a = crearSimulacion(cfg).avanzar(250)
    const b = crearSimulacion(cfg).avanzar(250)
    const c = crearSimulacion({ ...cfg, semilla: 78 }).avanzar(250)
    expect(a.length).toBeGreaterThan(0)
    expect(a).toEqual(b)
    expect(a).not.toEqual(c)
  })

  it('usa las mismas llegadas para igual semilla y λ, aunque cambie el modelo', () => {
    const cfg = { lambda: 0.25, mu: 0.3, semilla: 405 }
    const llegada = (modelo, extra = {}) => crearSimulacion({ ...cfg, modelo, ...extra })
      .avanzar(300)
      .filter((e) => e.tipo === 'llegada')
      .map((e) => e.t)
    const mm1 = llegada('mm1')
    expect(llegada('md1')).toEqual(mm1)
    expect(llegada('mms', { servidores: 4 })).toEqual(mm1)
    expect(llegada('mg1', { servicio: { tipo: 'bimodal', cv: 1.1 } })).toEqual(mm1)
  })

  it.each([
    ['mm1', 0.8, {}],
    ['mms', 0.75, { servidores: 3 }],
    ['md1', 0.9, {}],
    ['mg1', 0.65, { servicio: { tipo: 'gamma', cv: 0.8 } }],
  ])('conserva invariantes de eventos en %s', (modelo, rho, extra) => {
    const cfg = config(modelo, rho, extra)
    const sim = crearSimulacion({ ...cfg, semilla: 211 })
    const events = sim.avanzar(2_000)
    assertEventInvariants(events, cfg.servidores)
    const stats = sim.estadisticas()
    const snapshot = sim.instantanea()
    expect(stats.llegadas).toBe(stats.atendidos + stats.enSistema)
    expect(stats.enSistema).toBe(snapshot.enSistema)
    expect(stats.enCola).toBe(snapshot.enCola)
    expect(snapshot.cola.map((c) => c.id)).toEqual([...snapshot.cola.map((c) => c.id)].sort((a, b) => a - b))
  })

  it('recalcula instantánea y estadísticas cortas desde los eventos', () => {
    const sim = crearSimulacion({ modelo: 'mms', lambda: 0.34, mu: 0.28, servidores: 2, semilla: 919 })
    const events = sim.avanzar(90)
    const stats = sim.estadisticas()
    const snapshot = sim.instantanea()
    const manual = recomputarDesdeEventos(events, stats.t, 2)

    expect(events.length).toBeGreaterThan(0)
    expect(stats.llegadas).toBe(events.filter((e) => e.tipo === 'llegada').length)
    expect(stats.atendidos).toBe(events.filter((e) => e.tipo === 'salida').length)
    expect(stats.enSistema).toBe(snapshot.enSistema)
    // 1e-9 absorbe solo redondeo de coma flotante al sumar áreas por tiempos iguales.
    for (const key of ['L', 'Lq', 'rho', 'P0', 'Wq', 'W', 'servicioMedio', 'pEspera']) {
      assertAbs(stats[key], manual[key], 1e-9, key)
    }
    expect(stats.distribucionN).toHaveLength(21)
    for (let n = 0; n < 21; n++) assertAbs(stats.distribucionN[n], manual.distribucionN[n], 1e-9, 'distribucionN[' + n + ']')
  })

  it('avanzar(0) no cambia reloj, estado ni medidas', () => {
    const sim = crearSimulacion({ modelo: 'mm1', lambda: 0.3, mu: 0.25, semilla: 121 })
    sim.avanzar(50)
    const antes = { instantanea: sim.instantanea(), estadisticas: sim.estadisticas() }
    expect(sim.avanzar(0)).toEqual([])
    expect({ instantanea: sim.instantanea(), estadisticas: sim.estadisticas() }).toEqual(antes)
  })

  it('sinEventos conserva exactamente el mismo avance y estado', () => {
    const cfg = { modelo: 'mms', lambda: 0.45, mu: 0.2, servidores: 3, semilla: 142 }
    const a = crearSimulacion(cfg)
    const b = crearSimulacion(cfg)
    expect(a.avanzar(500, { sinEventos: true })).toEqual([])
    b.avanzar(500)
    expect(a.instantanea()).toEqual(b.instantanea())
    expect(a.estadisticas()).toEqual(b.estadisticas())
  })

  it('actualiza λ, μ y servicio sin perder clientes activos o en fila', () => {
    const sim = crearSimulacion({ modelo: 'mg1', lambda: 0.4, mu: 0.18, servicio: { tipo: 'gamma', cv: 0.7 }, semilla: 54 })
    sim.avanzar(100)
    const antes = sim.instantanea()
    expect(antes.enSistema).toBeGreaterThan(0)
    sim.actualizarConfig({ lambda: 0.12, mu: 0.25, servicio: { tipo: 'lognormal', cv: 0.9 } })
    const despues = sim.instantanea()
    expect(despues.enSistema).toBe(antes.enSistema)
    expect(despues.enCola).toBe(antes.enCola)
    expect(despues.cola).toEqual(antes.cola)
    expect(despues.servidores.map((s) => [s.cliente, s.tFin])).toEqual(antes.servidores.map((s) => [s.cliente, s.tFin]))
    expect(sim.config).toMatchObject({ lambda: 0.12, mu: 0.25, servicio: { tipo: 'lognormal', cv: 0.9 } })
  })

  it('rechaza cambiar modelo o servidores en caliente', () => {
    const sim = crearSimulacion({ modelo: 'mms', lambda: 0.5, mu: 0.2, servidores: 2, semilla: 88 })
    sim.avanzar(100)
    const antes = sim.instantanea()
    expect(() => sim.actualizarConfig({ modelo: 'mm1' })).toThrow(/crear otra simulación/)
    expect(() => sim.actualizarConfig({ servidores: 3 })).toThrow(/crear otra simulación/)
    expect(sim.instantanea()).toEqual(antes)
  })

  it('reiniciarEstadisticas conserva clientes y reiniciar reproduce desde minuto cero', () => {
    const cfg = { modelo: 'mm1', lambda: 0.45, mu: 0.2, semilla: 23 }
    const sim = crearSimulacion(cfg)
    sim.avanzar(100)
    const estado = sim.instantanea()
    expect(estado.enSistema).toBeGreaterThan(0)
    sim.reiniciarEstadisticas()
    expect(sim.instantanea()).toEqual(estado)
    expect(sim.estadisticas()).toMatchObject({ t: 0, llegadas: 0, atendidos: 0 })

    sim.reiniciar()
    expect(sim.instantanea().t).toBe(0)
    expect(sim.instantanea().enSistema).toBe(0)
    expect(sim.avanzar(150)).toEqual(crearSimulacion(cfg).avanzar(150))
  })

  it('normaliza entradas raras y rechaza modelos inexistentes', () => {
    expect(normalizarConfig({ modelo: 'mm1', lambda: -2, mu: Number.NaN, semilla: Infinity })).toMatchObject({
      modelo: 'mm1', lambda: 10 / 60, mu: 12 / 60, semilla: 2026,
    })
    // Un valor negativo cae al valor por defecto de M/M/s antes de acotar el rango.
    expect(normalizarConfig({ modelo: 'mms', servidores: -8 }).servidores).toBe(3)
    expect(normalizarConfig({ modelo: 'mms', servidores: 200 }).servidores).toBe(50)
    // Tipo desconocido usa el tipo predeterminado y conserva un cv numérico válido.
    expect(normalizarConfig({ modelo: 'mg1', servicio: { tipo: 'desconocido', cv: 1 } }).servicio).toEqual({ tipo: 'gamma', cv: 1 })
    expect(() => normalizarConfig({ modelo: 'inexistente' })).toThrow(/desconocido/)
    expect(() => crearDistribucion({ tipo: 'desconocido', media: 5, cv: 0 }, crearRng(1))).toThrow(/desconocida/)
  })
})

describe('distribuciones de servicio', () => {
  it.each([
    ['exponencial', 1],
    ['constante', 0],
    ['gamma', 0.6],
    ['uniforme', 0.5],
    ['lognormal', 0.6],
    ['bimodal', 1.1],
  ])('mantiene media, cv y tiempos no negativos: %s', (tipo, cv) => {
    const media = 5
    const dist = crearDistribucion({ tipo, media, cv }, crearRng(991, 1))
    const n = 60_000
    let suma = 0
    let sumaCuadrados = 0
    let minimo = Infinity
    for (let i = 0; i < n; i++) {
      const x = dist.muestrear()
      expect(Number.isFinite(x)).toBe(true)
      minimo = Math.min(minimo, x)
      suma += x
      sumaCuadrados += x * x
    }
    expect(minimo).toBeGreaterThanOrEqual(0)
    if (dist.cv === 0) {
      expect(suma / n).toBe(media)
      expect(dist.cv).toBe(0)
    } else {
      const mediaMuestral = suma / n
      const cvMuestral = Math.sqrt(sumaCuadrados / n - mediaMuestral ** 2) / mediaMuestral
      // 2 % cubre el error Monte Carlo esperado para 60.000 muestras y deja
      // margen a las colas de exponencial, log-normal y bimodal.
      assertRel(mediaMuestral, media, 0.02, tipo + ': media')
      assertRel(cvMuestral, dist.cv, 0.02, tipo + ': cv')
    }
  })

  it('acota cvEfectivo a cada distribución y preserva extremos', () => {
    expect(cvEfectivo('gamma', -1)).toBe(0)
    expect(cvEfectivo('gamma', 9)).toBe(2)
    expect(cvEfectivo('uniforme', 9)).toBe(0.57)
    expect(cvEfectivo('bimodal', 9)).toBe(1.9)
    expect(cvEfectivo('exponencial', 0.2)).toBe(1)
    expect(cvEfectivo('constante', 1.2)).toBe(0)
    expect(BIMODAL_P_RAPIDO).toBe(0.8)
  })
})

describe('teoría, relaciones y convergencia', () => {
  it('coincide con valores de libro para M/M/1 y M/G/1', () => {
    const mm1 = calcularTeoria({ modelo: 'mm1', lambda: 10 / 60, mu: 12 / 60 })
    // Redondeo de λ y μ en clientes/hora; valores de libro: ρ=.833, Lq=4.167, Wq=25 min.
    assertAbs(mm1.rho, 0.8333333333, 1e-9, 'M/M/1 rho libro')
    assertAbs(mm1.Lq, 4.1666666667, 1e-9, 'M/M/1 Lq libro')
    assertAbs(mm1.Wq, 25, 1e-9, 'M/M/1 Wq libro')

    const mg1 = calcularTeoria({ modelo: 'mg1', lambda: 10 / 60, mu: 12 / 60, servicio: { tipo: 'gamma', cv: 3 / 5 } })
    // σ=3 y E[S]=5 min implica cv=.6; tolerancia solo cubre redondeo decimal.
    assertAbs(mg1.rho, 5 / 6, 1e-12, 'M/G/1 rho libro')
    assertAbs(mg1.Lq, 2.8333333333, 1e-9, 'M/G/1 Lq libro')
    assertAbs(mg1.Wq, 17, 1e-9, 'M/G/1 Wq libro')
    assertAbs(mg1.W, 22, 1e-9, 'M/G/1 W libro')
    assertAbs(mg1.L, 3.6666666667, 1e-9, 'M/G/1 L libro')
  })

  it('coincide con un M/M/s resuelto a mano mediante Erlang C', () => {
    const theory = calcularTeoria({ modelo: 'mms', lambda: 12 / 60, mu: 10 / 60, servidores: 2 })
    // a=1,2; ρ=.6; P0=.25; C=.45; cifras exactas de Erlang C redondeadas.
    assertAbs(theory.rho, 0.6, 1e-12, 'M/M/s rho Erlang C')
    assertAbs(theory.P0, 0.25, 1e-12, 'M/M/s P0 Erlang C')
    assertAbs(theory.pEspera, 0.45, 1e-12, 'M/M/s C Erlang C')
    assertAbs(theory.Lq, 0.675, 1e-12, 'M/M/s Lq Erlang C')
    assertAbs(theory.Wq, 3.375, 1e-12, 'M/M/s Wq Erlang C')
    assertAbs(theory.W, 9.375, 1e-12, 'M/M/s W Erlang C')
    assertAbs(theory.L, 1.875, 1e-12, 'M/M/s L Erlang C')
  })

  it('respeta relaciones M/D/1, M/M/1 y M/G/1', () => {
    for (const rho of [0.3, 0.5, 0.8, 0.9]) {
      const mm1 = calcularTeoria(config('mm1', rho))
      const md1 = calcularTeoria(config('md1', rho))
      // Pollaczek–Khinchine con cv=0 reduce Lq exactamente a la mitad de cv=1.
      assertAbs(md1.Lq, mm1.Lq / 2, 1e-12, 'M/D/1 a ρ=' + rho)
      const mgExp = calcularTeoria(config('mg1', rho, { servicio: { tipo: 'gamma', cv: 1 } }))
      const mgConst = calcularTeoria(config('mg1', rho, { servicio: { tipo: 'gamma', cv: 0 } }))
      assertAbs(mgExp.Lq, mm1.Lq, 1e-12, 'M/G/1 cv=1 a ρ=' + rho)
      assertAbs(mgConst.Lq, md1.Lq, 1e-12, 'M/G/1 cv=0 a ρ=' + rho)
    }
  })

  it('Pn truncado suma casi 1 a baja carga y coincide con distribucionN observada', () => {
    const cases = [
      { modelo: 'mm1', lambda: 0.3, mu: 1, servidores: 1, semilla: 701 },
      { modelo: 'mms', lambda: 0.12, mu: 0.2, servidores: 2, semilla: 702 },
    ]
    for (const cfg of cases) {
      const theory = calcularTeoria(cfg)
      expect(theory.Pn).toHaveLength(21)
      // Pn solo contiene n=0…20; con ρ=.3 la masa omitida después de 20 es < 1e-10.
      assertAbs(theory.Pn.reduce((a, b) => a + b, 0), 1, 1e-9, cfg.modelo + ': suma Pn')
      const stats = sampleWindow(cfg, 80_000, cfg.semilla)
      // 1 % absoluto cubre ruido temporal con unas 80.000 llegadas y compara
      // la última celda agrupada «20 o más» contra toda la cola teórica.
      for (let n = 0; n < 20; n++) assertAbs(stats.distribucionN[n], theory.Pn[n], 0.01, cfg.modelo + ': P(' + n + ')')
      const colaTeorica = 1 - theory.Pn.slice(0, 20).reduce((a, b) => a + b, 0)
      assertAbs(stats.distribucionN[20], colaTeorica, 0.01, cfg.modelo + ': P(N≥20)')
      assertAbs(stats.distribucionN.reduce((a, b) => a + b, 0), 1, 1e-10, cfg.modelo + ': suma observada')
    }
  })

  it('converge a teoría en cargas, servidores y distribuciones fijadas', () => {
    const casos = []
    for (const rho of [0.3, 0.5, 0.8, 0.9]) casos.push(config('mm1', rho), config('md1', rho))
    for (const servidores of [2, 3, 5]) casos.push(config('mms', 0.72, { servidores }))
    const cvs = { gamma: [0.3, 0.9], uniforme: [0.3, 0.55], lognormal: [0.3, 0.9], bimodal: [0.3, 0.9] }
    for (const [tipo, valores] of Object.entries(cvs)) {
      for (const cv of valores) casos.push(config('mg1', 0.62, { servicio: { tipo, cv } }))
    }

    const semillas = [1337, 2601]
    const medidas = ['rho', 'P0', 'Lq', 'L', 'Wq', 'W', 'pEspera']
    for (const [indice, cfg] of casos.entries()) {
      const theory = calcularTeoria(cfg)
      const muestras = semillas.map((semilla) => sampleWindow(cfg, 30_000, semilla))
      for (const medida of medidas) {
        const observado = muestras.reduce((suma, m) => suma + m[medida], 0) / muestras.length
        if (['rho', 'P0', 'pEspera'].includes(medida)) {
          // 2 puntos porcentuales cubren ruido Monte Carlo en proporciones con
          // unas 60.000 llegadas entre dos semillas.
          assertAbs(observado, theory[medida], 0.02, 'caso ' + (indice + 1) + ' ' + cfg.modelo + ' ' + medida)
        } else {
          // 18 % relativo cubre esperas ruidosas (ρ=.9) y log-normal sin ocultar
          // errores de fórmula o motor; más clientes y semillas reducen el ruido.
          assertRel(observado, theory[medida], 0.18, 'caso ' + (indice + 1) + ' ' + cfg.modelo + ' ' + medida)
        }
      }
    }
  }, 55_000)

  it('marca inestable ρ ≥ 1 y observa crecimiento de fila', () => {
    const igual = calcularTeoria({ modelo: 'mm1', lambda: 0.2, mu: 0.2 })
    expect(igual.estable).toBe(false)
    expect(igual.Lq).toBe(Infinity)
    const sobrecargada = crearSimulacion({ modelo: 'mm1', lambda: 0.4, mu: 0.2, semilla: 300 })
    sobrecargada.avanzar(1_000, { sinEventos: true })
    expect(sobrecargada.estadisticas().enCola).toBeGreaterThan(100)
  })

  it('cumple ley de Little en una ventana simulada larga', () => {
    const cfg = config('mm1', 0.7, { semilla: 829 })
    const stats = sampleWindow(cfg, 150_000, cfg.semilla)
    const lambdaObservada = stats.llegadas / stats.t
    // 8 % tolera censura de clientes al comienzo y fin de ventana finita; cae al alargarla.
    assertRel(stats.L, lambdaObservada * stats.W, 0.08, 'Little L = λW')
  })
})
