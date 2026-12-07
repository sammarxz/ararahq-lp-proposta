import { ref, refs } from '../core/dom.js';
import { lightUp, setStatusPill } from './card-states.js';
import { createSteppedCardScene } from './stepped-card.js';

/**
 * 07 · Agentes de IA.
 *
 * Uma única conversa avança pelas quatro etapas, vista no celular do cliente:
 * o agente atende, cobra com Pix, agenda a montagem e, quando o pedido foge do
 * roteiro, passa para o time com um resumo.
 *
 * Cada linha da conversa marca em `data-at` quando entra, no formato
 * etapa.progresso (1.48 = etapa 2, a 48% dela). Pouco antes de cada resposta
 * da empresa, o cabeçalho mostra "digitando…".
 */

const PIX_PAID_AT = 1.62;
const SLOT_PICKED_AT = 2.52;
const HANDOFF_AT = 3.2;
const TYPING_LEAD = 0.14;

export function createAgentsScene(root, env) {
  const lines = refs(root, 'line');
  const presence = ref(root, 'status');
  const pixStatus = ref(root, 'pixStatus');
  const slots = refs(root, 'slot');
  const handoff = ref(root, 'handoff');
  const entersAt = lines.map((line) => Number(line.dataset.at));
  const repliesAt = lines.filter((line) => line.dataset.from === 'business').map((line) => Number(line.dataset.at));

  function render(step, local) {
    const position = step + local;

    lines.forEach((line, k) => line.classList.toggle('is-visible', position >= entersAt[k]));
    handoff.classList.toggle('is-visible', position >= HANDOFF_AT);

    const typing = repliesAt.some((at) => position >= at - TYPING_LEAD && position < at);
    presence.classList.toggle('is-typing', typing);
    if (typing) presence.textContent = 'digitando…';

    if (position >= PIX_PAID_AT) setStatusPill(pixStatus, 'Pago', 'ok');
    else setStatusPill(pixStatus, 'Aguardando');
    lightUp(slots, position, () => SLOT_PICKED_AT);

    return [
      [local > 0.45, 'Agente de atendimento', 'Respondeu com os dados do pedido'],
      [local > 0.66, 'Pix recebido', 'R$ 189,90 confirmados na conversa'],
      [local > 0.82, 'Agenda', 'Montagem marcada para quinta, 14h'],
      [local > 0.8, 'Lucas, do suporte', 'Assumiu com o histórico e o resumo'],
    ][step];
  }

  return createSteppedCardScene(root, env, {
    starts: [0.04, 0.27, 0.5, 0.73],
    end: 0.94,
    titles: ['Atendimento', 'Cobrança com Pix', 'Agendamento', 'Passagem para o time'],
    statuses: ['online', 'online', 'online', 'online'],
    render,
  });
}
