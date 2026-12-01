# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Sergio Mosquera** y **Mateo Torres Guerrero**, estudiantes de la Universidad de la Amazonia. Lo presentan en la clase de Modelos Probabilísticos y Simulación (docente: Sergio Darío Barón Porras): proyectado o en pantalla grande, lo manejan mientras explican.
- **El profesor y los compañeros.** Lo abren después con un enlace, en su celular, y lo exploran solos. Parte de ellos no conoce el tema.

Confirmado por Sergio el 2026-11-19: se usa de las dos formas.

## Product Purpose

Simulador 3D didáctico de cuatro modelos de colas: M/M/1, M/M/s, M/D/1 y M/G/1. Muestra cómo llegan los estudiantes, esperan, los atienden y salen, y compara lo que mide la simulación con lo que predice la teoría.

Éxito: alguien que no conoce el tema entiende qué está pasando con solo mirarlo. Y quien lo abre piensa, en los primeros segundos, que impresiona: que es un producto con personalidad propia, no un trabajo de plantilla (respuesta de Sergio, 2026-11-19).

## Positioning

No es una animación: es una simulación de eventos discretos que corre de verdad y se mide en vivo contra las fórmulas. Los cuatro modelos pueden recibir a los mismos estudiantes a las mismas horas, así que lo único que cambia entre ellos es el servicio.

## Operating Context

- Salón de clase, con proyector, mientras el expositor habla.
- Celular en vertical, en el navegador (unos 393×660 px visibles con las barras de Safari).
- Puede no haber internet: es un solo archivo HTML que abre con doble clic. También está publicado en una URL.
- Idioma: español.

## Capabilities and Constraints

- Un único `index.html` autocontenido. Nada externo: ni CDN, ni fuentes remotas, ni imágenes por URL.
- Escena 3D con three.js ya construida. Sergio aclaró que su queja es de la interfaz, no de la escena.
- Funciones que la interfaz debe conservar: elegir entre los cuatro modelos o compararlos; llegadas (λ), duración media (1/μ), servidores, forma y variabilidad del servicio; tres escenarios de un toque; pausar, velocidad, reiniciar, otra tanda aleatoria, adelantar 8 horas y 1.000 horas; medidas simuladas frente a teóricas; gráficas; fórmulas con los números puestos; glosario; recorrido guiado de 11 pasos, cada uno con su narración en voz (se puede silenciar); bienvenida con los créditos; ficha del estudiante o servidor que se toca; tema claro y oscuro.
- Terminología fija: notación de Kendall, λ, μ, ρ, L, Lq, W, Wq, P0, FIFO.
- Cada modelo es un lugar del campus: cafetería (M/M/1), Registro y Control (M/M/s), carnetización (M/D/1) y Bienestar Universitario (M/G/1).

## Brand Commitments

- **Identidad de la Universidad de la Amazonia**, pedida por Sergio. Fuente: Manual de Imagen e Identidad Institucional (versión 2), resumido en `Semestre 2026 - 2/Metodologia 1/proyecto-jbi/identidad-udla/identidad.md`. Verde `#0B750E`, rojo `#E81312`, negro `#222222` y paleta secundaria. Logosímbolo oficial (tucán formado por U y A) sin recolorear, deformar ni rotar. Tipografías autorizadas: Century (logotipo), Arial, Lato, Roboto, Montserrat, Open Sans, Raleway.
- Créditos visibles: materia, docente y autor.
- Rechazos de Sergio que no se repiten: interfaz que tapa la escena en el celular; paleta con muchos colores a la vez; la guía como panel grande (la quiere flotante); una interfaz que «parece plantilla».

## Evidence on Hand

- Validación numérica real: `docs/validacion.md` (19 casos, 3 semillas, mayor error 4,75 %).
- Logosímbolo oficial: `src/interfaz/recursos/logo-udla.png`.
- Textos didácticos ya revisados: `src/interfaz/contenido.js` y `src/interfaz/formulas.js`.
- No hay eslogan vigente verificado de la universidad: no se usa ninguno.

## Product Principles

1. La simulación es la protagonista: la interfaz la sirve y nunca la tapa.
2. Se entiende sin saber del tema: palabras antes que símbolos.
3. Lo que se muestra es verdad: cifras medidas o calculadas, nunca decorativas.
4. Funciona igual en la mano y en el proyector.
5. Es de la Universidad de la Amazonia, y se nota.

## Accessibility & Inclusion

Foco visible, etiquetas en los controles, contraste AA y respeto de `prefers-reduced-motion`, ya presentes y que deben conservarse.
