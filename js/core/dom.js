/**
 * Helpers de DOM.
 */

export const qs = (selector, root = document) => root.querySelector(selector);

export const qsa = (selector, root = document) => [...root.querySelectorAll(selector)];

/** Primeiro elemento marcado com data-ref="name" dentro de root. */
export const ref = (root, name) => root.querySelector(`[data-ref="${name}"]`);

/** Todos os elementos marcados com data-ref="name" dentro de root. */
export const refs = (root, name) => [...root.querySelectorAll(`[data-ref="${name}"]`)];

/** Troca o texto só quando ele muda, para não mexer no DOM a cada frame. */
export function setText(el, text) {
  if (el.textContent !== text) el.textContent = text;
}

/** Posição do elemento em relação ao topo do documento. */
export const pageTop = (el) => el.getBoundingClientRect().top + window.scrollY;

/**
 * Quebra o texto de um elemento em <span> por palavra, preservando
 * elementos internos (como <mark>). Elementos com .visually-hidden ficam intactos.
 * @returns {HTMLElement[]} as palavras, na ordem de leitura
 */
export function splitWords(root, className) {
  const words = [];

  const walk = (node) => {
    [...node.childNodes].forEach((child) => {
      if (child.nodeType === Node.TEXT_NODE) {
        const fragment = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach((token) => {
          if (!token) return;
          if (/^\s+$/.test(token)) {
            fragment.append(token);
            return;
          }
          const word = document.createElement('span');
          word.className = className;
          word.textContent = token;
          words.push(word);
          fragment.append(word);
        });
        child.replaceWith(fragment);
      } else if (child.nodeType === Node.ELEMENT_NODE && !child.classList.contains('visually-hidden')) {
        walk(child);
      }
    });
  };

  walk(root);
  return words;
}

/** Divisórias verticais em 25%, 50% e 75% de uma régua de quatro colunas. */
export function appendDividers(container, className, count = 3) {
  return Array.from({ length: count }, (_, i) => {
    const divider = document.createElement('span');
    divider.className = className;
    divider.style.left = `${((i + 1) * 100) / (count + 1)}%`;
    container.append(divider);
    return divider;
  });
}
