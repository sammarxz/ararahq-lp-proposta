import { ref, refs, setText } from '../core/dom.js';
import { progressIn } from '../core/math.js';
import { lightUp, stageAmount } from './card-states.js';
import { createSteppedCardScene } from './stepped-card.js';

/**
 * 06 · Como você contrata.
 *
 * O formulário é preenchido, a conversa de diagnóstico corre, a proposta se
 * monta e a implantação avança pelos dias úteis.
 */

const CALL_MINUTES = 30;

export function createHiringScene(root, env) {
  const fields = refs(root, 'field');
  const reply = ref(root, 'reply');
  const timer = ref(root, 'timer');
  const topics = refs(root, 'topic');
  const outcomes = refs(root, 'outcome');
  const proposalLines = refs(root, 'proposalLine');
  const setup = refs(root, 'setup');
  const days = refs(root, 'day');

  function render(step, local) {
    // formulário digitado
    const form = stageAmount(step, 0, local);
    fields.forEach((field, k) => {
      const value = field.dataset.value;
      const typed = progressIn(form, 0.05 + k * 0.17, 0.2 + k * 0.17);
      setText(field, value.slice(0, Math.round(value.length * typed)));
      field.classList.toggle('is-typing', typed > 0 && typed < 1);
    });
    reply.classList.toggle('is-on', form > 0.8);

    // conversa de diagnóstico
    const call = stageAmount(step, 1, local);
    const minutes = Math.round(CALL_MINUTES * progressIn(call, 0.05, 0.9));
    setText(timer, `${String(minutes).padStart(2, '0')}:00`);
    lightUp(topics, call, (k) => 0.15 + k * 0.15);
    lightUp(outcomes, call, (k) => 0.78 + k * 0.08);

    // proposta
    const proposal = stageAmount(step, 2, local);
    lightUp(proposalLines, proposal, (k) => 0.1 + k * 0.18);

    // implantação
    const rollout = step === 3 ? local : 0;
    lightUp(setup, rollout, (k) => 0.1 + k * 0.16);
    lightUp(days, rollout, (k) => 0.2 + k * 0.12);
    days.at(-1).classList.toggle('is-go', rollout > 0.8);

    return [
      [form > 0.85, 'Arara', 'O time responde em até 1 dia útil'],
      [call > 0.9, 'Diagnóstico', 'Leitura da nota e do limite pronta'],
      [proposal > 0.8, 'Proposta', 'Pronta para o seu jurídico'],
      [rollout > 0.85, 'Implantação', 'Primeiro disparo liberado'],
    ][step];
  }

  return createSteppedCardScene(root, env, {
    starts: [0.04, 0.27, 0.5, 0.73],
    end: 0.94,
    titles: ['Você conta a operação', 'Diagnóstico com o especialista', 'Proposta na sua mesa', 'Implantação com o seu time'],
    statuses: ['Formulário', 'Diagnóstico', 'Proposta', 'Implantação'],
    render,
  });
}
