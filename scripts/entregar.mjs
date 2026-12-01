// Copia el build autocontenido (dist/index.html) a la raíz del proyecto con un
// nombre claro, para abrirlo con doble clic o compartirlo como un solo archivo.
import { copyFileSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..')
const origen = join(raiz, 'dist', 'index.html')
const destino = join(raiz, 'Simulador-Colas-3D.html')

copyFileSync(origen, destino)
const kb = Math.round(statSync(destino).size / 1024)
console.log(`Entregable: ${destino} (${kb} KB)`)
