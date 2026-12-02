/**
 * Preferências do ambiente, lidas uma vez na carga da página.
 *
 * No celular as cenas não ficam presas: cada seção mostra o estado final e a
 * página rola normalmente. O mesmo vale para quem pede movimento reduzido.
 */

const isMobile = window.matchMedia('(max-width: 900px)').matches;
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const env = Object.freeze({
  isMobile,
  prefersReducedMotion,
  isStatic: isMobile || prefersReducedMotion,
});

export function applyEnvClasses(root = document.documentElement) {
  root.classList.toggle('is-static', env.isStatic);
  root.classList.toggle('is-mobile', env.isMobile);
}

/** Mantém --vw igual à largura útil do viewport (sem a barra de rolagem). */
export function syncViewportWidth(root = document.documentElement) {
  root.style.setProperty('--vw', `${root.clientWidth}px`);
}
