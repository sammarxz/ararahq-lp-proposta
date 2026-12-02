/**
 * Marca "AraraHQ" desenhada em matriz de pontos no rodapé: os pontos piscam de
 * leve e uma faixa de luz varre a palavra da esquerda para a direita.
 */

const WORD = 'AraraHQ';
const FONT_WEIGHT = 600;
const SWEEP_PERIOD = 3200;
const TWINKLE_PERIOD = 700;
const POINTER_RADIUS = 140;
const POINTER_EASE = 0.18;

export function createDotWordmark(canvas, { isStatic }) {
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  let step = 6;
  let points = [];
  let running = false;

  /** Rasteriza a palavra num canvas fora da tela e guarda os pontos que caem dentro das letras. */
  function build() {
    const rect = canvas.getBoundingClientRect();
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    // medidas inteiras: com zoom ou larguras quebradas o rect vem fracionado e
    // o índice dos pixels em getImageData deixaria de bater com a linha certa
    width = Math.round(rect.width);
    height = Math.round(rect.height);
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

    const buffer = document.createElement('canvas');
    buffer.width = width;
    buffer.height = height;
    const bctx = buffer.getContext('2d');
    bctx.fillStyle = '#000';
    bctx.textAlign = 'center';

    let fontSize = height * 1.05;
    const setFont = () => {
      bctx.font = `${FONT_WEIGHT} ${fontSize}px Geist, sans-serif`;
    };
    setFont();
    while (bctx.measureText(WORD).width > width * 0.94 && fontSize > 20) {
      fontSize -= 4;
      setFont();
    }

    // a base da palavra encosta no fim do rodapé
    bctx.textBaseline = 'alphabetic';
    const metrics = bctx.measureText(WORD);
    bctx.fillText(WORD, width / 2, height - (metrics.actualBoundingBoxDescent || 0) - 4);

    const data = bctx.getImageData(0, 0, width, height).data;
    step = Math.max(6, Math.round(width / 190));
    points = [];
    for (let y = step / 2; y < height; y += step) {
      for (let x = step / 2; x < width; x += step) {
        if (data[((y | 0) * width + (x | 0)) * 4 + 3] > 120) points.push([x, y, Math.random()]);
      }
    }
  }

  // ponteiro suavizado; `hover` vai de 0 (varredura automática) a 1 (luz no mouse)
  const pointer = { x: 0, y: 0, targetX: 0, targetY: 0, inside: false, hover: 0 };

  function followPointer() {
    pointer.x += (pointer.targetX - pointer.x) * POINTER_EASE;
    pointer.y += (pointer.targetY - pointer.y) * POINTER_EASE;
    pointer.hover += ((pointer.inside ? 1 : 0) - pointer.hover) * POINTER_EASE;
  }

  /** Intensidade da luz num ponto: faixa que varre a palavra, misturada com o foco no mouse. */
  function lightAt(x, y, band) {
    const sweep = Math.max(0, 1 - Math.abs(x - band) / (width * 0.08));
    if (pointer.hover < 0.01) return sweep;
    const dx = (x - pointer.x) / POINTER_RADIUS;
    const dy = (y - pointer.y) / (POINTER_RADIUS * 1.4);
    const spot = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy));
    return sweep * (1 - pointer.hover) + spot * pointer.hover;
  }

  function paint(time) {
    ctx.clearRect(0, 0, width, height);
    followPointer();
    const band = (((time / SWEEP_PERIOD) % 1.4) - 0.2) * width;

    points.forEach(([x, y, seed]) => {
      const twinkle = 0.5 + 0.5 * Math.sin(time / TWINKLE_PERIOD + seed * 40);
      const lit = lightAt(x, y, band);
      const alpha = 0.16 + 0.14 * twinkle + 0.6 * lit;
      ctx.fillStyle = lit > 0.05 ? `rgba(155, 232, 234, ${alpha})` : `rgba(28, 153, 167, ${alpha})`;
      ctx.beginPath();
      ctx.arc(x, y, step * 0.28, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  /** O rodapé inteiro é a área sensível, para a luz já estar na palavra quando o mouse chega. */
  function trackPointer() {
    const area = canvas.closest('footer') || canvas.parentElement;
    area.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse') return;
      const rect = canvas.getBoundingClientRect();
      pointer.targetX = event.clientX - rect.left;
      pointer.targetY = event.clientY - rect.top;
      if (!pointer.inside) {
        pointer.x = pointer.targetX;
        pointer.y = pointer.targetY;
      }
      pointer.inside = true;
    });
    area.addEventListener('pointerleave', () => {
      pointer.inside = false;
    });
  }

  function tick(time) {
    if (!running) return;
    paint(time);
    requestAnimationFrame(tick);
  }

  const brandFont = document.fonts
    ? document.fonts.load(`${FONT_WEIGHT} 100px Geist`).catch(() => {})
    : Promise.resolve();

  brandFont.then(() => {
    build();
    paint(performance.now());
    if (isStatic) return;
    trackPointer();
    new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        running = entry.isIntersecting;
        if (running) requestAnimationFrame(tick);
      });
    }).observe(canvas);
  });

  let lastWidth = window.innerWidth;
  window.addEventListener('resize', () => {
    if (window.innerWidth === lastWidth) return;
    lastWidth = window.innerWidth;
    build();
    if (!running) paint(performance.now());
  });
}
