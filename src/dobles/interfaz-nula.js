/**
 * Interfaz de reemplazo: cumple el contrato de `crearInterfaz` con una barra
 * mínima de botones. Sirve para desarrollar la escena 3D sin depender de la
 * interfaz real (se activa con `?interfaz=nula` en la URL).
 */
export function crearInterfaz(raiz, { modelos, velocidades, acciones }) {
  const barra = document.createElement('div')
  barra.style.cssText =
    'position:absolute;left:8px;top:8px;right:8px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;pointer-events:auto;font:13px system-ui,sans-serif;background:rgba(255,255,255,.9);color:#123;padding:8px;border-radius:10px;box-shadow:0 2px 10px rgba(0,0,0,.15)'
  const datos = document.createElement('div')
  datos.style.cssText =
    'position:absolute;left:8px;bottom:8px;pointer-events:none;font:12px/1.5 ui-monospace,Consolas,monospace;background:rgba(255,255,255,.9);color:#123;padding:8px;border-radius:10px;white-space:pre'
  raiz.append(barra, datos)

  const boton = (texto, alPulsar) => {
    const b = document.createElement('button')
    b.textContent = texto
    b.style.cssText = 'font:inherit;padding:6px 10px;border-radius:8px;border:1px solid #9ab;background:#fff;cursor:pointer'
    b.addEventListener('click', alPulsar)
    barra.appendChild(b)
    return b
  }

  for (const m of modelos) boton(m.kendall, () => acciones.cambiarModelo(m.id))
  boton('Comparar los 4', () => acciones.cambiarModo('comparar'))
  const pausa = boton('Pausa', () => acciones.alternarReproduccion())
  for (const v of velocidades) boton(`${v}×`, () => acciones.cambiarVelocidad(v))
  boton('Reiniciar', () => acciones.reiniciar())
  boton('+8 h', () => acciones.avanzarRapido(480))
  boton('λ +', () => acciones.cambiarParametros({ lambda: ultimo.parametros.lambda * 1.2 }))
  boton('λ −', () => acciones.cambiarParametros({ lambda: ultimo.parametros.lambda / 1.2 }))
  boton('s +', () => acciones.cambiarParametros({ servidores: ultimo.parametros.servidores + 1 }))
  boton('s −', () => acciones.cambiarParametros({ servidores: ultimo.parametros.servidores - 1 }))
  for (const zona of ['llegadas', 'cola', 'servicio', 'salida']) boton(`◉ ${zona}`, () => acciones.resaltar(ultimo.zonaResaltada === zona ? null : zona))
  boton('Tema', () => acciones.cambiarTema(ultimo.tema === 'claro' ? 'oscuro' : 'claro'))

  let ultimo = { parametros: { lambda: 1 / 6, servidores: 1 }, zonaResaltada: null, tema: 'claro' }
  const n = (x) => (Number.isFinite(x) ? x.toFixed(2) : '∞')

  return {
    actualizar(estado) {
      ultimo = estado
      pausa.textContent = estado.corriendo ? 'Pausa' : 'Seguir'
      datos.textContent =
        `[Interfaz de reemplazo] λ = ${n(estado.parametros.lambda * 60)}/h · velocidad ${estado.velocidad} min/s\n` +
        estado.estaciones
          .map((e) => {
            const s = e.estadisticas
            const t = e.teoria
            return `${e.modelo}  ρ ${n(s.rho)} (${n(t.rho)})  Lq ${n(s.Lq)} (${n(t.Lq)})  Wq ${n(s.Wq)} (${n(t.Wq)}) min  atendidos ${s.atendidos}`
          })
          .join('\n') +
        (estado.seleccion ? `\nselección: ${JSON.stringify(estado.seleccion)}` : '')
    },
    registrarEventos() {},
    margenes() {
      return { arriba: barra.offsetHeight + 16, derecha: 0, abajo: 0, izquierda: 0 }
    },
    destruir() {
      barra.remove()
      datos.remove()
    },
  }
}
