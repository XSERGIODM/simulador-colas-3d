// Sube el zip del sitio a Dokploy (application.dropDeployment, multipart) y lo despliega.
// Lee DOKPLOY_URL y DOKPLOY_API_KEY del entorno y nunca imprime la clave.
// Uso: node subir.mjs <ruta-del-zip> <applicationId>
import { readFile } from 'node:fs/promises'

const [rutaZip, applicationId] = process.argv.slice(2)
const { DOKPLOY_URL, DOKPLOY_API_KEY } = process.env
if (!rutaZip || !applicationId || !DOKPLOY_URL || !DOKPLOY_API_KEY) {
  console.error('Uso: node subir.mjs <ruta-del-zip> <applicationId>, con DOKPLOY_URL y DOKPLOY_API_KEY en el entorno.')
  process.exit(2)
}

const base = DOKPLOY_URL.replace(/\/+$/, '').replace(/\/api$/, '')
const cuerpo = new FormData()
cuerpo.append('applicationId', applicationId)
cuerpo.append('zip', new Blob([await readFile(rutaZip)], { type: 'application/zip' }), 'sitio.zip')

const respuesta = await fetch(`${base}/api/application.dropDeployment`, {
  method: 'POST',
  headers: { 'x-api-key': DOKPLOY_API_KEY, 'User-Agent': 'Mozilla/5.0 simulador-colas-deploy' },
  body: cuerpo,
})
const texto = await respuesta.text()
console.log('HTTP', respuesta.status, texto.slice(0, 300).replaceAll(DOKPLOY_API_KEY, '<clave>'))
// Sin process.exit(): en Windows, salir con la conexión de fetch aún cerrándose
// revienta con «Assertion failed: !(handle->flags & UV_HANDLE_CLOSING)».
process.exitCode = respuesta.ok ? 0 : 1
