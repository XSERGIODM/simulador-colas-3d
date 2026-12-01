# Simulador 3D de colas

Simulador didáctico de **M/M/1, M/M/s, M/D/1 y M/G/1**. Muestra llegadas, fila, servicio y salida, y compara las medidas de una simulación con la teoría. Incluye controles, gráficas, fórmulas con números y un recorrido guiado. La interfaz es un tablero de llegadas y salidas, como el de una terminal: cada modelo es una fila viva y cada evento, un anuncio. El diseño usa la identidad de la Universidad de la Amazonia (colores, tipografía y logosímbolo de su Manual de Imagen e Identidad Institucional) y cada modelo es un lugar del campus: cafetería, Registro y Control, carnetización y Bienestar Universitario.

**Modelos Probabilísticos y Simulación · Universidad de la Amazonia · 2026-2**  
Docente: Sergio Darío Barón Porras · Autores: Sergio Mosquera y Mateo Torres Guerrero.

## Abrir

En línea, desde cualquier computador o celular:
**https://simulador-colas-3d-w1hcze-656d34-173-212-209-197.sslip.io/**

O sin internet: haz doble clic en **`Simulador-Colas-3D.html`**. Todo está dentro de ese archivo; funciona sin instalación ni internet en un navegador actual con WebGL 2. En el celular se abre el mismo archivo con un navegador compatible. Empieza por **«Guía»**, abajo.

## Documentos

- **[Manual y arquitectura en PDF](Simulador-Colas-3D-Manual-y-Arquitectura.pdf)**: los dos documentos siguientes en un solo archivo de 34 páginas, con la identidad de la Universidad de la Amazonia. Se regenera con `npm run pdf`.
- [Manual, modelos y experimentos](docs/DOCUMENTACION.md).
- [Arquitectura y funcionamiento interno](docs/ARQUITECTURA.md).
- [Validación numérica](docs/validacion.md) y [datos de las corridas](docs/validacion.json).
- [Contrato entre módulos](CONTRATO.md).
- [Sistema de diseño de la interfaz](DESIGN.md) y [contexto del producto](PRODUCT.md).
- Publicado en línea en https://simulador-colas-3d-w1hcze-656d34-173-212-209-197.sslip.io/ (imagen en `despliegue/`).

## Código fuente

Con Node.js y npm, desde esta carpeta:

```sh
npm install
npm run dev
npm test
npm run validar
npm run build
```

Vite muestra la dirección local para desarrollar. La validación regenera sus tablas. El build genera `dist/index.html` autocontenido y lo copia a `Simulador-Colas-3D.html`, listo para compartir.
