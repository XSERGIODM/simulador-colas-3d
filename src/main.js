import './base.css'
import { iniciarApp } from './app.js'

iniciarApp({
  contenedorEscena: document.getElementById('escena'),
  contenedorInterfaz: document.getElementById('interfaz'),
}).catch((error) => {
  console.error('No se pudo iniciar el simulador:', error)
  const aviso = document.createElement('pre')
  aviso.style.cssText = 'position:fixed;inset:0;margin:0;padding:24px;background:#fff;color:#b00020;font:14px/1.5 ui-monospace,Consolas,monospace;white-space:pre-wrap;z-index:9999'
  aviso.textContent = `No se pudo iniciar el simulador.\n\n${error?.stack ?? error}`
  document.body.appendChild(aviso)
})
