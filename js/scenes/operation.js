import { ref, refs, setText } from '../core/dom.js';
import { easeInOutCubic, easeOutCubic, formatNumber, progressIn } from '../core/math.js';
import { lightUp, setStatusPill, stageAmount } from './card-states.js';
import { createSteppedCardScene } from './stepped-card.js';

/**
 * 04 · Como a Arara opera.
 *
 * Antes do envio (dimensionamento e modelo aprovado), no envio (custo e filas),
 * depois do envio (leitura) e todos os dias (o plantão troca o número).
 */

const SIZING = [0.82, 0.46, 0.64, 0.58];
const READOUT = [96, 71, 4];
const ESTIMATED_COST = 3012.5;
const MODEL_STATES = [
  ['Em análise', ''],
  ['Reprovado', 'bad'],
  ['Refeito', ''],
  ['Aprovado', 'ok'],
];

function buildLanes(lanes) {
  lanes.forEach((lane) => {
    const count = Number(lane.dataset.laneCount);
    const duration = Number(lane.dataset.laneDuration);
    lane.innerHTML = Array.from(
      { length: count },
      (_, i) => `<span class="lanes__message" style="animation-duration:${duration}s;animation-delay:${(-i * duration) / count}s"></span>`,
    ).join('');
  });
}

export function createOperationScene(root, env) {
  const sizing = refs(root, 'sizing');
  const model = ref(root, 'model');
  const flow = refs(root, 'flow');
  const cost = ref(root, 'cost');
  const confirm = ref(root, 'confirm');
  const readFills = refs(root, 'readFill');
  const readValues = refs(root, 'readValue');
  const replaced = ref(root, 'replaced');
  const replacement = ref(root, 'replacement');
  const checks = refs(root, 'check');

  buildLanes(refs(root, 'lane'));

  function render(step, local) {
    // antes: dimensionamento e modelo
    const before = stageAmount(step, 0, local);
    sizing.forEach((bar, k) => {
      const width = SIZING[k] * 100 * easeInOutCubic(progressIn(before, 0.05 + k * 0.06, 0.4 + k * 0.06));
      bar.style.width = `${width.toFixed(1)}%`;
    });
    const modelStage = step > 0 || before > 0.82 ? 2 : before > 0.66 ? 1 : before > 0.5 ? 0 : -1;
    flow.forEach((pill, k) => {
      const modifier = k === modelStage ? (k === 0 ? 'bad' : 'ok') : '';
      pill.className = modifier ? `status-pill status-pill--${modifier}` : 'status-pill';
    });
    setStatusPill(model, ...MODEL_STATES[modelStage + 1]);

    // no envio: custo, confirmar e filas
    const sending = stageAmount(step, 1, local);
    setText(cost, formatNumber(ESTIMATED_COST * easeOutCubic(progressIn(sending, 0.05, 0.45)), 2));
    confirm.classList.toggle('is-pressed', sending > 0.5 && sending < 0.58);
    confirm.classList.toggle('is-sent', sending >= 0.58);
    setText(confirm, sending >= 0.58 ? 'Enviando' : 'Confirmar envio');

    // depois: leitura do envio
    const after = stageAmount(step, 2, local);
    READOUT.forEach((value, k) => {
      const shown = value * easeOutCubic(progressIn(after, 0.08 + k * 0.1, 0.6 + k * 0.1));
      readFills[k].style.width = `${shown.toFixed(1)}%`;
      setText(readValues[k], `${Math.round(shown)}%`);
    });

    // todos os dias: o plantão troca o número e confere antes do disparo
    const daily = step === 3 ? local : 0;
    replaced.classList.toggle('is-out', daily > 0.4);
    replacement.classList.toggle('is-in', daily > 0.5);
    lightUp(checks, daily, (k) => 0.68 + k * 0.14);

    return [
      [before > 0.82, 'Meta', 'Modelo aprovado'],
      [sending > 0.6, 'Campanha', 'Enviando pela fila de campanhas'],
      [after > 0.7, 'Relatório', 'Leitura do envio pronta'],
      [daily > 0.5, 'Plantão da Arara', 'Número trocado e limite pedido à Meta'],
    ][step];
  }

  return createSteppedCardScene(root, env, {
    starts: [0.04, 0.28, 0.52, 0.72],
    end: 0.94,
    titles: ['Antes do envio', 'No envio', 'Depois do envio', 'Todos os dias'],
    statuses: ['Em preparo', 'Pronta para envio', 'Enviada', 'Plantão ativo'],
    render,
  });
}
