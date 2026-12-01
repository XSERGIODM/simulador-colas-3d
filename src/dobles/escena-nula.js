/**
 * Escena de reemplazo: cumple el contrato de `crearMundo` dibujando texto.
 * Sirve para desarrollar la interfaz sin depender de la escena 3D
 * (se activa con `?escena=nula` en la URL).
 */
export function crearMundo(contenedor) {
  const pre = document.createElement('pre')
  pre.style.cssText =
    'position:absolute;inset:0;margin:0;padding:16px;font:13px/1.5 ui-monospace,Consolas,monospace;color:#1d3345;background:#eaf1f6;overflow:auto;white-space:pre-wrap'
  contenedor.appendChild(pre)

  let definiciones = []
  const instantaneas = new Map()
  let zona = null
  let foco = null
  let margen = { arriba: 0, derecha: 0, abajo: 0, izquierda: 0 }

  function texto() {
    const bloques = definiciones.map((d) => {
      const i = instantaneas.get(d.id)
      if (!i) return `${d.kendall} · ${d.titulo}\n  (sin datos todavía)`
      const fila = '●'.repeat(Math.min(i.enCola, 60)) + (i.enCola > 60 ? ` +${i.enCola - 60}` : '')
      const servidores = i.servidores
        .map((s) => (s.ocupado ? `[#${s.cliente} ${Math.round((100 * (i.t - s.tInicio)) / (s.tFin - s.tInicio))} %]` : '[libre]'))
        .join(' ')
      return `${d.kendall} · ${d.titulo}\n  minuto ${i.t.toFixed(1)}\n  fila (${i.enCola}): ${fila}\n  servidores: ${servidores}`
    })
    return `[Escena de reemplazo · la escena 3D real va en src/escena/index.js]\n\n${bloques.join('\n\n')}\n\nzona resaltada: ${zona ?? 'ninguna'} · foco: ${foco ?? 'todas'}`
  }

  return {
    definirEstaciones(lista) {
      definiciones = lista
      for (const id of [...instantaneas.keys()]) if (!lista.some((d) => d.id === id)) instantaneas.delete(id)
    },
    sincronizar(id, instantanea) {
      instantaneas.set(id, instantanea)
    },
    reiniciarEstacion(id) {
      instantaneas.delete(id)
    },
    cuadro() {
      pre.style.padding = `${margen.arriba + 16}px ${margen.derecha + 16}px ${margen.abajo + 16}px ${margen.izquierda + 16}px`
      pre.textContent = texto()
    },
    enfocar(id) {
      foco = id
    },
    resaltar(z) {
      zona = z
    },
    alSeleccionar() {},
    margenes(m) {
      margen = { ...margen, ...m }
    },
    tema() {},
    redimensionar() {},
    destruir() {
      pre.remove()
    },
  }
}
