"""Genera la narración de la guía: un MP3 por paso, con una voz neuronal de Microsoft Edge.

Uso, desde la carpeta del proyecto:
  python scripts/narrar.py [--voz es-CO-SalomeNeural] [--rate -10%] [--pitch -12Hz] [--solo paso-03]

Lee `src/interfaz/narracion/guion.json` ([{id, titulo, texto}], un elemento por paso de la guía, en
el mismo orden que `RECORRIDO` en `src/interfaz/contenido.js`) y escribe, junto a él, `<id>.mp3` y
`narracion.json` con la duración y el peso de cada audio. Después hay que reconstruir
(`npm run build`): los MP3 van dentro del HTML.

Cómo se consigue el tono cálido y cercano:
  - La voz habla un 10 % más despacio y 12 Hz más grave que de serie (`--rate`, `--pitch`).
  - El guion usa frases cortas y puntos suspensivos, que la voz convierte en pausas.
  - ffmpeg realza los graves del pecho, suaviza la zona áspera, comprime un poco y nivela el volumen.

Requiere `python -m pip install -U edge-tts`, ffmpeg en el PATH e internet: manda el texto del
guion (y solo eso) al servicio de voz de Microsoft Edge.
"""
import argparse
import asyncio
import json
import subprocess
import tempfile
from pathlib import Path

import edge_tts

RAIZ = Path(__file__).resolve().parent.parent
CARPETA = RAIZ / 'src' / 'interfaz' / 'narracion'

# Recorta el silencio de los extremos, da calidez y cercanía y deja todos los pasos al mismo volumen.
RECORTE = 'silenceremove=start_periods=1:start_threshold=-48dB:start_silence=0.06'
FILTROS = ','.join([
    RECORTE, 'areverse', RECORTE, 'areverse',
    'highpass=f=70',
    'equalizer=f=170:t=q:w=0.9:g=3.5',   # cuerpo: graves del pecho
    'equalizer=f=3000:t=q:w=1.2:g=-1.5',  # menos aspereza
    'highshelf=f=9000:g=1.5',             # un poco de aire
    'acompressor=threshold=-21dB:ratio=3:attack=6:release=140:makeup=2',
    'loudnorm=I=-17:TP=-1.5:LRA=9',
    'afade=t=in:d=0.04',
])


async def sintetizar(texto, voz, rate, pitch, destino):
    """Pide el audio a Microsoft Edge y lo guarda tal como llega (MP3 mono de 24 kHz)."""
    with open(destino, 'wb') as archivo:
        async for trozo in edge_tts.Communicate(texto, voz, rate=rate, pitch=pitch).stream():
            if trozo['type'] == 'audio':
                archivo.write(trozo['data'])


def duracion(ruta):
    salida = subprocess.run(
        ['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(ruta)],
        capture_output=True, text=True, check=True,
    ).stdout
    return float(salida)


async def main():
    opciones = argparse.ArgumentParser(description='Narración de la guía del simulador')
    opciones.add_argument('--voz', default='es-CO-SalomeNeural')
    opciones.add_argument('--rate', default='-10%', help='velocidad respecto a la voz de serie')
    opciones.add_argument('--pitch', default='-12Hz', help='tono respecto a la voz de serie')
    opciones.add_argument('--solo', help='id de un único paso que se quiere regenerar')
    a = opciones.parse_args()

    guion = json.loads((CARPETA / 'guion.json').read_text(encoding='utf-8'))
    with tempfile.TemporaryDirectory() as temporal:
        for paso in guion:
            if a.solo and paso['id'] != a.solo:
                continue
            crudo = Path(temporal) / f"{paso['id']}.mp3"
            await sintetizar(paso['texto'], a.voz, a.rate, a.pitch, crudo)
            final = CARPETA / f"{paso['id']}.mp3"
            subprocess.run(
                ['ffmpeg', '-v', 'error', '-y', '-i', str(crudo), '-af', FILTROS,
                 '-ac', '1', '-ar', '24000', '-c:a', 'libmp3lame', '-b:a', '40k',
                 '-map_metadata', '-1', '-id3v2_version', '0', '-write_xing', '0', str(final)],
                check=True,
            )

    resumen = []
    for paso in guion:
        archivo = CARPETA / f"{paso['id']}.mp3"
        resumen.append({'id': paso['id'], 'titulo': paso['titulo'], 'duracion': round(duracion(archivo), 2), 'bytes': archivo.stat().st_size})
        print(f"{paso['id']}  {resumen[-1]['duracion']:5.2f} s  {resumen[-1]['bytes'] / 1024:5.1f} KB  {paso['titulo']}")
    ficha = {'voz': a.voz, 'rate': a.rate, 'pitch': a.pitch, 'pasos': resumen}
    (CARPETA / 'narracion.json').write_text(json.dumps(ficha, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(f"Total: {sum(p['duracion'] for p in resumen):.1f} s, {sum(p['bytes'] for p in resumen) / 1024:.0f} KB")


asyncio.run(main())
