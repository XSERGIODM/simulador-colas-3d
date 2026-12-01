/** Colocar los rótulos por su tamaño real, conservando una separación mínima. */
export function colocarRotulos(rotulos, viewport, firma) {
  const limite = { izquierda: viewport.x + 5, derecha: viewport.x + viewport.ancho - 5, arriba: viewport.y + 5, abajo: viewport.y + viewport.alto - 5 }
  const ocupados = []
  const visibles = []
  for (const r of rotulos) {
    const el = r.elemento
    if (!r.visible || el.hidden) { el.style.visibility = 'hidden'; continue }
    const clave = `${firma}|${el.className}|${el.textContent}`
    if (r.medida?.clave !== clave) r.medida = { clave, ancho: el.offsetWidth, alto: el.offsetHeight }
    const { ancho, alto } = r.medida
    if (!ancho || !alto) continue
    const prioridad = el.classList.contains('colas-titulo') ? 100 : el.dataset.servidor !== undefined ? 95
      : el.classList.contains('colas-contador') ? 94 : el.classList.contains('colas-dato') ? 90
        : el.classList.contains('colas-zona') ? 85 : 10
    visibles.push({ r, ancho, alto, prioridad })
  }
  visibles.sort((a, b) => b.prioridad - a.prioridad)
  for (const { r, ancho, alto, prioridad } of visibles) {
    const x0 = Math.max(limite.izquierda + ancho / 2, Math.min(limite.derecha - ancho / 2, r.x))
    const y0 = Math.max(limite.arriba + alto / 2, Math.min(limite.abajo - alto / 2, r.y))
    const candidatos = []
    const agregar = (x, y) => {
      const caja = { izquierda: x - ancho / 2, derecha: x + ancho / 2, arriba: y - alto / 2, abajo: y + alto / 2 }
      if (caja.izquierda < limite.izquierda || caja.derecha > limite.derecha || caja.arriba < limite.arriba || caja.abajo > limite.abajo) return
      if (ocupados.some((c) => caja.izquierda < c.derecha + 4 && caja.derecha > c.izquierda - 4 && caja.arriba < c.abajo + 4 && caja.abajo > c.arriba - 4)) return
      candidatos.push({ x, y, caja, distancia: (x - r.x) ** 2 + (y - r.y) ** 2 })
    }
    // Primero el ancla y sus vecinos. La búsqueda completa solo hace falta si no caben.
    for (const dx of [0, -1, 1, -2, 2]) for (const dy of [0, -1, 1, -2, 2]) agregar(x0 + dx * (ancho + 6), y0 + dy * (alto + 6))
    if (!candidatos.length && prioridad > 10) {
      for (let y = limite.arriba + alto / 2; y <= limite.abajo - alto / 2; y += alto + 6)
        for (let x = limite.izquierda + ancho / 2; x <= limite.derecha - ancho / 2; x += Math.min(ancho + 6, 50)) agregar(x, y)
    }
    candidatos.sort((a, b) => a.distancia - b.distancia)
    const destino = candidatos[0]
    const visible = destino && (prioridad > 10 || destino.distancia < 90 ** 2)
    r.elemento.style.visibility = visible ? '' : 'hidden'
    if (!visible) continue
    ocupados.push(destino.caja)
    r.elemento.style.transform = `translate(-50%,-50%) translate(${destino.x}px,${destino.y}px)`
  }
}
