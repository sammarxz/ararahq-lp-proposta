import { ref, refs, setText } from '../core/dom.js';
import { fitCardToStage } from '../core/stage-fit.js';
import { createToast } from '../components/toast.js';
import { activateTabs, stepAt, toggleSequence } from './card-states.js';

const FINISHED_AT = 0.95;

/**
 * Cena de card com etapas (operação e contratação): a lista de passos, as abas
 * do card, o painel visível, o badge, o status e a notificação andam juntos.
 * Cada cena só descreve o que muda dentro dos painéis.
 *
 * @param {HTMLElement} root
 * @param {{ isMobile: boolean }} env
 * @param {object} config
 * @param {number[]} config.starts       início de cada etapa
 * @param {number} config.end            fim da última etapa
 * @param {string[]} config.titles       texto do badge por etapa
 * @param {string[]} config.statuses     texto da pílula de status por etapa
 * @param {(step: number, local: number) => [boolean, string, string]} config.render
 *        atualiza os painéis e devolve a notificação da etapa: [visível, título, texto]
 */
export function createSteppedCardScene(root, { isMobile }, { starts, end, titles, statuses, render }) {
  const stage = ref(root, 'stage');
  const cards = ref(root, 'cards');
  const steps = refs(root, 'step');
  const tabs = refs(root, 'tab');
  const panels = refs(root, 'panel');
  const badgeKey = ref(root, 'badgeKey');
  const badgeLabel = ref(root, 'badgeLabel');
  const status = ref(root, 'status');
  const toast = createToast(ref(root, 'toast'));

  return {
    el: root,
    stepStarts: starts,
    fit() {
      fitCardToStage({ stage, body: cards, isMobile });
    },
    update(progress) {
      const { step, local } = stepAt(progress, starts, end);
      const finished = progress > FINISHED_AT;

      toggleSequence(steps, step, finished);
      activateTabs(tabs, panels, step);
      setText(badgeKey, `0${step + 1}`);
      setText(badgeLabel, titles[step]);
      setText(status, statuses[step]);

      const [visible, title, text] = render(step, local);
      toast.set(!finished && visible, 'ok', title, text);
    },
  };
}
