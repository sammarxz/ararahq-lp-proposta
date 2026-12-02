import { ref, refs, setText } from '../core/dom.js';
import { clamp, easeInOutCubic, lerp, phaseAt, progressIn } from '../core/math.js';
import { fitCardToStage } from '../core/stage-fit.js';
import { createToast } from '../components/toast.js';
import { toggleSteps } from './card-states.js';

/**
 * 02 · Antes da Arara.
 *
 * O card do número passa pelos três atalhos: a API não oficial (o card treme,
 * perde a nota e é banido), a lista comprada (contatos chovem, a nota cai) e a
 * troca de plataforma (sai como A, volta como B e cai do mesmo jeito).
 */

const STEP_STARTS = [0.05, 0.34, 0.63];
const STEP_LENGTH = 0.28;
const SHORTCUTS = ['Migrar para API não oficial', 'Comprar uma lista maior', 'Trocar de plataforma'];
const STAMPS = ['Banimento', 'Derruba a nota', 'Mesmo problema'];
const TOASTS = [
  ['Meta', 'Sem acesso à nota de qualidade do número'],
  ['Meta', 'Bloqueios e denúncias subindo nos últimos dias'],
  ['Plataforma B', 'Modelo importado com o mesmo texto e o mesmo ritmo'],
];
const BASE_SENDS = [38, 44, 50, 56, 62, 70, 78];
const DROP_COUNT = 26;

const needlePosition = (k) => `${lerp(16, 84, clamp(k))}%`;

/** Contatos da lista comprada: posição, atraso e tamanho fixos para a cena ser previsível. */
function buildDrops(container) {
  container.innerHTML = '<span class="number-card__drop"></span>'.repeat(DROP_COUNT);
  return [...container.children].map((el, i) => ({
    el,
    x: 6 + ((i * 37) % 88),
    delay: ((i * 13) % 10) / 10,
    scale: 0.6 + ((i * 7) % 5) / 10,
  }));
}

export function createShortcutsScene(root, { isMobile }) {
  const stage = ref(root, 'stage');
  const card = ref(root, 'card');
  const sheet = ref(root, 'sheet');
  const steps = refs(root, 'step');
  const badge = ref(root, 'badge');
  const badgeLabel = ref(root, 'badgeLabel');
  const needle = ref(root, 'needle');
  const status = ref(root, 'status');
  const meter = ref(root, 'meter');
  const meterLabels = ref(root, 'meterLabels');
  const noAccess = ref(root, 'noAccess');
  const stamp = ref(root, 'stamp');
  const platform = ref(root, 'platform');
  const same = ref(root, 'same');
  const sparkline = ref(root, 'sparkline');
  const sparkBars = [...sparkline.children];
  const drops = buildDrops(ref(root, 'rain'));
  const toast = createToast(ref(root, 'toast'));

  let scale = 1;
  let offsetY = 0;

  function fit() {
    card.style.transform = 'none';
    ({ scale, offsetY } = fitCardToStage({
      stage,
      body: card,
      isMobile,
      width: isMobile ? card.offsetWidth : card.offsetWidth + 24,
      reserved: 92,
      heightPad: 16,
      apply: false,
    }));
  }

  function update(progress) {
    const step = phaseAt(progress, STEP_STARTS);
    const local = step < 0 ? 0 : progressIn(progress, STEP_STARTS[step], STEP_STARTS[step] + STEP_LENGTH);
    const current = Math.max(0, step);

    toggleSteps(
      steps,
      (k) => k === step,
      (k) => k < step || (k === step && local > 0.72),
    );

    setText(badgeLabel, SHORTCUTS[current]);
    badge.style.opacity = step < 0 ? 0 : 1;
    const badgeY = step < 0 ? -8 : local < 0.12 ? -(1 - local / 0.12) * 10 : 0;
    badge.style.transform = `translate(-50%, ${badgeY}px)`;

    const state = {
      shiftX: 0,
      opacity: 1,
      gray: 0,
      needle: 0,
      noAccess: false,
      bad: false,
      stamped: false,
      status: 'Qualidade alta',
      platform: false,
      platformName: 'Plataforma A',
      same: false,
      sends: BASE_SENDS.slice(),
      sendsBad: false,
    };

    drops.forEach((drop) => {
      drop.el.style.opacity = 0;
    });

    if (step === 0) {
      // API não oficial: treme, perde o acesso à nota, é banido e os envios zeram
      const shake = progressIn(local, 0.28, 0.48);
      state.shiftX = shake > 0 && shake < 1 ? Math.sin(shake * Math.PI * 10) * 10 * (1 - shake) : 0;
      state.noAccess = local > 0.42;
      if (state.noAccess) {
        state.status = 'Sem acesso à nota';
        state.bad = true;
      }
      state.stamped = local > 0.62;
      state.gray = progressIn(local, 0.62, 0.8) * 0.9;
      if (state.stamped) state.status = 'Banido';
      const drain = progressIn(local, 0.6, 0.78);
      state.sends = BASE_SENDS.map((h, k) => lerp(h, 3, clamp(drain * 1.6 - (6 - k) * 0.08)));
      state.sendsBad = local > 0.42;
    }

    if (step === 1) {
      // lista maior: contatos chovem, os envios disparam e a nota cai
      drops.forEach((drop) => {
        const t = progressIn(local, 0.14 + drop.delay * 0.22, 0.34 + drop.delay * 0.22);
        if (t <= 0 || t >= 1) return;
        drop.el.style.opacity = 1;
        drop.el.style.left = `${drop.x}%`;
        drop.el.style.top = `${lerp(-14, 60 + drop.scale * 25, easeInOutCubic(t))}%`;
        drop.el.style.transform = `scale(${drop.scale})`;
      });
      const rise = progressIn(local, 0.18, 0.4);
      const fall = progressIn(local, 0.5, 0.7);
      state.sends = BASE_SENDS.map((h, k) => {
        const high = lerp(h, 96, rise * (k >= 4 ? 1 : 0.5));
        return k >= 5 ? lerp(high, k === 6 ? 10 : 24, fall) : high;
      });
      state.needle = progressIn(local, 0.42, 0.66);
      if (state.needle > 0.5) {
        state.status = 'Nota baixa';
        state.bad = true;
        state.sendsBad = true;
      }
      state.stamped = local > 0.7;
    }

    if (step === 2) {
      // troca de plataforma: sai como A, volta como B, mesmo texto, mesma queda
      state.platform = true;
      const leave = progressIn(local, 0.12, 0.26);
      const arrive = progressIn(local, 0.3, 0.44);
      if (local < 0.28) {
        state.shiftX = -easeInOutCubic(leave) * 160;
        state.opacity = 1 - leave;
        state.needle = 1;
        state.status = 'Nota baixa';
        state.bad = true;
        state.sendsBad = true;
        state.sends = [40, 46, 50, 96, 98, 24, 10];
      } else {
        state.shiftX = (1 - easeInOutCubic(arrive)) * 160;
        state.opacity = arrive;
        state.platformName = 'Plataforma B';
        state.same = local > 0.48;
        state.needle = progressIn(local, 0.52, 0.72);
        const fall = progressIn(local, 0.52, 0.72);
        state.sends = BASE_SENDS.map((h, k) => (k >= 5 ? lerp(h, k === 6 ? 10 : 24, fall) : h));
        state.bad = state.needle > 0.5;
        state.status = state.bad ? 'Nota baixa' : 'Qualidade alta';
        state.sendsBad = state.bad;
      }
      state.stamped = local > 0.76;
    }

    card.style.transform = `translate(${state.shiftX}px, ${offsetY}px) scale(${scale})`;
    card.style.opacity = state.opacity;
    sheet.style.filter = `grayscale(${state.gray})`;

    needle.style.left = needlePosition(state.needle);
    meter.style.opacity = state.noAccess ? 0 : 1;
    meterLabels.style.opacity = state.noAccess ? 0 : 1;
    noAccess.style.opacity = state.noAccess ? 1 : 0;

    setText(status, state.status);
    status.classList.toggle('is-bad', state.bad);

    platform.style.opacity = state.platform ? 1 : 0;
    setText(platform, state.platformName);
    same.style.opacity = state.same ? 1 : 0;

    sparkBars.forEach((bar, k) => {
      bar.style.height = `${state.sends[k].toFixed(1)}%`;
    });
    sparkline.classList.toggle('is-bad', state.sendsBad);

    setText(stamp, STAMPS[current]);
    stamp.classList.toggle('is-on', state.stamped);

    const [title, text] = TOASTS[current];
    toast.set(step >= 0 && local > 0.36 && local < 0.97, 'warn', title, text);
  }

  return { el: root, fit, update, stepStarts: STEP_STARTS };
}
