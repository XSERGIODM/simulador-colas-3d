import { mkdir, writeFile } from 'node:fs/promises'
import { calcularTeoria, crearSimulacion } from '../src/nucleo/index.js'

const COMANDO = 'npm run validar'
const SEMILLAS = [17, 2026, 9103]
const OBJETIVO_LLEGADAS_POR_SEMILLA = 300_000
const LLEGADAS_CALENTAMIENTO = 4_000
const MU = 0.2 // E[S] = 5 minutos para todos los casos.
const METRICAS = [
  { clave: 'rho', titulo: 'ρ', unidad: 'fracción de ocupación' },
  { clave: 'P0', titulo: 'P₀', unidad: 'probabilidad' },
  { clave: 'Lq', titulo: 'Lq', unidad: 'clientes' },
  { clave: 'L', titulo: 'L', unidad: 'clientes' },
  { clave: 'Wq', titulo: 'Wq', unidad: 'minutos' },
  { clave: 'W', titulo: 'W', unidad: 'minutos' },
  { clave: 'pEspera', titulo: 'P(esperar)', unidad: 'probabilidad' },
]

function escenario(modelo, nombre, rho, opciones = {}) {
  const servidores = opciones.servidores ?? 1
  return {
    nombre,
    config: {
      modelo,
      lambda: rho * MU * servidores,
      mu: MU,
      servidores,
      servicio: opciones.servicio ?? { tipo: 'gamma', cv: 0.6 },
    },
  }
}

function crearEscenarios() {
  const escenarios = []
  for (const rho of [0.3, 0.5, 0.8, 0.9]) {
    escenarios.push(escenario('mm1', 'M/M/1; ρ=' + rho, rho))
    escenarios.push(escenario('md1', 'M/D/1; ρ=' + rho, rho, { servicio: { tipo: 'constante', cv: 0 } }))
  }

  for (const servidores of [2, 3, 5]) {
    escenarios.push(escenario('mms', 'M/M/s; s=' + servidores + '; ρ=0.72', 0.72, { servidores }))
  }

  const cvs = {
    gamma: [0.3, 0.9],
    uniforme: [0.3, 0.55],
    lognormal: [0.3, 0.9],
    bimodal: [0.3, 0.9],
  }
  for (const [tipo, valores] of Object.entries(cvs)) {
    for (const cv of valores) {
      escenarios.push(escenario('mg1', 'M/G/1; ' + tipo + '; cv=' + cv + '; ρ=0.62', 0.62, {
        servicio: { tipo, cv },
      }))
    }
  }
  return escenarios
}

function simularVentana(config, semilla) {
  const sim = crearSimulacion({ ...config, semilla })
  sim.avanzar(LLEGADAS_CALENTAMIENTO / config.lambda, { sinEventos: true })
  sim.reiniciarEstadisticas()

  let stats = sim.estadisticas()
  let intentos = 0
  while (stats.llegadas < OBJETIVO_LLEGADAS_POR_SEMILLA) {
    const faltantes = OBJETIVO_LLEGADAS_POR_SEMILLA - stats.llegadas
    // 8 % sobre la esperanza deja más de 10 desviaciones típicas de margen
    // para no terminar antes del objetivo por azar Poisson.
    const dt = (faltantes * 1.08) / config.lambda
    sim.avanzar(dt, { sinEventos: true })
    stats = sim.estadisticas()
    if (++intentos > 4) throw new Error('No se alcanzó el objetivo de llegadas; revise lambda y la semilla.')
  }
  return {
    llegadas: stats.llegadas,
    atendidos: stats.atendidos,
    enSistema: stats.enSistema,
    minutosObservados: stats.t,
    medidas: Object.fromEntries(METRICAS.map(({ clave }) => [clave, stats[clave]])),
  }
}

function resumirCaso(caso) {
  const teoria = calcularTeoria(caso.config)
  if (!teoria.estable) throw new Error('Caso de validación inestable: ' + caso.nombre)
  const corridas = SEMILLAS.map((semilla) => ({ semilla, ...simularVentana(caso.config, semilla) }))
  const simuladas = Object.fromEntries(METRICAS.map(({ clave }) => {
    const promedio = corridas.reduce((suma, corrida) => suma + corrida.medidas[clave], 0) / corridas.length
    const valorTeorico = teoria[clave]
    const errorRelativoPct = Math.abs(promedio - valorTeorico) / Math.max(Math.abs(valorTeorico), 1e-12) * 100
    return [clave, { simulado: promedio, teorico: valorTeorico, errorRelativoPct }]
  }))

  return {
    nombre: caso.nombre,
    config: caso.config,
    clientesObjetivoPorSemilla: OBJETIVO_LLEGADAS_POR_SEMILLA,
    clientesLlegados: corridas.reduce((suma, corrida) => suma + corrida.llegadas, 0),
    semillas: corridas,
    mediciones: simuladas,
  }
}

function numero(valor) {
  return Number.isFinite(valor) ? valor.toFixed(6) : String(valor)
}

function crearMarkdown(datos) {
  const lineas = [
    '# Validación del núcleo de simulación',
    '',
    'Generado: ' + datos.generadoEn,
    'Comando: ' + datos.comando,
    'Casos: ' + datos.casos.length + '; semillas por caso: ' + datos.semillas.join(', ') + '.',
    'Objetivo: ' + datos.clientesObjetivoPorSemilla.toLocaleString('es-CO') + ' llegadas por semilla, con calentamiento descartado.',
    'El motor corre con sinEventos para no conservar millones de eventos en memoria. Los errores se calculan sobre el promedio de las semillas.',
    '',
  ]

  for (const metrica of METRICAS) {
    lineas.push('## ' + metrica.titulo + ' (' + metrica.unidad + ')')
    lineas.push('')
    lineas.push('| Caso | Llegadas simuladas | Simulado | Teórico | Error relativo |')
    lineas.push('|---|---:|---:|---:|---:|')
    for (const caso of datos.casos) {
      const medicion = caso.mediciones[metrica.clave]
      lineas.push(
        '| ' + caso.nombre +
        ' | ' + caso.clientesLlegados.toLocaleString('es-CO') +
        ' | ' + numero(medicion.simulado) +
        ' | ' + numero(medicion.teorico) +
        ' | ' + numero(medicion.errorRelativoPct) + ' % |',
      )
    }
    lineas.push('')
  }
  return lineas.join('\n') + '\n'
}

const datos = {
  generadoEn: new Date().toISOString(),
  comando: COMANDO,
  semillas: SEMILLAS,
  clientesObjetivoPorSemilla: OBJETIVO_LLEGADAS_POR_SEMILLA,
  calentamientoLlegadas: LLEGADAS_CALENTAMIENTO,
  casos: crearEscenarios().map(resumirCaso),
}

await mkdir('docs', { recursive: true })
await writeFile('docs/validacion.json', JSON.stringify(datos, null, 2) + '\n', 'utf8')
await writeFile('docs/validacion.md', crearMarkdown(datos), 'utf8')

const maxError = Math.max(...datos.casos.flatMap((caso) =>
  METRICAS.map(({ clave }) => caso.mediciones[clave].errorRelativoPct),
))
console.log('Validación terminada: ' + datos.casos.length + ' casos, ' + SEMILLAS.length + ' semillas por caso.')
console.log('Llegadas objetivo: ' + OBJETIVO_LLEGADAS_POR_SEMILLA.toLocaleString('es-CO') + ' por semilla; simulación con sinEventos.')
console.log('Mayor error relativo observado: ' + numero(maxError) + ' %')
console.log('Generados docs/validacion.json y docs/validacion.md')
