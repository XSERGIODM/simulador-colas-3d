# Escena del simulador

`index.js` implementa `crearMundo` y el contrato de `CONTRATO.md`. `estacion.js`
construye la geometría procedural y reconcilia los clientes. `rotulos.js` coloca
los rótulos según su tamaño DOM real, prioridad y espacio disponible, con 4 px
de separación y dentro del área libre; puede ocultar notas secundarias.
`escena.css` da contraste y tamaño a los rótulos DOM, que se proyectan desde coordenadas 3D.
No hay imágenes, fuentes, modelos ni texturas remotas.

La cámara ortográfica arranca a 32,5 grados sobre el horizonte y 38,3 grados
de azimut. En vertical estrecha con un modelo o uno enfocado, el azimut es
de 75 grados; la cámara se reajusta al cambiar de formato. OrbitControls
permite girar y acercar, con límites sobre el piso.
La distribución prueba todas las cantidades de columnas y elige la que admite
mayor escala dentro del área libre de `margenes()`. Las estaciones se separan
en los ejes de la vista para que sus volúmenes no se superpongan. Al cambiar
el número de servidores se conserva el orden de las definiciones.

Cada instantánea sustituye el conjunto de clientes presentes. Se muestran
28 personas en fila, hasta 6 en servicio y salidas breves dentro de una reserva
fija de 42 instancias. Un cliente desconocido sin evento aparece en su destino;
los eventos solo permiten animar llegadas y salidas. A partir de 16 min/s se
saltan las transiciones. La pausa detiene el movimiento y usa el mismo reloj
del motor para las barras, la máquina y la próxima llegada. Con movimiento
reducido se ubican las personas directamente.

La barra verde elevada de cada servidor indica la fracción de servicio que
falta. El rótulo indica minutos restantes / duración total. La lámpara muestra
libre u ocupado. En M/D/1 el rodillo gira y el carné sale por la bandeja según la misma fracción del ciclo.
El color de las personas usa `colorEspera(t - tLlegada, tiempoMedioServicio)`.

En comparación móvil se conservan Kendall y estados compactos, colocados en
columnas distintas de los clientes. Los datos secundarios y nombres de zonas
se ocultan en estas miniaturas. A 600 px o menos se ocultan todas las frases
`.colas-nota`, incluso con una estación, y se reduce el cartel de Kendall.
La próxima llegada se muestra en un único rótulo con los minutos restantes.

Geometrías básicas y material de personas se comparten. La decoración está
fusionada por material/zona. Las personas y las sombras de contacto usan
InstancedMesh. No hay mapas de sombras ni postprocesado. El DPR está limitado
a 2. Cada reconstrucción libera sus lotes, materiales, rótulos e instancias;
`destruir()` libera también los recursos comunes, WebGL y los oyentes.

Para comprobarlo: `npx vite --port 5311 --strictPort`, abrir
`http://127.0.0.1:5311/?interfaz=nula`. Las acciones están disponibles en
`window.__colas`. `npx vite build` debe producir el HTML único.
