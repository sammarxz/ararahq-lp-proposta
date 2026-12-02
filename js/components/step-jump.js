import { pageTop, refs } from '../core/dom.js';

/** Folga para cair já dentro do passo, e não na fronteira com o anterior. */
const LEAD = 0.015;

/**
 * Transforma o título de cada passo num atalho: o clique rola a página até o
 * ponto da cena em que aquele passo está ativo.
 *
 * Sem cenas presas (celular e movimento reduzido) todos os passos já estão à
 * vista, então os títulos continuam texto.
 *
 * @param {HTMLElement} section  seção alta que controla a cena
 * @param {number[]} starts      progresso (0 a 1) em que cada passo começa
 */
export function bindStepJumps(section, starts, { isStatic, prefersReducedMotion }) {
  if (isStatic) return;

  refs(section, 'step').forEach((item, index) => {
    const title = item.querySelector('.step-list__title');
    if (!title || starts[index] === undefined) return;

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'step-list__jump';
    button.append(...title.childNodes);
    title.append(button);

    button.addEventListener('click', () => {
      const travel = section.offsetHeight - window.innerHeight;
      window.scrollTo({
        top: pageTop(section) + (starts[index] + LEAD) * travel,
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });
    });
  });
}
