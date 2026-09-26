/**
 * Disparo al asomar por abajo, sin adelantarse tanto que se pise
 * con la sección que todavía está en pantalla.
 */
export const SCROLL_REVEAL_IO: IntersectionObserverInit = {
  root: null,
  threshold: 0.12,
  rootMargin: '0px 0px -6% 0px',
};

/** Typewriter de leads (competencias / portafolio): cabe en el tiempo de lectura al pasar. */
export const TYPEWRITER_MS = 1280;

/** Título del manifiesto (un poco más largo). */
export const TYPEWRITER_TITLE_MS = 1500;

export function isSectionEnteringViewport(rect: DOMRect, viewportHeight: number): boolean {
  return rect.top < viewportHeight * 0.94 && rect.bottom > viewportHeight * 0.06;
}

/** El usuario ya pasó de largo: mostrar el estado final, no arrancar el typewriter. */
export function shouldSnapReveal(rect: DOMRect, viewportHeight: number): boolean {
  return rect.top < viewportHeight * 0.1;
}
