import { phaseAt, progressIn } from '../core/math.js';

/**
 * Estados compartilhados pelas cenas com passos e pelos cards dos palcos.
 */

/**
 * Passo atual e o progresso dentro dele.
 * @param {number} progress
 * @param {number[]} starts  início de cada passo
 * @param {number} end       fim do último passo
 */
export function stepAt(progress, starts, end) {
  const step = Math.max(0, phaseAt(progress, starts));
  return { step, local: progressIn(progress, starts[step], starts[step + 1] || end) };
}

/**
 * Marca itens de lista como ativos/concluídos.
 * @param {HTMLElement[]} items
 * @param {(index: number) => boolean} isActive
 * @param {(index: number) => boolean} isDone
 */
export function toggleSteps(items, isActive, isDone) {
  items.forEach((item, k) => {
    item.classList.toggle('is-active', isActive(k));
    item.classList.toggle('is-done', isDone(k));
  });
}

/** Lista que avança em sequência: o passo atual fica ativo e os anteriores, concluídos. */
export function toggleSequence(items, current, finished = false) {
  toggleSteps(
    items,
    (k) => !finished && k === current,
    (k) => finished || k < current,
  );
}

/** Marca a etapa ativa nas abas do card e troca o painel visível. */
export function activateTabs(tabs, panels, active) {
  toggleSequence(tabs, active);
  panels.forEach((panel, k) => {
    panel.classList.toggle('is-past', k < active);
    panel.classList.toggle('is-active', k === active);
  });
}

/** Progresso de uma etapa: completa depois dela, `local` durante, zero antes. */
export const stageAmount = (step, index, local) => (step > index ? 1 : step === index ? local : 0);

/** Acende cada item quando `amount` passa do seu limite. */
export function lightUp(items, amount, threshold) {
  items.forEach((item, k) => item.classList.toggle('is-on', amount > threshold(k)));
}

/**
 * Troca texto e cor de uma pílula de status.
 * @param {'ok'|'bad'|'off'|''} modifier  vazio deixa a pílula neutra
 */
export function setStatusPill(pill, text, modifier = '') {
  if (pill.textContent === text) return;
  pill.textContent = text;
  pill.className = modifier ? `status-pill status-pill--${modifier}` : 'status-pill';
}
