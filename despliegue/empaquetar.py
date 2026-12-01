"""Arma despliegue/sitio.zip para publicar el simulador en Dokploy (aplicación de tipo «drop»).

El zip lleva en la raíz el Dockerfile y nginx.conf, y dentro de sitio/ el HTML
autocontenido que genera `npm run build`, con el nombre index.html.
"""
import hashlib
import zipfile
from pathlib import Path

aqui = Path(__file__).resolve().parent
html = aqui.parent / 'Simulador-Colas-3D.html'
destino = aqui / 'sitio.zip'

if not html.exists():
    raise SystemExit('Falta Simulador-Colas-3D.html: ejecuta antes `npm run build`.')

with zipfile.ZipFile(destino, 'w', zipfile.ZIP_DEFLATED) as z:
    z.write(aqui / 'Dockerfile', 'Dockerfile')
    z.write(aqui / 'nginx.conf', 'nginx.conf')
    z.write(html, 'sitio/index.html')

print(f'{destino} ({destino.stat().st_size} bytes)')
print('sha256 de index.html:', hashlib.sha256(html.read_bytes()).hexdigest())
