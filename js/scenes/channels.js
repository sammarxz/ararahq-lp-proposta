import { ref, refs } from '../core/dom.js';
import { easeInOutCubic, progressIn } from '../core/math.js';

/**
 * 08 · Canais.
 *
 * Um canal por vez: o ícone acende, a linha até a Arara se desenha e a
 * descrição embaixo acompanha. No fim aparece a chamada.
 */

const FIRST_AT = 0.06;
const INTERVAL = 0.2;
const DRAW_LENGTH = 0.14;
const CLOSER_AT = 0.88;

export function createChannelsScene(root) {
  const channels = refs(root, 'channel');
  const lines = refs(root, 'line');
  const descriptions = refs(root, 'description');
  const closer = ref(root, 'closer');

  function update(progress) {
    channels.forEach((channel, i) => {
      const start = FIRST_AT + i * INTERVAL;
      const drawn = easeInOutCubic(progressIn(progress, start, start + DRAW_LENGTH));
      lines[i].style.strokeDashoffset = (1 - drawn).toFixed(3);
      channel.classList.toggle('is-on', progress > start);
      descriptions[i].classList.toggle('is-on', progress > start);
    });
    closer.classList.toggle('is-visible', progress > CLOSER_AT);
  }

  return { el: root, update };
}
