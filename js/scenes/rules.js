import { ref, refs, setText } from '../core/dom.js';
import { clamp, easeInOutCubic, formatNumber, lerp, progressIn } from '../core/math.js';
import { fitCardToStage } from '../core/stage-fit.js';
import { createToast } from '../components/toast.js';
import { lightUp, setStatusPill, toggleSteps } from './card-states.js';

/**
 * 03 · Por que o número cai.
 *
 * Regra 01: a semana enche de bloqueios e denúncias, a nota cai e as pausas
 * acendem. Regra 02: três números enchem o mesmo limite do portfólio, que
 * depois sobe pelos degraus.
 */

const SECOND_RULE_AT = 0.52;
const WEEK_DAYS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
const EVENTS_PER_DAY = [0, 1, 1, 2, 2, 3, 4];
const EVENT_LABELS = ['bloqueio', 'denúncia', 'silenciado', 'arquivado'];
const TIERS = [250, 2000, 10000, 100000, Infinity];
const TIER_LABELS = ['250', '2.000', '10.000', '100.000', 'Ilimitado'];
const SHARE = [0.45, 0.35, 0.2];
const CARD_WIDTH = 440;
const PAUSE_AT = [0.78, 0.88, 0.97];

function buildWeek(container) {
  let n = 0;
  container.innerHTML = WEEK_DAYS.map((day, i) => {
    const events = Array.from({ length: EVENTS_PER_DAY[i] }, () => {
      const label = EVENT_LABELS[n % EVENT_LABELS.length];
      n += 1;
      return `<span class="week__event">${label}</span>`;
    }).join('');
    return `<div class="week__day">${events}<span class="week__label">${day}</span></div>`;
  }).join('');

  return {
    days: [...container.querySelectorAll('.week__day')],
    events: [...container.querySelectorAll('.week__event')],
  };
}

export function createRulesScene(root, { isMobile }) {
  const stage = ref(root, 'stage');
  const cards = ref(root, 'cards');
  const cardWeek = ref(root, 'cardWeek');
  const cardLimit = ref(root, 'cardLimit');
  const steps = refs(root, 'step');
  const badgeKey = ref(root, 'badgeKey');
  const badgeLabel = ref(root, 'badgeLabel');
  const needle = ref(root, 'needle');
  const pauses = refs(root, 'pause');
  const pillWeek = ref(root, 'pillWeek');
  const pillLimit = ref(root, 'pillLimit');
  const counts = refs(root, 'count');
  const usage = refs(root, 'usage');
  const used = ref(root, 'used');
  const cap = ref(root, 'cap');
  const tiers = refs(root, 'tier');
  const week = buildWeek(ref(root, 'week'));
  const toast = createToast(ref(root, 'toast'));

  function fit() {
    cards.style.height = 'auto';
    const height = Math.max(cardWeek.offsetHeight, cardLimit.offsetHeight);
    cards.style.height = `${height}px`;
    fitCardToStage({ stage, body: cards, isMobile, width: CARD_WIDTH, height });
  }

  function updateWeekCard(progress) {
    const amount = progressIn(progress, 0.04, 0.46);
    const shown = Math.floor(clamp(amount / 0.72) * week.events.length + 0.0001);
    lightUp(week.events, shown, (i) => i);
    week.days.forEach((day, i) => day.classList.toggle('is-active', amount >= (i / 7) * 0.72));

    const quality = clamp((shown / week.events.length) * 1.05);
    needle.style.left = `${lerp(16, 86, quality)}%`;

    const paused = PAUSE_AT.map((limit) => amount > limit);
    lightUp(pauses, amount, (i) => PAUSE_AT[i]);

    if (paused[2]) setStatusPill(pillWeek, 'Desativado', 'off');
    else if (paused[1]) setStatusPill(pillWeek, 'Pausado · 6 h', 'bad');
    else if (paused[0]) setStatusPill(pillWeek, 'Pausado · 3 h', 'bad');
    else if (quality > 0.66) setStatusPill(pillWeek, 'Nota baixa', 'bad');
    else setStatusPill(pillWeek, 'Ativo', 'ok');

    return paused;
  }

  function updateLimitCard(progress) {
    const amount = progressIn(progress, 0.56, 0.95);
    const fill = easeInOutCubic(progressIn(amount, 0.02, 0.5));
    const tier = Math.min(4, Math.floor(progressIn(amount, 0.6, 0.98) * 5));
    const limit = TIERS[tier];
    const total = Math.round(250 * fill);
    const [a, b] = SHARE.map((share) => Math.round(total * share));

    setText(counts[0], String(a));
    setText(counts[1], String(b));
    setText(counts[2], String(total - a - b));
    setText(used, formatNumber(total));
    setText(cap, TIER_LABELS[tier]);

    const fraction = limit === Infinity ? 0.04 : total / limit;
    usage.forEach((part, i) => {
      part.style.width = `${(fraction * SHARE[i] * 100).toFixed(2)}%`;
    });
    tiers.forEach((step, i) => {
      step.classList.toggle('is-passed', i < tier);
      step.classList.toggle('is-current', i === tier);
    });

    const raised = amount > 0.6;
    if (raised) setStatusPill(pillLimit, tier === 4 ? 'Ilimitado' : 'Subiu de degrau', 'ok');
    else if (fill >= 0.999) setStatusPill(pillLimit, 'Limite atingido', 'bad');
    else setStatusPill(pillLimit, 'Dentro do limite', 'ok');

    return { full: fill >= 0.999, raised };
  }

  function update(progress) {
    const second = progress >= SECOND_RULE_AT;
    const finished = progress > 0.94;

    toggleSteps(
      steps,
      (k) => !finished && k === (second ? 1 : 0),
      (k) => finished || (second && k === 0),
    );

    setText(badgeKey, second ? 'Regra 02' : 'Regra 01');
    setText(badgeLabel, second ? 'Limite do portfólio · janela móvel de 24 h' : 'Nota de qualidade · últimos 7 dias');
    cardWeek.classList.toggle('is-leaving', second);
    cardLimit.classList.toggle('is-waiting', !second);

    const [pause3, pause6, disabled] = updateWeekCard(progress);
    const limit = updateLimitCard(progress);

    if (!second) {
      const text = disabled ? 'Modelo desativado na terceira vez' : pause6 ? 'Modelo pausado por 6 horas' : 'Modelo pausado por 3 horas';
      toast.set(pause3, 'warn', 'Meta', text);
    } else if (limit.raised) {
      toast.set(limit.full, 'ok', 'Limite do portfólio', 'O limite subiu de degrau');
    } else {
      toast.set(limit.full, 'warn', 'Meta', 'Limite do portfólio atingido');
    }
  }

  return { el: root, fit, update, stepStarts: [0, SECOND_RULE_AT] };
}
