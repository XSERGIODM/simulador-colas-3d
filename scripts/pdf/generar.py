"""Genera el PDF «Manual y arquitectura» del simulador, con la identidad de la Universidad de la Amazonia.

Uso, desde la carpeta del proyecto:
  python scripts/pdf/generar.py [--playwright C:/ruta/a/node_modules/playwright] [--salida archivo.pdf]

Une `docs/DOCUMENTACION.md` (parte 1) y `docs/ARQUITECTURA.md` (parte 2) en un solo documento
tamaño carta: portada, contenido con números de página, una lámina por parte y el texto corrido
con el estilo de `estilo.css`. Los dos diagramas de la arquitectura se dibujan aquí, con los
colores del documento.

Cómo trabaja:
  1. Convierte el Markdown a HTML (markdown-it) y arma un único HTML de impresión.
  2. Lo imprime con Chromium (`render.cjs`, Playwright), mira en qué página cayó cada sección,
     escribe esos números en el contenido y vuelve a imprimir.
  3. Con PyMuPDF estampa el logosímbolo en el membrete, añade marcadores y metadatos, y deja en
     la carpeta de trabajo una imagen por página y una hoja de contacto para revisar.

Requiere: `python -m pip install markdown-it-py pymupdf pillow`, Node y el paquete `playwright`
con su Chromium (no es dependencia de este proyecto: se pasa su ruta o se usa PLAYWRIGHT_DIR).
"""
import argparse
import hashlib
import html
import os
import posixpath
import re
import subprocess
import sys
import unicodedata
from pathlib import Path

import pymupdf
from markdown_it import MarkdownIt
from PIL import Image

RAIZ = Path(__file__).resolve().parents[2]
AQUI = Path(__file__).resolve().parent
DOCS = RAIZ / 'docs'
LOGO = RAIZ / 'src' / 'interfaz' / 'recursos' / 'logo-udla.png'
FUENTES = RAIZ / 'node_modules' / '@fontsource' / 'lato' / 'files'
PLAYWRIGHT_POR_DEFECTO = 'C:/Users/XSERGIODM PC/Documents/Proyectos/Personal/MiUDLA-v2/node_modules/playwright'
URL_PUBLICA = 'https://simulador-colas-3d-w1hcze-656d34-173-212-209-197.sslip.io/'
MM = 72 / 25.4

PARTES = [
    {
        'clave': 'p1',
        'archivo': 'DOCUMENTACION.md',
        'titulo': 'Manual de uso',
        'entrada': 'Cómo abrir el simulador y qué muestra la pantalla; los cuatro modelos de colas, con sus fórmulas; '
                   'experimentos para hacer en clase; cómo se validó frente a la teoría; y un glosario.',
    },
    {
        'clave': 'p2',
        'archivo': 'ARQUITECTURA.md',
        'titulo': 'Arquitectura',
        'entrada': 'Cómo está construido el simulador: sus piezas, qué hace cada una, cómo se hablan entre ellas '
                   'y por qué se decidió así.',
    },
]


# ── Utilidades ────────────────────────────────────────────────────────────────

def esc(texto):
    return html.escape(texto, quote=True)


def casillas(texto):
    """Texto en casillas de tablero, una por carácter."""
    return '<span class="casillas">' + ''.join(f'<span class="c">{esc(letra)}</span>' for letra in texto) + '</span>'


def sin_etiquetas(fragmento):
    return html.unescape(re.sub(r'<[^>]+>', '', fragmento)).strip()


def clave(texto):
    """Mayúsculas sin tildes ni signos, para comparar títulos con el texto extraído del PDF."""
    plano = unicodedata.normalize('NFD', texto.upper())
    return ''.join(letra for letra in plano if letra.isalnum() and not unicodedata.combining(letra))


def creditos():
    fuente = (RAIZ / 'src' / 'creditos.js').read_text(encoding='utf-8')
    return dict(re.findall(r"(\w+):\s*'([^']*)'", fuente))


SUPERINDICES = str.maketrans('⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺ⁿˢ', '0123456789−+ns')


def pulir(cuerpo):
    """Retoques de imprenta sobre el texto corrido (el código no se toca).

    - Un número no queda al final del renglón con su unidad en el siguiente.
    - Los superíndices Unicode pasan a <sup>: Lato no los trae y saldrían en otra letra.
    - Las letras griegas no se pasan a mayúsculas en títulos y cabeceras (ρ se volvería una P).
    """
    trozos = re.split(r'(<pre>.*?</pre>|<code>.*?</code>|<svg.*?</svg>|<[^>]+>)', cuerpo, flags=re.S)
    unidad = r'(%|px|ms|min\b|KB|MB|kbit/s|Hz|s\b|h\b|mm|pt\b|dB)'

    def texto(t):
        t = re.sub(rf'(\d) {unidad}', r'\1&nbsp;\2', t)
        t = re.sub(r'[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺ⁿˢ]+', lambda m: f'<sup>{m.group(0).translate(SUPERINDICES)}</sup>', t)
        return re.sub(r'[λμρσ]', lambda m: f'<span class="g">{m.group(0)}</span>', t)

    return ''.join(t if t.startswith('<') else texto(t) for t in trozos)


# ── Diagramas ─────────────────────────────────────────────────────────────────

def _marcador(ident):
    return (f'<defs><marker id="{ident}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" '
            'orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#222222"/></marker></defs>')


def _caja(x, y, ancho, alto, titulo, lineas, clase='d-caja', claro=False):
    centro = x + ancho / 2
    partes = [f'<rect class="{clase}" x="{x}" y="{y}" width="{ancho}" height="{alto}" rx="8"/>']
    alto_texto = 20 + 17 * len(lineas)
    y_texto = y + (alto - alto_texto) / 2 + 16
    partes.append(f'<text class="d-titulo{" d-claro" if claro else ""}" x="{centro}" y="{y_texto}" text-anchor="middle">{esc(titulo)}</text>')
    for i, linea in enumerate(lineas):
        partes.append(f'<text class="d-sub{" d-claro-2" if claro else ""}" x="{centro}" y="{y_texto + 19 + 17 * i}" text-anchor="middle">{esc(linea)}</text>')
    return ''.join(partes)


def _flecha(x1, y1, x2, y2, marcador, vuelta=False):
    return f'<line class="d-flecha{" vuelta" if vuelta else ""}" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" marker-end="url(#{marcador})"/>'


def _etiqueta(x, y, texto, ancla='middle'):
    return f'<text class="d-etiqueta" x="{x}" y="{y}" text-anchor="{ancla}">{esc(texto)}</text>'


def diagrama_arquitectura():
    m = 'punta-a'
    s = [f'<svg viewBox="0 0 1000 410" role="img" aria-label="Las cuatro piezas del simulador y lo que se envían">', _marcador(m)]
    s.append('<rect class="d-nucleo" x="10" y="12" width="446" height="386" rx="10"/>')
    s.append('<text class="d-rotulo" x="28" y="42">Núcleo · src/nucleo · sin pantalla</text>')
    s.append(_caja(28, 62, 180, 64, 'rng.js', ['azar con semilla']))
    s.append(_caja(28, 168, 180, 64, 'distribuciones.js', ['tiempos de servicio']))
    s.append(_caja(28, 274, 180, 64, 'modelos.js', ['catálogo y configuración']))
    s.append(_caja(258, 116, 184, 64, 'simulacion.js', ['motor de eventos discretos']))
    s.append(_caja(258, 304, 184, 64, 'teoria.js', ['fórmulas de estado estable']))
    s.append(_flecha(208, 94, 258, 132, m))
    s.append(_flecha(208, 196, 258, 156, m))
    s.append(_flecha(208, 292, 262, 180, m))
    s.append(_flecha(208, 322, 258, 336, m))
    s.append(_caja(566, 160, 176, 92, 'app.js', ['estado, bucle', 'y acciones'], clase='d-app', claro=True))
    s.append(_caja(812, 30, 178, 88, 'escena/', ['mundo 3D (three.js)']))
    s.append(_caja(812, 294, 178, 88, 'interfaz/', ['controles, medidas', 'y gráficas']))
    s.append(_flecha(442, 148, 566, 190, m))
    s.append(_etiqueta(470, 134, 'instantánea + eventos', 'start'))
    s.append(_flecha(442, 336, 566, 232, m))
    s.append(_etiqueta(472, 362, 'valores teóricos', 'start'))
    s.append(_flecha(716, 160, 812, 84, m))
    s.append(_etiqueta(754, 106, 'sincronizar · cuadro', 'end'))
    s.append(_flecha(842, 118, 742, 180, m, vuelta=True))
    s.append(_etiqueta(808, 158, 'selección', 'start'))
    s.append(_flecha(716, 252, 812, 330, m))
    s.append(_etiqueta(754, 318, 'actualizar(estado)', 'end'))
    s.append(_flecha(842, 294, 742, 232, m, vuelta=True))
    s.append(_etiqueta(808, 262, 'acciones', 'start'))
    s.append('</svg>')
    return ('<figure class="diagrama">' + ''.join(s) +
            '<figcaption>Las cuatro piezas y lo que se envían. Línea continua: datos que bajan. Línea de trazos: lo que pide el usuario.</figcaption></figure>')


def diagrama_cuadro():
    m = 'punta-c'
    columnas = [('Navegador', 'requestAnimationFrame'), ('app.js', ''), ('Simulación', 'una por estación'), ('Escena 3D', ''), ('Interfaz', '')]
    xs = [100, 300, 500, 700, 900]
    mensajes = [
        (0, 1, 'cuadro(ahora)', False),
        (1, 2, 'avanzar(dtReal × velocidad)', False),
        (2, 1, 'eventos del tramo', True),
        (1, 2, 'instantanea()', False),
        (1, 3, 'sincronizar(id, instantánea, eventos)', False),
        (1, 4, 'registrarEventos(id, eventos)', False),
        (1, 3, 'cuadro(dtReal, velocidad)', False),
        None,  # nota «cada 100 ms»
        (1, 4, 'actualizar(estado completo)', False),
        (4, 1, 'acciones (cuando el usuario toca algo)', True),
    ]
    paso, inicio = 44, 104
    alto = inicio + paso * len(mensajes) + 6
    s = [f'<svg viewBox="0 0 1000 {alto}" role="img" aria-label="Lo que pasa en cada cuadro de animación">', _marcador(m)]
    for x, (titulo, sub) in zip(xs, columnas):
        s.append(f'<line class="d-vida" x1="{x}" y1="58" x2="{x}" y2="{alto - 8}"/>')
        s.append(_caja(x - 92, 8, 184, 50, titulo, [sub] if sub else [], clase='d-app' if titulo == 'app.js' else 'd-caja', claro=titulo == 'app.js'))
    y = inicio
    for mensaje in mensajes:
        if mensaje is None:
            s.append(f'<rect class="d-nota" x="{xs[1] - 14}" y="{y - 24}" width="{xs[4] - xs[1] + 28}" height="28" rx="6"/>')
            s.append(f'<text class="d-rotulo" x="{(xs[1] + xs[4]) / 2}" y="{y - 5}" text-anchor="middle">cada 100 ms</text>')
        else:
            desde, hasta, texto, vuelta = mensaje
            s.append(_flecha(xs[desde], y, xs[hasta], y, m, vuelta))
            s.append(_etiqueta((xs[desde] + xs[hasta]) / 2, y - 8, texto))
        y += paso
    s.append('</svg>')
    return ('<figure class="diagrama">' + ''.join(s) +
            '<figcaption>Un cuadro de animación, de arriba abajo. Línea de trazos: respuestas.</figcaption></figure>')


# Cada diagrama se dibujó para un bloque `mermaid` concreto de ARQUITECTURA.md. Si el bloque cambia,
# el dibujo ya no lo representa: se avisa y se imprime el bloque como texto.
DIAGRAMAS = {
    'ARQUITECTURA.md': [('c5f64cb9339e', diagrama_arquitectura), ('7885e912e886', diagrama_cuadro)],
}


def huella(fuente):
    return hashlib.sha1(' '.join(fuente.split()).encode('utf-8')).hexdigest()[:12]


# ── Markdown a HTML ───────────────────────────────────────────────────────────

def convertir(parte):
    """Devuelve el HTML del cuerpo de una parte y sus secciones [(número, título, id)]."""
    texto = (DOCS / parte['archivo']).read_text(encoding='utf-8')
    texto = texto[texto.index('\n## ') + 1:]  # el título y los créditos van en la portada

    bloques = []

    def guardar(coincidencia):
        bloques.append(coincidencia.group(1))
        return f'\n@@DIAGRAMA{len(bloques) - 1}@@\n'

    texto = re.sub(r'```mermaid\n(.*?)```', guardar, texto, flags=re.S)
    cuerpo = MarkdownIt('commonmark').enable('table').render(texto)

    dibujos = DIAGRAMAS.get(parte['archivo'], [])
    for i, fuente in enumerate(bloques):
        esperado, dibujar = dibujos[i] if i < len(dibujos) else ('', None)
        if dibujar and esperado == huella(fuente):
            figura = dibujar()
        else:
            print(f"AVISO: el diagrama {i + 1} de {parte['archivo']} cambió (huella {huella(fuente)}); se imprime como texto.")
            figura = f'<pre><code>{esc(fuente)}</code></pre>'
        cuerpo = cuerpo.replace(f'<p>@@DIAGRAMA{i}@@</p>', figura)

    secciones = []

    def titulo(coincidencia):
        interior = coincidencia.group(1)
        partido = re.match(r'(\d+)\.\s+(.*)', interior, flags=re.S)
        numero, resto = (partido.group(1), partido.group(2)) if partido else ('', interior)
        ident = f"{parte['clave']}-s{numero or len(secciones) + 1}"
        secciones.append((numero, sin_etiquetas(resto), ident))
        return f'<h2 id="{ident}">{casillas(numero) if numero else ""}<span>{resto}</span></h2>'

    cuerpo = re.sub(r'<h2>(.*?)</h2>', titulo, cuerpo, flags=re.S)

    def imagen(coincidencia):
        ruta, pie = coincidencia.group(1), coincidencia.group(2)
        archivo = (DOCS / ruta).resolve()
        clase = 'captura movil' if archivo.name == 'movil.jpg' else 'captura'
        return f'<figure class="{clase}"><img src="{archivo.as_uri()}" alt="{pie}"><figcaption>{pie}</figcaption></figure>'

    cuerpo = re.sub(r'<p><img src="([^"]+)" alt="([^"]*)"\s*/?></p>', imagen, cuerpo)
    # En papel, una captura no va pegada al título: primero el párrafo que la presenta. Así el título
    # no salta de página arrastrado por una imagen que no cabe.
    cuerpo = re.sub(r'(<h[23][^>]*>(?:(?!</h[23]>).)*</h[23]>)\s*(<figure class="captura">.*?</figure>)\s*(<p>.*?</p>)',
                    lambda m: f'{m.group(1)}\n{m.group(3)}\n{m.group(2)}', cuerpo, flags=re.S)

    def enlace(coincidencia):
        destino, interior = coincidencia.group(1), coincidencia.group(2)
        if destino.startswith(('http://', 'https://')):
            return coincidencia.group(0)
        # Un enlace a otro archivo del proyecto no lleva a ninguna parte en papel: se nombra el archivo.
        ruta = posixpath.normpath(posixpath.join('docs', destino))
        return f'<code>{esc(ruta)}</code>'

    cuerpo = re.sub(r'<a href="([^"]+)">(.*?)</a>', enlace, cuerpo, flags=re.S)
    return pulir(cuerpo), secciones


# ── Documento ─────────────────────────────────────────────────────────────────

def fuentes_css():
    caras = [(400, 'normal'), (400, 'italic'), (700, 'normal'), (700, 'italic'), (900, 'normal'), (900, 'italic')]
    reglas = []
    for peso, estilo in caras:
        archivo = FUENTES / f'lato-latin-{peso}-{estilo}.woff2'
        reglas.append(f"@font-face{{font-family:'Lato';font-style:{estilo};font-weight:{peso};font-display:block;"
                      f"src:url('{archivo.as_uri()}') format('woff2')}}")
    return '\n'.join(reglas)


def armar(partes, paginas):
    """HTML completo. `paginas` da el número de página de cada id (vacío en la primera pasada)."""
    c = creditos()
    pagina = lambda ident: paginas.get(ident, '·')

    portada = f'''
<section class="lamina portada">
  <div class="borde"></div>
  <div class="cabeza">
    <img class="placa-logo" src="{LOGO.as_uri()}" alt="Universidad de la Amazonia">
    <p class="institucion">{esc(c['universidad'])}<small>{esc(c['materia'])} · {esc(c['periodo'])}</small></p>
  </div>
  <h1>Simulador<br>3D de colas</h1>
  <p class="subtitulo">Manual de uso y arquitectura</p>
  <div class="rutas">{''.join(casillas(m) for m in ['M/M/1', 'M/M/s', 'M/D/1', 'M/G/1'])}</div>
  <figure class="captura"><img src="{(DOCS / 'img' / 'vista-mm1.jpg').as_uri()}" alt="El simulador con el modelo M/M/1"></figure>
  <dl class="creditos">
    <div><dt>Materia</dt><dd>{esc(c['materia'])}</dd></div>
    <div><dt>Docente</dt><dd>{esc(c['docente'])}</dd></div>
    <div><dt>Autores</dt><dd>{esc(c['autor'])}</dd></div>
    <div><dt>Periodo</dt><dd>{esc(c['periodo'])} · noviembre de 2026</dd></div>
  </dl>
</section>'''

    indice = ['<section class="indice"><h1>Contenido</h1>',
              f'<p class="nota">El simulador está en línea en <strong>{esc(URL_PUBLICA)}</strong> y también en el archivo '
              '<code>Simulador-Colas-3D.html</code>, que abre con doble clic y sin internet. Los archivos que este documento '
              'cita (<code>docs/…</code>, <code>src/…</code>) están en la carpeta del proyecto, <code>simulador-colas-3d</code>.</p>']
    laminas, cuerpos = [], []
    for n, parte in enumerate(partes, start=1):
        ident_parte = f"{parte['clave']}-inicio"
        indice.append(f'<h2>{casillas(str(n))}<span>Parte {n} · {esc(parte["titulo"])}</span><span class="pagina">{pagina(ident_parte)}</span></h2><ol>')
        lista = []
        for numero, titulo, ident in parte['secciones']:
            indice.append(f'<li><a href="#{ident}"><b>{numero}</b><span>{esc(titulo)}</span><span class="pagina">{pagina(ident)}</span></a></li>')
            lista.append(f'<li><b>{numero}</b><span>{esc(titulo)}</span></li>')
        indice.append('</ol>')
        laminas.append(f'''
<section class="lamina parte" id="{ident_parte}">
  <div class="borde"></div>
  <p class="numero">Parte {casillas(str(n))}</p>
  <h1>{esc(parte['titulo'])}</h1>
  <p class="entrada">{esc(parte['entrada'])}</p>
  <ol>{''.join(lista)}</ol>
</section>''')
        cuerpos.append(f'<main class="cuerpo">{parte["html"]}</main>')
    indice.append('</section>')

    interior = portada + ''.join(indice) + ''.join(lamina + cuerpo for lamina, cuerpo in zip(laminas, cuerpos))
    estilo = (AQUI / 'estilo.css').read_text(encoding='utf-8')
    return ('<!doctype html><html lang="es"><head><meta charset="utf-8">'
            '<title>Simulador 3D de colas · Manual y arquitectura</title>'
            f'<style>{fuentes_css()}\n{estilo}</style></head><body>{interior}</body></html>')


def imprimir(html_ruta, pdf_ruta, playwright):
    salida = subprocess.run(['node', str(AQUI / 'render.cjs'), str(html_ruta), str(pdf_ruta), playwright],
                            capture_output=True, text=True, encoding='utf-8')
    if salida.returncode != 0:
        sys.exit(f'No se pudo imprimir el PDF:\n{salida.stdout}\n{salida.stderr}')
    return salida.stdout


def renglones_grandes(pagina, minimo=14.5):
    """Texto de cada renglón que lleva letra de título de sección."""
    for bloque in pagina.get_text('dict')['blocks']:
        for renglon in bloque.get('lines', []):
            if any(tramo['size'] >= minimo for tramo in renglon['spans']):
                yield ''.join(tramo['text'] for tramo in renglon['spans'])


def localizar(pdf_ruta, partes):
    """Número de página (desde 1) de cada sección y de cada lámina de parte."""
    documento = pymupdf.open(pdf_ruta)
    titulos = [[clave(''.join(renglones_grandes(pagina)))] for pagina in documento]
    paginas, desde = {}, 0
    for parte in partes:
        for i, (numero, titulo, ident) in enumerate(parte['secciones']):
            buscado = clave(titulo)[:16]  # las casillas del número van en otro renglón del PDF
            for indice in range(desde, len(documento)):
                if buscado in titulos[indice][0]:
                    paginas[ident] = indice + 1
                    desde = indice
                    break
            else:
                sys.exit(f'No encuentro en el PDF la sección «{numero}. {titulo}»')
            if i == 0:
                paginas[f"{parte['clave']}-inicio"] = paginas[ident] - 1
    return paginas, len(documento)


def rematar(borrador, final, partes, paginas, trabajo):
    """Logo en el membrete, marcadores, metadatos, y las imágenes de revisión."""
    logo = trabajo / 'logo-240.png'
    Image.open(LOGO).convert('RGBA').resize((240, 240), Image.LANCZOS).save(logo)
    c = creditos()
    documento = pymupdf.open(borrador)
    estampadas = 0
    for pagina in documento:
        membrete = [p for p in pagina.get_text('words') if p[3] < 24 * MM and p[0] < 70 * MM and p[4].strip()]
        if not membrete:
            continue  # portada y láminas de parte
        primero = min(membrete, key=lambda p: p[0])
        lado = 6.4 * MM
        centro = (primero[1] + primero[3]) / 2
        derecha = primero[0] - 2.6 * MM
        pagina.insert_image(pymupdf.Rect(derecha - lado, centro - lado / 2 - 1.2 * MM, derecha, centro + lado / 2 - 1.2 * MM), filename=str(logo))
        estampadas += 1
    marcadores = []
    for n, parte in enumerate(partes, start=1):
        marcadores.append([1, f"Parte {n} · {parte['titulo']}", paginas[f"{parte['clave']}-inicio"]])
        marcadores += [[2, f'{numero}. {titulo}', paginas[ident]] for numero, titulo, ident in parte['secciones']]
    documento.set_toc(marcadores)
    documento.set_metadata({
        'title': 'Simulador 3D de colas — Manual de uso y arquitectura',
        'author': c['autor'],
        'subject': f"{c['materia']} · {c['universidad']} · {c['periodo']}",
        'keywords': 'teoría de colas, M/M/1, M/M/s, M/D/1, M/G/1, simulación de eventos discretos',
    })
    documento.save(final, garbage=3, deflate=True)

    # Revisión: una imagen por página, la hoja de contacto y lo que mide cada página.
    imagenes, fuentes, llenado = [], set(), []
    for i, pagina in enumerate(pymupdf.open(final)):
        ruta = trabajo / f'f{i + 1:02d}.png'
        pagina.get_pixmap(dpi=100).save(ruta)
        imagenes.append(Image.open(ruta))
        tramos = [t for b in pagina.get_text('dict')['blocks'] for r in b.get('lines', []) for t in r['spans'] if t['text'].strip()]
        fuentes.update(t['font'] for t in tramos)
        dentro = [t['bbox'][3] for t in tramos if 27 * MM < t['bbox'][1] < pagina.rect.height - 20 * MM]
        llenado.append(round((max(dentro) - 29 * MM) / (pagina.rect.height - 50 * MM) * 100) if dentro else 0)
    ancho, alto = imagenes[0].size
    escala, columnas = 0.5, 6
    filas = (len(imagenes) + columnas - 1) // columnas
    hoja = Image.new('RGB', (int(ancho * escala) * columnas + 10 * (columnas - 1), int(alto * escala) * filas + 10 * (filas - 1)), '#777777')
    for k, imagen in enumerate(imagenes):
        hoja.paste(imagen.resize((int(ancho * escala), int(alto * escala))), ((k % columnas) * (int(ancho * escala) + 10), (k // columnas) * (int(alto * escala) + 10)))
    hoja.save(trabajo / 'hoja.png')
    return estampadas, sorted(fuentes), llenado


def main():
    opciones = argparse.ArgumentParser(description='PDF del manual y la arquitectura del simulador')
    opciones.add_argument('--playwright', default=os.environ.get('PLAYWRIGHT_DIR', PLAYWRIGHT_POR_DEFECTO))
    opciones.add_argument('--salida', default=str(RAIZ / 'Simulador-Colas-3D-Manual-y-Arquitectura.pdf'))
    opciones.add_argument('--trabajo', default=str(Path(os.environ.get('LOCALAPPDATA', '.')) / 'Temp' / 'simulador-colas-pdf'))
    a = opciones.parse_args()
    trabajo = Path(a.trabajo)
    trabajo.mkdir(parents=True, exist_ok=True)
    for vieja in trabajo.glob('f*.png'):
        vieja.unlink()

    partes = []
    for parte in PARTES:
        cuerpo, secciones = convertir(parte)
        partes.append({**parte, 'html': cuerpo, 'secciones': secciones})

    html_ruta, borrador = trabajo / 'documento.html', trabajo / 'borrador.pdf'
    html_ruta.write_text(armar(partes, {}), encoding='utf-8')
    print(imprimir(html_ruta, borrador, a.playwright).splitlines()[0])
    paginas, total = localizar(borrador, partes)
    html_ruta.write_text(armar(partes, paginas), encoding='utf-8')
    imprimir(html_ruta, borrador, a.playwright)
    paginas_2, total_2 = localizar(borrador, partes)
    if paginas_2 != paginas:
        sys.exit('La paginación cambió al escribir los números del contenido; vuelve a ejecutar.')

    estampadas, fuentes, llenado = rematar(borrador, Path(a.salida), partes, paginas, trabajo)
    print(f'páginas: {total_2} · con membrete y logo: {estampadas} · tamaño: {Path(a.salida).stat().st_size // 1024} KB')
    print('fuentes en el PDF:', ', '.join(fuentes))
    print('llenado por página (%):', ' '.join(f'{i + 1}:{v}' for i, v in enumerate(llenado)))
    print('revisión:', trabajo / 'hoja.png')
    print('PDF:', a.salida)


if __name__ == '__main__':
    main()
