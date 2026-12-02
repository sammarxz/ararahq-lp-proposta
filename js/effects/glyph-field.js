import { clamp, smoothstep } from '../core/math.js';

/**
 * Campo de ícones de mensagem em meio-tom.
 *
 * A página inteira usa a mesma linguagem: conforme a intensidade sobe, cada
 * célula vira ponto, círculo, ✓, ✓✓, balão vazado e balão cheio.
 */

export const GLYPH = Object.freeze({ DOT: 0, RING: 1, CHECK: 2, DOUBLE_CHECK: 3, BUBBLE: 4, BUBBLE_FILLED: 5 });

/**
 * Desenha um ícone centrado em (x, y) numa célula de tamanho `size`.
 * @param {CanvasRenderingContext2D} ctx
 */
export function drawGlyph(ctx, kind, x, y, size) {
  if (kind === GLYPH.DOT) {
    const dot = size * 0.145;
    ctx.fillRect(x - dot / 2, y - dot / 2, dot, dot);
    return;
  }

  ctx.beginPath();

  if (kind === GLYPH.RING) {
    ctx.arc(x, y, size * 0.24, 0, Math.PI * 2);
    ctx.stroke();
    return;
  }

  if (kind === GLYPH.CHECK) {
    ctx.moveTo(x - size * 0.28, y);
    ctx.lineTo(x - size * 0.07, y + size * 0.2);
    ctx.lineTo(x + size * 0.3, y - size * 0.22);
    ctx.stroke();
    return;
  }

  if (kind === GLYPH.DOUBLE_CHECK) {
    ctx.moveTo(x - size * 0.42, y);
    ctx.lineTo(x - size * 0.23, y + size * 0.19);
    ctx.lineTo(x + size * 0.1, y - size * 0.21);
    ctx.moveTo(x - size * 0.02, y + size * 0.13);
    ctx.lineTo(x + size * 0.05, y + size * 0.19);
    ctx.lineTo(x + size * 0.4, y - size * 0.21);
    ctx.stroke();
    return;
  }

  // balão de conversa com a pontinha no canto inferior esquerdo
  const width = size * 0.78;
  const height = size * 0.52;
  const left = x - width / 2;
  const top = y - height / 2 - size * 0.08;

  if (ctx.roundRect) ctx.roundRect(left, top, width, height, size * 0.13);
  else ctx.rect(left, top, width, height);

  ctx.moveTo(left + width * 0.2, top + height);
  ctx.lineTo(left + width * 0.12, top + height + size * 0.2);
  ctx.lineTo(left + width * 0.42, top + height);

  if (kind === GLYPH.BUBBLE_FILLED) ctx.fill();
  else ctx.stroke();
}

const glyphFor = (value, steps) => {
  for (let i = 0; i < steps.length; i += 1) {
    if (value < steps[i]) return i;
  }
  return GLYPH.BUBBLE_FILLED;
};

/**
 * @typedef {object} GlyphFieldOptions
 * @property {number} cell                   tamanho da célula em px
 * @property {(x: number, y: number, t: number, w: number, h: number) => number|null} intensity
 *           intensidade de 0 a 1 em cada célula (null pula a célula)
 * @property {number} threshold              abaixo disso a célula fica vazia
 * @property {number[]} steps                limites entre os tipos de ícone
 * @property {(v: number) => string} color
 * @property {(v: number) => number} alpha
 * @property {number} [lineWidth]
 * @property {number} [frameInterval]        ms entre quadros
 * @property {HTMLElement} [host]            elemento observado (visibilidade e ponteiro)
 * @property {'local'|'global'} [pointer]    'local' segue o ponteiro só sobre o host,
 *                                           'global' segue o ponteiro na janela toda
 * @property {(v: number, distance: number) => { value: number, push: number }} [onPointer]
 * @property {number} [pointerRadius]
 * @property {boolean} [isStatic]            desenha uma vez e não anima
 */

/**
 * Cria um campo animado num <canvas>. Só anima enquanto está na tela.
 * @param {HTMLCanvasElement} canvas
 * @param {GlyphFieldOptions} options
 */
export function createGlyphField(canvas, options) {
  const {
    cell,
    intensity,
    threshold,
    steps,
    color,
    alpha,
    lineWidth = 1,
    frameInterval = 40,
    host = canvas,
    pointer = 'local',
    onPointer,
    pointerRadius = 160,
    isStatic = false,
  } = options;

  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  let running = false;
  let lastPaint = 0;

  // posição do ponteiro: alvo e posição suavizada (coordenadas do canvas)
  const OUTSIDE = -9999;
  const target = { x: OUTSIDE, y: OUTSIDE };
  const smoothed = { x: OUTSIDE, y: OUTSIDE };
  const client = { x: OUTSIDE, y: OUTSIDE };

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    width = rect.width;
    height = rect.height;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = lineWidth;
  }

  function pointerPosition() {
    if (pointer === 'global') {
      const rect = canvas.getBoundingClientRect();
      return { x: client.x - rect.left, y: client.y - rect.top };
    }
    return smoothed;
  }

  function paint(time) {
    ctx.clearRect(0, 0, width, height);
    const cursor = pointerPosition();

    for (let y = cell / 2; y < height; y += cell) {
      for (let x = cell / 2; x < width; x += cell) {
        let value = intensity(x, y, time, width, height);
        if (value === null) continue;

        let push = 0;
        let dx = 0;
        let dy = 0;
        if (onPointer) {
          dx = x - cursor.x;
          dy = y - cursor.y;
          const distance = Math.hypot(dx, dy);
          if (distance < pointerRadius) {
            const result = onPointer(value, distance / pointerRadius);
            value = result.value;
            push = result.push / (distance || 1);
          }
        }

        if (value < threshold) continue;

        ctx.globalAlpha = alpha(value);
        ctx.strokeStyle = ctx.fillStyle = color(value);
        drawGlyph(ctx, glyphFor(value, steps), x + dx * push, y + dy * push, cell);
      }
    }
    ctx.globalAlpha = 1;
  }

  function tick(now) {
    if (!running) return;
    requestAnimationFrame(tick);
    if (now - lastPaint < frameInterval) return;
    lastPaint = now;

    if (target.x <= OUTSIDE) {
      smoothed.x = target.x;
      smoothed.y = target.y;
    } else {
      smoothed.x += (target.x - smoothed.x) * 0.25;
      smoothed.y += (target.y - smoothed.y) * 0.25;
    }
    paint(now / 1000);
  }

  resize();
  paint(0);
  window.addEventListener('resize', () => {
    resize();
    paint(0);
  });

  if (isStatic) return;

  if (onPointer && pointer === 'global') {
    window.addEventListener(
      'pointermove',
      (event) => {
        client.x = event.clientX;
        client.y = event.clientY;
      },
      { passive: true },
    );
  } else if (onPointer) {
    host.addEventListener('pointermove', (event) => {
      const rect = canvas.getBoundingClientRect();
      target.x = event.clientX - rect.left;
      target.y = event.clientY - rect.top;
      if (smoothed.x <= OUTSIDE) {
        smoothed.x = target.x;
        smoothed.y = target.y;
      }
    });
    host.addEventListener('pointerleave', () => {
      target.x = OUTSIDE;
      target.y = OUTSIDE;
    });
  }

  new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      const wasRunning = running;
      running = entry.isIntersecting;
      if (running && !wasRunning) requestAnimationFrame(tick);
    });
  }).observe(host);
}

/* Configurações prontas ---------------------------------------------------------- */

/**
 * Chamada final: o campo ocupa a seção toda, mais forte nas laterais,
 * e o ponteiro acende e afasta os ícones.
 */
export function createClosingField(canvas, { isStatic }) {
  const field = (x, y, t, w, h) => {
    const u = x / w;
    const v = y / h;
    const a = 0.5 + 0.5 * Math.sin(u * 6.2 + v * 2.4 + t * 0.22);
    const b = 0.5 + 0.5 * Math.sin(u * 2.1 - v * 4.6 - t * 0.16 + 1.3);
    const streak = Math.pow(0.5 + 0.5 * Math.sin((u * 1.5 + v * 0.7) * 8 - t * 0.28), 6);
    return Math.min(1, (a * 0.42 + b * 0.3 + streak * 0.55) * (0.45 + 0.6 * Math.abs(u - 0.5) * 2));
  };

  createGlyphField(canvas, {
    cell: 14,
    intensity: field,
    threshold: 0.14,
    steps: [0.26, 0.4, 0.54, 0.68, 0.85],
    color: (v) => (v > 0.85 ? '#EEF5F5' : v > 0.6 ? '#9BE8EA' : '#1C99A7'),
    alpha: (v) => Math.min(1, 0.22 + v * 0.9),
    lineWidth: 1.15,
    frameInterval: 40,
    host: canvas.parentElement,
    pointer: 'local',
    pointerRadius: 180,
    onPointer: (value, distance) => {
      const strength = smoothstep(1 - distance);
      return { value: Math.min(1, value + strength * 0.8), push: strength * 6 };
    },
    isStatic,
  });
}

/**
 * Meio-tom discreto nos cantos das seções: nasce do canto indicado em
 * --halftone-origin e só acende perto do ponteiro onde já existe padrão.
 */
export function createHalftone(host, index, { isStatic }) {
  const canvas = document.createElement('canvas');
  canvas.className = 'halftone__canvas';
  host.append(canvas);

  const [originX = 0, originY = 0] = getComputedStyle(host)
    .getPropertyValue('--halftone-origin')
    .trim()
    .split(/\s+/)
    .map((part) => parseFloat(part) / 100 || 0);
  const seed = index * 1.7;

  const field = (x, y, t, w, h) => {
    const dx = (x / w - originX) * 1.15;
    const dy = y / h - originY;
    const falloff = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) * 1.2);
    if (falloff <= 0) return null;
    const noise = 0.5 + 0.5 * Math.sin(x * 0.021 + y * 0.017 + t * 0.35 + seed) * Math.cos(y * 0.023 - x * 0.011 - t * 0.22 + seed);
    return Math.pow(falloff, 1.6) * (0.25 + noise * 1.05) - 0.06;
  };

  createGlyphField(canvas, {
    cell: 11,
    intensity: field,
    threshold: 0.12,
    steps: [0.22, 0.34, 0.46, 0.58, 0.74],
    color: (v) => (v > 0.8 ? '#9BE8EA' : '#1C99A7'),
    alpha: (v) => Math.min(0.85, 0.14 + v * 0.6),
    lineWidth: 1,
    frameInterval: 45,
    host,
    pointer: 'global',
    pointerRadius: 150,
    onPointer: (value, distance) => ({
      value: value + (1 - distance) * 0.5 * clamp((value + 0.02) / 0.25),
      push: 0,
    }),
    isStatic,
  });
}
