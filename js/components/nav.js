const SOLID_AFTER = 8;

/**
 * O nav é transparente no topo da página e ganha fundo assim que a página rola.
 * @param {HTMLElement} nav
 * @param {{ onFrame: (fn: (scrollY: number) => void) => void }} engine
 */
export function initNav(nav, engine) {
  if (!nav) return;
  engine.onFrame((scrollY) => nav.classList.toggle('is-solid', scrollY > SOLID_AFTER));
}
