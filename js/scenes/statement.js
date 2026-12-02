import { pageTop, splitWords } from '../core/dom.js';
import { clamp } from '../core/math.js';

/**
 * Frase que fecha a cena do avião: as palavras acendem conforme ela sobe na tela.
 */
export function createStatement(paragraph, engine, { isStatic }) {
  if (!paragraph) return;

  const words = splitWords(paragraph, 'reading__word');
  let top = 0;

  engine.onMeasure(() => {
    top = pageTop(paragraph);
  });

  engine.onFrame((scrollY, viewport) => {
    const amount = isStatic ? 1 : clamp((viewport * 0.88 - (top - scrollY)) / (viewport * 0.5));
    words.forEach((word, i) => word.classList.toggle('is-shown', i < amount * words.length));
  });
}
