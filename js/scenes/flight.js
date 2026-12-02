import { appendDividers, ref, refs } from '../core/dom.js';
import { clamp, easeInOutCubic, easeOutCubic, lerp, phaseAt, progressIn } from '../core/math.js';

/**
 * 02 · O dia em que o número para.
 *
 * O avião de papel sai às 09:00 (esquerda para a direita), volta às 11:30 com
 * as respostas (direita para a esquerda) e às 15:10 decola, perde sustentação
 * e cai. O parágrafo e a régua de horários avançam junto.
 */

// início de cada fase: 09:00, 11:30, 15:10, dia seguinte (antes de .10 só a frase de abertura)
const PHASES = [0.1, 0.36, 0.6, 0.86];
const OPENING_END = 0.085;
const OFFSCREEN = 70;

// altura das barras de envio em cada horário e quais delas ficam destacadas
const BARS = [
  [2, 3, 3, 4, 5, 5, 6, 7, 8, 9, 10, 12, 13, 14],
  [12, 11, 13, 12, 14, 13, 12, 13, 14, 13, 12, 14, 13, 14],
  [13, 14, 13, 12, 14, 13, 12, 3, 1, 1, 1, 1, 1, 1],
  [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
];
const HIGHLIGHT = [[11, 12, 13], [10, 11, 12, 13], [7, 8, 9, 10, 11, 12, 13], []];
const HIGHLIGHT_COLOR = ['#136F7A', '#1C99A7', '#D99A2B', ''];

const phaseEnd = (index) => PHASES[index + 1] || 1;

/** Quebra cada trecho do parágrafo em palavras e define quando cada uma aparece. */
function prepareReading(paragraph) {
  const items = [];

  [...paragraph.querySelectorAll('[data-phase]')].forEach((segment) => {
    const phase = Number(segment.dataset.phase);

    if (segment.classList.contains('reading__time')) {
      items.push({ el: segment, phase, isTime: true });
      return;
    }

    const fragment = document.createDocumentFragment();
    segment.textContent
      .trim()
      .split(/\s+/)
      .forEach((text, i) => {
        if (i) fragment.append(' ');
        const word = document.createElement('span');
        word.className = 'reading__word';
        word.textContent = text;
        fragment.append(word);
        items.push({ el: word, phase, isTime: false });
      });
    segment.replaceWith(fragment);
  });

  const opening = items.filter((item) => item.phase === -1);
  opening.forEach((item, i) => {
    item.revealAt = 0.004 + (i / opening.length) * OPENING_END;
  });

  PHASES.forEach((start, phase) => {
    const span = phaseEnd(phase) - start;
    const words = items.filter((item) => item.phase === phase && !item.isTime);
    words.forEach((item, i) => {
      item.revealAt = start + (i / words.length) * span * 0.45;
    });
    items
      .filter((item) => item.phase === phase && item.isTime)
      .forEach((item) => {
        item.revealAt = start + span * 0.45 + 0.004;
      });
  });

  return items;
}

function buildBars(slots) {
  return slots.map((slot, i) => {
    const container = slot.querySelector('.timeline__bars');
    container.innerHTML = BARS[i]
      .map((value, k) => {
        const color = HIGHLIGHT[i].includes(k) ? `background:${HIGHLIGHT_COLOR[i]}` : '';
        return `<span class="timeline__bar" style="height:${value * 3}px;${color}"></span>`;
      })
      .join('');
    return [...container.children];
  });
}

export function createFlightScene(root) {
  const lane = ref(root, 'lane');
  const plane = ref(root, 'plane');
  const impact = ref(root, 'impact');
  const question = ref(root, 'question');
  const [trailOut, trailBack, trailFall] = refs(root, 'trail');
  const timeline = ref(root, 'timeline');
  const slots = refs(root, 'slot');

  const reading = prepareReading(ref(root, 'reading'));
  const bars = buildBars(slots);
  const dividers = appendDividers(timeline, 'timeline__divider');

  let laneWidth = 0;
  let laneHeight = 0;
  let lastAngle = 0;

  // 09:00: sai subindo em linha reta
  const outbound = (t) => ({ x: lerp(-OFFSCREEN, laneWidth + OFFSCREEN, t), y: lerp(laneHeight * 0.78, laneHeight * 0.22, t) });

  // 11:30: a resposta volta em linha reta
  const inbound = (t) => ({ x: lerp(laneWidth + OFFSCREEN, -OFFSCREEN, t), y: lerp(laneHeight * 0.18, laneHeight * 0.6, t) });

  // 15:10: decola, perde sustentação e cai
  const CLIMB_END = 0.5;
  const STALL_END = 0.64;
  const crash = (t) => {
    const apexX = laneWidth * 0.55;
    const apexY = laneHeight * 0.1;
    if (t < CLIMB_END) {
      const k = easeOutCubic(t / CLIMB_END);
      return { x: lerp(-OFFSCREEN, apexX, k), y: lerp(laneHeight * 0.9, apexY, k), stage: 'climb', k };
    }
    if (t < STALL_END) {
      const k = (t - CLIMB_END) / (STALL_END - CLIMB_END);
      return { x: apexX + k * laneWidth * 0.025, y: apexY - Math.sin(k * Math.PI) * 10, stage: 'stall', k };
    }
    const k = (t - STALL_END) / (1 - STALL_END);
    return { x: apexX + laneWidth * 0.025 + k * laneWidth * 0.07, y: lerp(apexY, laneHeight - 10, k * k), stage: 'fall', k };
  };

  const pathOf = (curve, t, samples = 40) => {
    let d = '';
    for (let i = 0; i <= samples; i += 1) {
      const point = curve((t * i) / samples);
      d += `${i ? 'L' : 'M'}${point.x.toFixed(1)} ${point.y.toFixed(1)}`;
    }
    return d;
  };

  /** Ângulo da tangente: o bico do avião segue o caminho. */
  const headingOf = (curve, t, ease = (x) => x) => {
    const before = curve(ease(Math.max(0, t - 0.004)));
    const after = curve(ease(Math.min(1, t + 0.004)));
    return Math.atan2(after.y - before.y, after.x - before.x);
  };

  function placePlane(x, y, angle, roll, squash = 1) {
    plane.style.transform = `translate(${x}px,${y}px) rotate(${angle}rad) rotateX(${roll}deg) scale(1,${squash})`;
  }

  function updatePlane(progress) {
    const a = progressIn(progress, PHASES[0], PHASES[1] - 0.03);
    const b = progressIn(progress, PHASES[1], PHASES[2] - 0.03);
    const c = progressIn(progress, PHASES[2], PHASES[3] - 0.02);

    trailOut.setAttribute('d', a > 0 ? pathOf(outbound, easeInOutCubic(a)) : '');
    trailOut.style.opacity = progress < PHASES[1] ? 1 : 0.22;
    trailBack.setAttribute('d', b > 0 ? pathOf(inbound, easeInOutCubic(b)) : '');
    trailBack.style.opacity = progress < PHASES[2] ? 1 : 0.22;
    trailFall.setAttribute('d', c > 0 ? pathOf(crash, c) : '');

    let position;
    let angle = 0;
    let roll = 0;
    let squash = 1;
    let visible = true;

    if (progress < PHASES[1]) {
      position = outbound(easeInOutCubic(a));
      angle = headingOf(outbound, a, easeInOutCubic);
      roll = Math.sin(a * Math.PI) * 22;
      visible = a > 0 && a < 1;
    } else if (progress < PHASES[2]) {
      position = inbound(easeInOutCubic(b));
      angle = headingOf(inbound, b, easeInOutCubic);
      roll = -Math.sin(b * Math.PI) * 22;
      visible = b > 0 && b < 1;
    } else {
      position = crash(c);
      angle = headingOf(crash, Math.min(c, 0.995));
      if (position.stage === 'climb') roll = Math.sin(position.k * Math.PI) * 14;
      else if (position.stage === 'stall') roll = Math.sin(position.k * Math.PI * 4) * 26;
      else roll = position.k * 360;
      if (c >= 1) {
        angle = 0;
        roll = 0;
        squash = 0.8;
        position = { x: position.x, y: laneHeight - 12 };
      }
      visible = c > 0;
    }

    // suaviza viradas bruscas (como no topo do estol) sem tirar o bico do caminho
    let turn = angle - lastAngle;
    while (turn > Math.PI) turn -= Math.PI * 2;
    while (turn < -Math.PI) turn += Math.PI * 2;
    if (Math.abs(turn) < 1.2) angle = lastAngle + turn * 0.6;
    lastAngle = angle;

    placePlane(position.x, position.y, angle, roll, squash);
    plane.style.opacity = visible ? 1 : 0;

    const crashed = c >= 0.98;
    impact.style.left = `${position.x}px`;
    impact.style.top = `${laneHeight - 4}px`;
    impact.style.opacity = crashed && progress < PHASES[3] + 0.06 ? 1 : 0;
    impact.style.transform = `scale(${crashed ? 1 : 0.4})`;

    question.style.left = `${position.x}px`;
    question.style.top = `${laneHeight - 12}px`;
    question.classList.toggle('is-visible', progress >= PHASES[3] + 0.02);
  }

  function updateReading(progress, phase) {
    reading.forEach((item) => {
      item.el.classList.toggle('is-shown', progress >= item.revealAt);
      if (item.isTime) item.el.classList.toggle('is-active', item.phase === phase);
      else if (item.phase >= 0) item.el.classList.toggle('is-past', item.phase < phase);
    });
  }

  function updateTimeline(progress, phase) {
    const slotProgress = (i) => (i < phase ? 1 : i === phase ? progressIn(progress, PHASES[i], phaseEnd(i) - 0.04) : 0);

    const line = [0, 1, 2, 3].reduce((sum, i) => sum + slotProgress(i) / 4, 0);
    timeline.style.setProperty('--line-progress', line.toFixed(4));
    dividers.forEach((divider, j) => {
      divider.style.transform = `scaleY(${progressIn(progress, PHASES[j + 1], PHASES[j + 1] + 0.05).toFixed(3)})`;
    });

    slots.forEach((slot, i) => {
      slot.classList.toggle('is-active', i === phase);
      slot.classList.toggle('is-seen', i < phase);
      const amount = slotProgress(i);
      bars[i].forEach((bar, k, all) => {
        bar.style.transform = `scaleY(${clamp(amount * all.length - k + 1) * 0.92 + 0.08})`;
      });
    });
  }

  return {
    el: root,
    fit() {
      laneWidth = lane.clientWidth;
      laneHeight = lane.clientHeight;
    },
    update(progress) {
      const phase = phaseAt(progress, PHASES);
      updatePlane(progress);
      updateReading(progress, phase);
      updateTimeline(progress, phase);
    },
  };
}
