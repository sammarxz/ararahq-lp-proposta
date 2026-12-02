import { appendDividers, ref, refs, setText, splitWords } from '../core/dom.js';
import { easeInOutCubic, easeOutCubic, formatNumber, progressIn } from '../core/math.js';

/**
 * 05 · Escala.
 *
 * O número sobe até 1.003.291 (começa perto do final, nunca em zero), a frase
 * aparece palavra a palavra e os indicadores entram junto com as linhas.
 */

const NUMBER_FROM = 980000;
const NUMBER_TO = 1003291;

export function createScaleScene(root) {
  const number = ref(root, 'number');
  const caption = ref(root, 'caption');
  const highlight = ref(root, 'highlight');
  const source = ref(root, 'source');
  const kpis = ref(root, 'kpis');
  const items = refs(root, 'kpi');
  const words = splitWords(caption, 'scale__caption-word');
  const dividers = appendDividers(kpis, 'kpis__divider');

  function update(progress) {
    const count = NUMBER_FROM + (NUMBER_TO - NUMBER_FROM) * easeOutCubic(progressIn(progress, 0.03, 0.5));
    setText(number, formatNumber(Math.round(count)));

    const reading = progressIn(progress, 0.12, 0.42);
    words.forEach((word, i) => word.classList.toggle('is-shown', i < reading * words.length + 0.001));
    highlight.style.opacity = reading > 0.85 ? 1 : 0;
    source.classList.toggle('is-visible', progress > 0.44);

    kpis.style.setProperty('--line-progress', easeInOutCubic(progressIn(progress, 0.5, 0.68)).toFixed(4));
    dividers.forEach((divider, j) => {
      const grow = easeInOutCubic(progressIn(progress, 0.58 + j * 0.07, 0.66 + j * 0.07));
      divider.style.transform = `scaleY(${grow.toFixed(3)})`;
    });

    items.forEach((item, i) => {
      const start = 0.56 + i * 0.07;
      item.classList.toggle('is-visible', progress > start);
      const value = item.querySelector('.kpis__value');
      const { to, decimals, prefix = '', suffix = '' } = value.dataset;
      const t = easeOutCubic(progressIn(progress, start, start + 0.16));
      setText(value, `${prefix}${formatNumber(Number(to) * t, Number(decimals))}${suffix}`);
    });
  }

  return { el: root, update };
}
