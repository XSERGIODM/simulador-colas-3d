/**
 * Narración de la guía: un audio por paso, en el mismo orden que `RECORRIDO` (`contenido.js`).
 *
 * Los MP3 se generan con `python scripts/narrar.py` a partir de `narracion/guion.json` y el build
 * los mete dentro del HTML, así que la guía habla también sin internet.
 */
import paso01 from './narracion/paso-01.mp3'
import paso02 from './narracion/paso-02.mp3'
import paso03 from './narracion/paso-03.mp3'
import paso04 from './narracion/paso-04.mp3'
import paso05 from './narracion/paso-05.mp3'
import paso06 from './narracion/paso-06.mp3'
import paso07 from './narracion/paso-07.mp3'
import paso08 from './narracion/paso-08.mp3'
import paso09 from './narracion/paso-09.mp3'
import paso10 from './narracion/paso-10.mp3'
import paso11 from './narracion/paso-11.mp3'

export const NARRACION = [paso01, paso02, paso03, paso04, paso05, paso06, paso07, paso08, paso09, paso10, paso11]
