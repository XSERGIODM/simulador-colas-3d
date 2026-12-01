// Gráficas SVG sin dependencias. Los datos observados nunca consumen el RNG del motor.
export const numero = (valor, decimales = 2) => Number.isFinite(valor)
  ? new Intl.NumberFormat('es-CO', { maximumFractionDigits: decimales, minimumFractionDigits: decimales }).format(valor)
  : 'Sin equilibrio'
export const escapar = (texto) => String(texto).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const W = 360, H = 174, X = 43, Y = 17, CW = 300, CH = 117
function marco(titulo, xUnidad, yUnidad, maxX, maxY, contenido) {
  return `<svg class="q-grafica" viewBox="0 0 ${W} ${H}" role="img" aria-label="${escapar(titulo)}"><title>${escapar(titulo)}</title>
    ${[0,.5,1].map(f => `<path class="q-rejilla" d="M${X},${Y+CH*(1-f)}h${CW}"/><text x="${X-5}" y="${Y+CH*(1-f)+4}" text-anchor="end">${numero(maxY*f,maxY>10?0:1)}</text>`).join('')}
    <text x="${X}" y="11">${escapar(yUnidad)}</text><text x="${X}" y="151">0</text><text x="${X+CW}" y="151" text-anchor="end">${numero(maxX,maxX>10?0:1)}</text><text x="${X+CW/2}" y="169" text-anchor="middle">${escapar(xUnidad)}</text>${contenido}</svg>`
}
export function serie(puntos, campo, teorico, titulo, unidad) {
  const datos = puntos.filter(p => Number.isFinite(p[campo]))
  if (!datos.length) return '<p class="q-vacio">Reproduce la simulación para empezar a dibujar.</p>'
  const maxX = Math.max(1, ...datos.map(p=>p.t)), maxY = Math.max(1, Number.isFinite(teorico)?teorico*1.2:0, ...datos.map(p=>p[campo]*1.1))
  const y = n=>Y+CH*(1-n/maxY)
  const linea = datos.map((p,i)=>`${i?'L':'M'}${X+p.t/maxX*CW},${y(p[campo])}`).join(' ')
  return marco(titulo,'Tiempo simulado (minutos)',unidad,maxX,maxY,
    `<path class="q-observado" d="${linea}"/><text class="q-etiqueta" x="${X+4}" y="${Y+CH-7}">Simulado · continuo</text>`+
    (Number.isFinite(teorico)?`<path class="q-teoria" d="M${X},${y(teorico)}h${CW}"/><text class="q-etiqueta" x="${X+CW-2}" y="${Math.max(Y+11,y(teorico)-5)}" text-anchor="end">Teoría ${numero(teorico)}</text>`:''))
}
export function histograma(muestras, titulo) {
  const datos = muestras.filter(n=>Number.isFinite(n)&&n>=0)
  if (!datos.length) return '<p class="q-vacio">Aún no hay eventos registrados. Los saltos de 8 h no generan muestras.</p>'
  const maxX=Math.max(1,...datos), bins=Array(16).fill(0)
  for(const v of datos) bins[Math.min(15,Math.floor(v/maxX*16))]++
  const maxY=Math.max(1,...bins)
  return marco(titulo,'Duración (minutos)','Muestras',maxX,maxY,bins.map((n,i)=>`<rect class="q-barra" x="${X+i*CW/16+1}" y="${Y+CH*(1-n/maxY)}" width="${CW/16-2}" height="${CH*n/maxY}"><title>${numero(i*maxX/16)}–${numero((i+1)*maxX/16)} min: ${n} muestras</title></rect>`).join(''))
}
export function distribucion(observada, teorica) {
  // La última celda observada agrupa 20 o más; Pn[20] significa exactamente 20.
  // Comparar únicamente las celdas individuales comunes evita mezclar ambas.
  const n=Math.min(teorica.length,observada.length)-1, maxY=Math.max(.05,...teorica.slice(0,n),...observada.slice(0,n)), ancho=CW/n
  return marco('Cuántos clientes suele haber: observación y teoría','Clientes en el sistema (n)','Probabilidad',n-1,maxY,
    teorica.slice(0,n).map((p,i)=>`<rect class="q-barra" x="${X+i*ancho+1}" y="${Y+CH*(1-(observada[i]||0)/maxY)}" width="${Math.max(1,ancho-3)}" height="${CH*(observada[i]||0)/maxY}"/><path class="q-teoria" d="M${X+i*ancho},${Y+CH*(1-p/maxY)}h${ancho}"/>`).join('')+
    `<text class="q-etiqueta" x="${X+4}" y="28">Barras: observado · guiones: teoría</text>`)
}
export function comparacion(estaciones, modelos, campo) {
  const validos=estaciones.flatMap(e=>[e.estadisticas[campo],e.teoria.estable?e.teoria[campo]:0]).filter(Number.isFinite)
  const max=Math.max(1,...validos), unidad=campo==='Wq'?'min':'clientes'
  return `<div class="q-comparacion">${estaciones.map(e=>{
    const m=modelos.find(m=>m.id===e.id), t=e.teoria
    return `<div class="q-compara-fila" style="--modelo:${m.color}"><b>${m.kendall}</b><div><span class="q-barra-compara" style="width:${Math.max(1,100*e.estadisticas[campo]/max)}%"></span><small>Simulado ${numero(e.estadisticas[campo])} ${unidad}</small><span class="q-meta-compara" style="width:${t.estable?100*t[campo]/max:0}%"></span><small>Teoría ${t.estable?numero(t[campo])+' '+unidad:'sin equilibrio'}</small></div></div>`
  }).join('')}</div>`
}
