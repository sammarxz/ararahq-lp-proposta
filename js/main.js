import { qs, qsa } from './core/dom.js';
import { applyEnvClasses, env, syncViewportWidth } from './core/env.js';
import { createScrollEngine } from './core/scroll-engine.js';
import { initAccordion } from './components/accordion.js';
import { initCalculator } from './components/calculator.js';
import { initNav } from './components/nav.js';
import { initPerch } from './components/perch.js';
import { initReveal } from './components/reveal.js';
import { bindStepJumps } from './components/step-jump.js';
import { createDotWordmark } from './effects/dot-wordmark.js';
import { createClosingField, createHalftone } from './effects/glyph-field.js';
import { createAgentsScene } from './scenes/agents.js';
import { createChannelsScene } from './scenes/channels.js';
import { createFlightScene } from './scenes/flight.js';
import { createHiringScene } from './scenes/hiring.js';
import { createOperationScene } from './scenes/operation.js';
import { createRulesScene } from './scenes/rules.js';
import { createScaleScene } from './scenes/scale.js';
import { createShortcutsScene } from './scenes/shortcuts.js';
import { createStatement } from './scenes/statement.js';

const SCENES = {
  flight: createFlightScene,
  shortcuts: createShortcutsScene,
  rules: createRulesScene,
  operation: createOperationScene,
  scale: createScaleScene,
  hiring: createHiringScene,
  agents: createAgentsScene,
  channels: createChannelsScene,
};

applyEnvClasses();
syncViewportWidth();
window.addEventListener('resize', () => syncViewportWidth());

const engine = createScrollEngine({ isStatic: env.isStatic });

qsa('[data-scene]').forEach((root) => {
  const create = SCENES[root.dataset.scene];
  if (!create) return;
  const scene = create(root, env);
  engine.addScene(scene);
  if (scene.stepStarts) bindStepJumps(root, scene.stepStarts, env);
});

createStatement(qs('[data-statement]'), engine, env);
initNav(qs('[data-nav]'), engine);
initAccordion(qs('[data-accordion]'));
initCalculator(qs('[data-calculator]'));
initPerch(qs('[data-perch]'));
initReveal(qsa('[data-reveal]'));

qsa('[data-halftone]').forEach((host, index) => createHalftone(host, index, env));
const closingField = qs('[data-closing-field]');
if (closingField) createClosingField(closingField, env);
createDotWordmark(qs('[data-wordmark]'), env);

// Medidas dependem das fontes (larguras dos textos) e das imagens.
const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
fontsReady.then(() => {
  syncViewportWidth();
  engine.measure();
  engine.start();
});
window.addEventListener('load', () => engine.measure());
