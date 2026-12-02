import { clamp } from '../core/math.js';
import { ref } from '../core/dom.js';

const SOLID_AFTER = 8;

/**
 * O nav é transparente no topo da página e ganha fundo assim que a página rola.
 * Na base dele, uma linha mostra quanto da página já foi lido.
 * @param {HTMLElement} nav
 * @param {{ onFrame: (fn: (scrollY: number, viewport: number) => void) => void }} engine
 */
export function initNav(nav, engine) {
  if (!nav) return;
  const progress = ref(nav, 'progress');
  let last = -1;

  engine.onFrame((scrollY, viewport) => {
    nav.classList.toggle('is-solid', scrollY > SOLID_AFTER);
    if (!progress) return;

    const scrollable = document.documentElement.scrollHeight - viewport;
    const amount = clamp(scrollY / Math.max(1, scrollable));
    if (Math.abs(amount - last) < 0.0005) return;
    last = amount;
    progress.style.transform = `scaleX(${amount.toFixed(4)})`;
  });
}
