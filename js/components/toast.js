import { setText } from '../core/dom.js';

const HIDE_DELAY = 160;

/**
 * Notificação flutuante dos mockups.
 *
 * Esconder espera um instante: se o scroll parar exatamente no limite de uma
 * condição, a notificação não fica piscando.
 */
export function createToast(el) {
  if (!el) return { set() {} };

  const icon = el.querySelector('.toast__icon');
  const title = el.querySelector('.toast__title');
  const text = el.querySelector('.toast__text');
  let hideTimer = 0;
  let kind = '';

  /**
   * @param {boolean} visible
   * @param {'ok'|'warn'} [nextKind]
   * @param {string} [nextTitle]
   * @param {string} [nextText]
   */
  function set(visible, nextKind, nextTitle, nextText) {
    if (!visible) {
      if (el.classList.contains('is-visible') && !hideTimer) {
        hideTimer = window.setTimeout(() => {
          el.classList.remove('is-visible');
          hideTimer = 0;
        }, HIDE_DELAY);
      }
      return;
    }

    window.clearTimeout(hideTimer);
    hideTimer = 0;
    el.classList.add('is-visible');

    if (kind !== nextKind) {
      kind = nextKind;
      el.classList.toggle('toast--ok', kind === 'ok');
      icon.textContent = kind === 'ok' ? '✓' : '!';
    }
    setText(title, nextTitle);
    setText(text, nextText);
  }

  return { set };
}
