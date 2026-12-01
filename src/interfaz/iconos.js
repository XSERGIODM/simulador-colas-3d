/**
 * Iconos del tablero: SVG propios, en rejilla de 20 px, con un solo trazo de 2 px
 * y extremos redondos. Los rellenos se usan solo en reproducir y pausar.
 */
const TRAZOS = {
  reproducir: '<path d="M7 4.5v11l9-5.5z" fill="currentColor" stroke-linejoin="round"/>',
  pausar: '<path d="M7 4.5v11M13 4.5v11" stroke-width="3"/>',
  cerrar: '<path d="M5 5l10 10M15 5L5 15"/>',
  mas: '<path d="M4 6h12M4 10h12M4 14h12"/>',
  anterior: '<path d="M12 4.5L6.5 10l5.5 5.5"/>',
  siguiente: '<path d="M8 4.5l5.5 5.5L8 15.5"/>',
  reiniciar: '<path d="M4.5 10a5.5 5.5 0 1 0 1.8-4.1"/><path d="M4 3.5v3.2h3.2"/>',
  adelantar: '<path d="M4.5 5l5 5-5 5M10.5 5l5 5-5 5"/>',
  sol: '<circle cx="10" cy="10" r="3.2"/><path d="M10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M4.7 15.3l1.4-1.4M13.9 6.1l1.4-1.4"/>',
  luna: '<path d="M15.5 12.2A6.2 6.2 0 0 1 7.8 4.5a6.2 6.2 0 1 0 7.7 7.7z"/>',
  cuatro: '<path d="M3.5 3.5h5.5v5.5H3.5zM11 3.5h5.5v5.5H11zM3.5 11h5.5v5.5H3.5zM11 11h5.5v5.5H11z"/>',
  voz: '<path d="M3.5 8v4h2.8l3.7 3V5L6.3 8z"/><path d="M12.8 7.6a3.4 3.4 0 0 1 0 4.8M14.9 5.4a6.5 6.5 0 0 1 0 9.2"/>',
  silencio: '<path d="M3.5 8v4h2.8l3.7 3V5L6.3 8z"/><path d="M13 8l4 4M17 8l-4 4"/>',
}

/** Devuelve el SVG de un icono, decorativo (`aria-hidden`): el botón lleva su propio nombre. */
export function icono(nombre) {
  return `<svg class="t-icono" viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${TRAZOS[nombre] ?? ''}</svg>`
}
