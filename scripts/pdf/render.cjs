// HTML de impresión -> PDF con Chromium (Playwright), respetando @page y los fondos.
// Uso: node render.cjs documento.html salida.pdf "C:/ruta/a/node_modules/playwright"
// Imprime las fuentes que cargó: si falta Lato, el PDF saldría con la fuente de reserva.
const path = require('path')

const [html, salida, playwright] = process.argv.slice(2)
const { chromium } = require(playwright || 'playwright')

;(async () => {
  const navegador = await chromium.launch()
  const pagina = await navegador.newPage()
  await pagina.goto('file:///' + path.resolve(html).replace(/\\/g, '/'), { waitUntil: 'networkidle' })
  await pagina.evaluate(() => document.fonts.ready)
  const fuentes = await pagina.evaluate(() =>
    [...document.fonts].filter((f) => f.status === 'loaded').map((f) => `${f.family} ${f.weight} ${f.style}`),
  )
  console.log('fuentes:', JSON.stringify(fuentes))
  await pagina.pdf({ path: salida, preferCSSPageSize: true, printBackground: true })
  await navegador.close()
  console.log('OK', salida)
})().catch((error) => {
  console.error(error)
  process.exit(1)
})
