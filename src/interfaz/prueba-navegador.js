/**
 * Prueba de navegador de la interfaz (tablero de terminal).
 *
 * Es una función de Playwright, `async (page) => resumen`: no la descubre Vitest. Se lanza con el
 * simulador servido (`npm run dev -- --port 5310`) desde cualquier ejecutor que entregue `page`.
 * Recorre el ciclo completo de uso en un teléfono (393×660, el área visible de un iPhone con las
 * barras de Safari) y en un computador (1280×800) y devuelve `{ fallos, errores, medidas }`.
 * Pasa cuando `fallos` y `errores` están vacíos.
 */
async (page) => {
  const BASE = 'http://127.0.0.1:5310/'
  const TAMANOS = [
    { nombre: 'movil', width: 393, height: 660 },
    { nombre: 'escritorio', width: 1280, height: 800 },
  ]
  const PANELES = {
    ver: 'Qué estás viendo',
    controles: 'Prueba otra situación',
    medidas: 'Simulación frente a teoría',
    graficas: 'Mira cómo cambia',
    formulas: 'Las cuentas, paso a paso',
    glosario: 'Palabras para entender',
  }
  const fallos = []
  const errores = []
  const medidas = {}
  page.on('console', (m) => {
    if (m.type() === 'error') errores.push(m.text())
  })
  page.on('pageerror', (e) => errores.push(`pageerror: ${e.message}`))
  // Espía de audio: recuerda cada reproductor que suena, para comprobar la narración de la guía.
  await page.addInitScript(() => {
    window.__audios = []
    const original = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function (...argumentos) {
      if (!window.__audios.includes(this)) window.__audios.push(this)
      return original.apply(this, argumentos)
    }
  })
  const narracion = () =>
    page.evaluate(() => {
      const audio = window.__audios.at(-1)
      const tecla = document.querySelector('[data-accion="voz"]')
      return {
        suena: Boolean(audio) && !audio.paused,
        segundos: audio ? audio.currentTime : 0,
        duracion: audio ? audio.duration : 0,
        activa: tecla.getAttribute('aria-pressed') === 'true',
        marca: tecla.classList.contains('t-sonando'),
      }
    })

  for (const t of TAMANOS) {
    const exigir = (condicion, mensaje) => {
      if (!condicion) fallos.push(`${t.nombre}: ${mensaje}`)
    }
    const movil = t.width < 760
    /** Nada se sale por los lados y ningún texto del tablero queda cortado. */
    const revisarCaja = async (donde) => {
      const r = await page.evaluate(() => {
        const visibles = [...document.querySelectorAll('.t-app *')].filter(
          (e) => !e.closest('[hidden]') && !e.closest('dialog:not([open])') && !e.closest('.q-grafica') && !e.classList.contains('t-sr'),
        )
        const fuera = visibles.filter((e) => {
          const b = e.getBoundingClientRect()
          return b.width > 0 && (b.right > innerWidth + 1 || b.left < -1)
        })
        const cortados = [...document.querySelectorAll('.t-tablero h1,.t-c-lugar,.t-c-servicio')].filter(
          (e) => e.offsetParent && e.scrollWidth > e.clientWidth + 1,
        )
        return { fuera: fuera.length, cortados: cortados.map((e) => e.textContent.trim()) }
      })
      exigir(r.fuera === 0, `${donde}: ${r.fuera} elementos se salen de la pantalla`)
      exigir(r.cortados.length === 0, `${donde}: textos cortados (${r.cortados.join(' | ')})`)
    }
    const abrirPanel = async (id) => {
      if (movil) await page.click('[data-accion="menu"]')
      await page.click(`.t-accesos-resto [data-abrir="${id}"]`)
    }

    await page.setViewportSize({ width: t.width, height: t.height })
    await page.goto(`${BASE}?tema=claro`)
    await page.evaluate(() => sessionStorage.clear())
    await page.goto(`${BASE}?tema=claro`)
    await page.waitForSelector('.t-bienvenida[open]')

    // Portada: cabe sin desplazarse y deja entrar.
    const portada = await page.evaluate(() => {
      const d = document.querySelector('.t-bienvenida')
      return { alto: d.scrollHeight, visible: d.clientHeight }
    })
    exigir(portada.alto <= portada.visible + 1, `la portada no cabe (${portada.alto} de ${portada.visible} px)`)
    await page.click('[data-accion="explorar"]')
    exigir(await page.evaluate(() => !document.querySelector('.t-bienvenida').open), 'la portada no se cerró')
    exigir(await page.evaluate(() => sessionStorage.getItem('colas3d.bienvenida') === '1'), 'la portada no quedó marcada como vista')

    // Los cuatro modelos, uno por uno.
    for (const id of ['mms', 'md1', 'mg1', 'mm1']) {
      await page.click(`.t-fila[data-modelo="${id}"]`)
      await page.waitForTimeout(350)
      exigir((await page.getAttribute(`.t-fila[data-modelo="${id}"]`, 'aria-pressed')) === 'true', `la fila ${id} no quedó activa`)
      exigir((await page.locator('.t-fila:not(.t-apagada)').count()) === 1, `con ${id} hay más de una fila encendida`)
      await revisarCaja(`modelo ${id}`)
      // En el computador ningún nombre de la tabla parte en dos renglones y el título cabe en dos.
      if (!movil) {
        const renglones = await page.evaluate(() => {
          const lineas = (e) => Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight))
          const partidos = [...document.querySelectorAll('.t-fila .t-c-lugar,.t-fila .t-c-servicio')].filter((e) => lineas(e) > 1)
          return { partidos: partidos.map((e) => e.textContent.trim()), titulo: lineas(document.querySelector('.t-tablero h1')) }
        })
        exigir(renglones.partidos.length === 0, `modelo ${id}: nombres partidos (${renglones.partidos.join(' | ')})`)
        exigir(renglones.titulo <= 2, `el título ocupa ${renglones.titulo} renglones`)
      }
    }

    // Lo que tapan las bandas: la escena conserva la mayor parte del alto.
    await page.waitForTimeout(1500)
    medidas[t.nombre] = await page.evaluate(() => {
      const alto = (s) => Math.round(document.querySelector(s).getBoundingClientRect().height)
      const m = window.__colas.interfaz.margenes()
      return { tablero: alto('.t-tablero'), anden: alto('.t-anden'), escena: Math.round(innerHeight - m.arriba - m.abajo) }
    })
    exigir(medidas[t.nombre].escena >= t.height * 0.5, `la escena queda con ${medidas[t.nombre].escena} px de ${t.height}`)
    exigir((await page.locator('.t-anuncios li').count()) >= 1, 'no hay anuncios en el andén')
    // Las tres filas apagadas no quedan en blanco: muestran lo previsto por la teoría.
    const previstas = await page.evaluate(() => [...document.querySelectorAll('.t-fila.t-apagada [data-celda="fila"]')].map((e) => e.textContent))
    exigir(previstas.length === 3 && previstas.every((texto) => texto.includes('≈')), `filas apagadas sin previsión (${previstas.join(' | ')})`)

    // Comparar los cuatro.
    await page.click('[data-accion="comparar"]')
    await page.waitForTimeout(600)
    exigir((await page.locator('.t-fila:not(.t-apagada)').count()) === 4, 'al comparar no se encienden las cuatro filas')
    await revisarCaja('comparación')
    await page.click('[data-accion="comparar"]')
    await page.waitForTimeout(300)

    // Guía flotante: once pasos y se cierra sola.
    await page.click('.t-accesos > [data-abrir="guia"]')
    exigir(await page.isVisible('.t-guia'), 'la guía no se abrió')
    const pasos = Number((await page.textContent('[data-ref="paso"]')).split('/')[1])
    exigir(pasos === 11, `la guía tiene ${pasos} pasos`)
    const guia = await page.evaluate(() => Math.round(document.querySelector('.t-guia').getBoundingClientRect().height))
    exigir(guia <= 200, `la guía mide ${guia} px de alto`)
    const conGuia = await page.evaluate(() => {
      const m = window.__colas.interfaz.margenes()
      return Math.round(innerHeight - m.arriba - m.abajo)
    })
    exigir(conGuia >= t.height * 0.45, `con la guía abierta la escena queda con ${conGuia} px de ${t.height}`)
    // Narración: el primer paso suena, la tecla de voz la silencia y la vuelve a contar.
    await page.waitForTimeout(900)
    let voz = await narracion()
    exigir(voz.suena && voz.segundos > 0.3, `la narración del primer paso no suena (${JSON.stringify(voz)})`)
    exigir(voz.duracion > 8 && voz.duracion < 25, `la narración dura ${voz.duracion} s`)
    exigir(voz.activa && voz.marca, 'la tecla de voz no marca que la narración suena')
    await page.click('[data-accion="voz"]')
    voz = await narracion()
    exigir(!voz.suena && !voz.activa && !voz.marca, 'la tecla de voz no silencia la narración')
    await page.click('[data-accion="voz"]')
    await page.waitForTimeout(500)
    voz = await narracion()
    exigir(voz.suena && voz.activa, 'la narración no vuelve al activarla')
    for (let i = 0; i < pasos; i++) await page.click('[data-accion="siguiente"]')
    exigir(!(await page.isVisible('.t-guia')), 'la guía no se cerró al terminar')
    exigir(!(await narracion()).suena, 'la narración sigue sonando con la guía cerrada')
    await page.waitForTimeout(400)
    // El recorrido termina comparando los cuatro; una fila devuelve a un solo modelo.
    exigir((await page.locator('.t-fila:not(.t-apagada)').count()) === 4, 'el recorrido no termina comparando')
    await page.click('.t-fila[data-modelo="mm1"]')
    await page.waitForTimeout(350)

    // Paneles: abren con su título y Escape los cierra.
    for (const [id, titulo] of Object.entries(PANELES)) {
      await abrirPanel(id)
      exigir((await page.textContent('#t-titulo-panel')) === titulo, `el panel ${id} no muestra su título`)
      await revisarCaja(`panel ${id}`)
      await page.keyboard.press('Escape')
      exigir(!(await page.isVisible('.t-panel')), `Escape no cerró el panel ${id}`)
    }

    // Colapso y vuelta a la calma.
    await abrirPanel('controles')
    await page.click('[data-escenario="1.1"]')
    await page.waitForTimeout(400)
    exigir((await page.locator('.t-fila.t-colapsada').count()) === 1, 'el colapso no sella la fila')
    await page.keyboard.press('Escape')
    exigir(await page.isVisible('.t-colapso'), 'no aparece el aviso de «Sin equilibrio»')
    await abrirPanel('controles')
    await page.click('[data-escenario="0.5"]')
    await page.waitForTimeout(400)
    await page.click('.t-acciones [data-accion="adelantar"]')
    await page.click('.t-acciones [data-accion="semilla"]')
    await page.click('.t-acciones [data-accion="reiniciar"]')
    await page.keyboard.press('Escape')
    exigir(!(await page.isVisible('.t-colapso')), 'el aviso de colapso no se retira')

    // Pausa, barra espaciadora y velocidad.
    await page.click('[data-accion="pausa"]')
    await page.waitForTimeout(250)
    exigir((await page.getAttribute('[data-accion="pausa"]', 'data-icono')) === 'reproducir', 'la pausa no detuvo el reloj')
    await page.evaluate(() => document.activeElement.blur())
    await page.keyboard.press('Space')
    await page.waitForTimeout(250)
    exigir((await page.getAttribute('[data-accion="pausa"]', 'data-icono')) === 'pausar', 'la barra espaciadora no reanudó')
    await page.selectOption('#t-velocidad', '16')

    // Ficha de lo que se toca en la escena.
    await page.evaluate(() => window.__colas.acciones.seleccionar({ tipo: 'servidor', estacion: 'mm1', servidor: 0 }))
    await page.waitForTimeout(300)
    exigir(await page.isVisible('.t-ficha'), 'la ficha no aparece')
    await page.click('[data-accion="deseleccionar"]')
    await page.waitForTimeout(300)
    exigir(!(await page.isVisible('.t-ficha')), 'la ficha no se cierra')

    // Tema oscuro y de vuelta.
    await page.click('[data-accion="tema"]')
    exigir((await page.evaluate(() => document.documentElement.dataset.tema)) === 'oscuro', 'el tema oscuro no se aplica')
    await revisarCaja('tema oscuro')
    await page.click('[data-accion="tema"]')
    exigir((await page.evaluate(() => document.documentElement.dataset.tema)) === 'claro', 'el tema claro no vuelve')
  }

  return JSON.stringify({ fallos, errores, medidas })
}
