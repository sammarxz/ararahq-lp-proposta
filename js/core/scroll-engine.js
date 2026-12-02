import { clamp } from './math.js';
import { pageTop } from './dom.js';

/**
 * @typedef {object} Scene
 * @property {HTMLElement} el         seção alta que controla a cena
 * @property {(progress: number) => void} update
 * @property {() => void} [fit]       recalcula tamanhos (na carga e quando a largura muda)
 */

/**
 * Loop único de animação ligado ao scroll.
 *
 * Cada cena recebe um progresso de 0 a 1 (do topo da seção até o fim do trecho
 * preso). O valor segue o scroll com um amortecimento que independe da taxa de
 * quadros, então a cena anda igual em telas de 60 Hz e de 120 Hz.
 */
export function createScrollEngine({ isStatic = false } = {}) {
  const scenes = [];
  const frameHooks = [];
  const measureHooks = [];
  let lastTime = performance.now();
  let running = false;

  const MARGIN = 200;
  const SNAP = 0.0005;

  function addScene(scene) {
    scenes.push({ ...scene, top: 0, height: 0, target: 0, current: 0 });
  }

  /** Função chamada a cada quadro com (scrollY, viewportHeight). */
  function onFrame(fn) {
    frameHooks.push(fn);
  }

  /** Função chamada junto com o measure das cenas. */
  function onMeasure(fn) {
    measureHooks.push(fn);
  }

  function measure() {
    scenes.forEach((scene) => {
      scene.fit?.();
      scene.top = pageTop(scene.el);
      scene.height = scene.el.offsetHeight;
    });
    measureHooks.forEach((fn) => fn());
  }

  function frame(now) {
    const elapsed = Math.min(64, now - lastTime);
    lastTime = now;
    const follow = 1 - Math.pow(0.86, elapsed / 16.67);
    const scrollY = window.scrollY;
    const viewport = window.innerHeight;

    frameHooks.forEach((fn) => fn(scrollY, viewport));

    scenes.forEach((scene) => {
      scene.target = isStatic ? 1 : clamp((scrollY - scene.top) / Math.max(1, scene.height - viewport));
      scene.current += (scene.target - scene.current) * follow;
      if (Math.abs(scene.target - scene.current) < SNAP) scene.current = scene.target;

      const inRange = scrollY + viewport > scene.top - MARGIN && scrollY < scene.top + scene.height + MARGIN;
      if (inRange) scene.update(scene.current);
    });

    requestAnimationFrame(frame);
  }

  function start() {
    if (running) return;
    running = true;
    lastTime = performance.now();
    requestAnimationFrame(frame);
  }

  // Só remede quando a largura muda: a barra de endereço do celular
  // aparecendo e sumindo não deve recalcular a página no meio do scroll.
  let lastWidth = window.innerWidth;
  window.addEventListener('resize', () => {
    if (window.innerWidth === lastWidth) return;
    lastWidth = window.innerWidth;
    measure();
  });

  return { addScene, onFrame, onMeasure, measure, start };
}
