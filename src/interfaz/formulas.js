import { numero as n } from './graficas.js'

/** Solo sustituye entradas y resultados del motor; no vuelve a calcular teoría. */
export function formulas(estacion, modelo) {
  const {config:c,teoria:t}=estacion, l=n(c.lambda,4), u=n(c.mu,4), r=n(t.rho,3), a=n(t.cargaOfrecida,3), s=c.servidores
  const pasos=[['1. Pon las unidades de acuerdo',`λ = ${n(c.lambda*60)} clientes/h = ${l} clientes/min. μ = ${n(c.mu*60)} clientes/h = ${u} clientes/min. E[S] = 1/μ = ${n(t.esperanzaServicio)} min.`],
    ['2. ¿Qué fracción de la capacidad llega?',`ρ = λ/(s·μ) = ${n(c.lambda*60)}/(${s}·${n(c.mu*60)}) = ${r}. Solo hay equilibrio si ρ < 1.`]]
  if(!t.estable) pasos.push(['Sin estado estable','Llegan tantos clientes como se pueden atender, o más. No existe un promedio teórico de equilibrio para la fila ni la espera.'])
  else {
    if(modelo.id==='mm1') pasos.push(['3. Fila con servicio exponencial',`Lq = ρ²/(1 − ρ) = ${r}²/(1 − ${r}) = ${n(t.Lq)} clientes. L = ρ/(1 − ρ) = ${n(t.L)} clientes.`],['4. Tiempo y probabilidades',`Wq = ρ/(μ − λ) = ${r}/(${u} − ${l}) = ${n(t.Wq)} min. W = 1/(μ − λ) = ${n(t.W)} min. P0 = 1 − ρ = ${n(t.P0)}. P(esperar) = ρ = ${n(t.pEspera)}.`])
    if(modelo.id==='mms') pasos.push(['3. Carga ofrecida y sistema vacío',`a = λ/μ = ${l}/${u} = ${a}. ρ = a/s = ${a}/${s} = ${r}. P0 = [Σ(n = 0…${s-1}) ${a}ⁿ/n! + ${a}^${s}/(${s}!·(1 − ${r}))]⁻¹ = ${n(t.P0,4)}.`],['4. Erlang C: ¿hay que esperar?',`C = aˢ·P0/[s!·(1 − ρ)] = ${a}^${s}·${n(t.P0,4)}/[${s}!·(1 − ${r})] = ${n(t.pEspera,4)}. Lq = P0·aˢ·ρ/[s!·(1 − ρ)²] = ${n(t.P0,4)}·${a}^${s}·${r}/[${s}!·(1 − ${r})²] = ${n(t.Lq)} clientes.`])
    if(modelo.id==='md1') pasos.push(['3. Servicio siempre igual',`Lq = ρ²/[2(1 − ρ)] = ${r}²/[2(1 − ${r})] = ${n(t.Lq)} clientes. Es exactamente la mitad de la fila teórica de M/M/1 con la misma ocupación.`])
    if(modelo.id==='mg1') pasos.push(['3. Mide la variabilidad',`σ = cv·E[S] = ${n(t.cv)}·${n(t.esperanzaServicio)} = ${n(t.cv*t.esperanzaServicio)} min. cv = σ·μ = ${n(t.cv)}.`],['4. Pollaczek–Khinchine',`Lq = (λ²σ² + ρ²)/[2(1 − ρ)] = ρ²(1 + cv²)/[2(1 − ρ)] = ${r}²·(1 + ${n(t.cv)}²)/[2(1 − ${r})] = ${n(t.Lq)} clientes. La media y la variabilidad determinan esta fila media; la forma exacta no.`],['Casos especiales','cv = 0: M/D/1. cv = 1: mismos promedios de fila y espera que M/M/1; solo es servicio exponencial si la forma elegida lo es (Gamma con cv = 1).'])
    pasos.push(['Ley de Little: de personas a minutos',`Wq = Lq/λ = ${n(t.Lq)}/${l} = ${n(t.Wq)} min. W = Wq + 1/μ = ${n(t.Wq)} + ${n(t.esperanzaServicio)} = ${n(t.W)} min. L = λ·W = ${l}·${n(t.W)} = ${n(t.L)} clientes. También L = Lq + λ/μ y Lq = λ·Wq.`])
    if(modelo.id==='md1'||modelo.id==='mg1')pasos.push(['Probabilidades',`P0 = 1 − ρ = 1 − ${r} = ${n(t.P0)}. P(esperar) = ρ = ${n(t.pEspera)}.`])
  }
  return `<p class="q-nota">${modelo.kendall} · operaciones con tasas por minuto. Los resultados usan toda la precisión del motor; aquí se redondean.</p><ol class="q-formulas">${pasos.map(([titulo,texto])=>`<li><h3>${titulo}</h3><p>${texto}</p></li>`).join('')}</ol>`
}
