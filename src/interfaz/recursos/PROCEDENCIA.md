# Procedencia de los recursos

| Archivo | Qué es | Origen | Cambios |
|---|---|---|---|
| `logo-udla.png` | Logosímbolo de la Universidad de la Amazonia (tucán formado por la U y la A). PNG RGBA de 500 × 500 px, 28.431 bytes. | Sitio oficial de la universidad: `https://www.uniamazonia.edu.co/inicio/images/banners/2026/LogoU.png`. Copia de trabajo: `Semestre 2026 - 2/Metodologia 1/proyecto-jbi/identidad-udla/logo-udla-sitio.png`. | Ninguno. Es una copia byte a byte (SHA-256 `8100f5d85cc568cdc79356c66b2d4194581cb68dbabee342ef7d584c6de1aea4`, comprobado el 2026-11-19). |

El logosímbolo es propiedad de la Universidad de la Amazonia. Se usa en un trabajo académico de la propia universidad, siempre sobre una placa blanca y sin recolorear, deformar ni rotar, como pide su Manual de Imagen e Identidad Institucional (versión 2, §4.8).

## Narración de la guía (`../narracion/paso-01.mp3` … `paso-11.mp3`)

| Qué es | Origen | Tratamiento |
|---|---|---|
| Once audios MP3 (mono, 24 kHz, 40 kbit/s; 177,8 s y 868 KB en total), uno por paso de la guía. | Voz sintética `es-CO-SalomeNeural` del servicio de lectura en voz alta de Microsoft Edge, pedida el 2026-11-19 con la biblioteca `edge-tts` 7.3.1. El texto es propio: `../narracion/guion.json`. | Velocidad −10 % y tono −12 Hz al sintetizar. Después, ffmpeg: recorte de silencios, realce de graves, compresión suave y volumen nivelado, con objetivo de −17 LUFS (`scripts/narrar.py`). |

No es la voz de una persona real. Al servicio de Microsoft se envió solo el texto del guion, que no nombra a nadie. Uso académico.

No hay más imágenes de mapa de bits en la interfaz: los iconos son SVG propios (`../iconos.js`) y la tipografía Lato viene del paquete `@fontsource/lato` (licencia SIL Open Font 1.1).
