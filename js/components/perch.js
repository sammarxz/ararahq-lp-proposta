/**
 * Arara pousada no preview do hero: fala ao passar o mouse, ao receber foco
 * pelo teclado ou ao ser tocada. Cada vez diz a próxima frase da lista.
 */

const LINES = [
  { title: 'Conversa passada ao Lucas', text: 'O agente entregou o histórico e um resumo.' },
  { text: 'Oi! Eu fico de olho na saúde do seu número.' },
  { text: 'Essa campanha cabe no limite de hoje. Pode mandar.' },
  { text: 'Entregue, lida e respondida. ✓✓' },
  { text: 'Bloqueio subindo? Eu aviso o time antes da Meta.' },
];

const TOUCH_HOLD = 3200;

export function initPerch(button) {
  if (!button) return;

  const bubble = button.querySelector('[data-perch-bubble]');
  let index = 0;
  let holdTimer = 0;

  const render = ({ title, text }) => {
    bubble.replaceChildren();
    if (title) {
      const heading = document.createElement('strong');
      heading.className = 'perch__bubble-title';
      heading.textContent = title;
      bubble.append(heading);
    }
    bubble.append(text);
  };

  const talk = () => {
    render(LINES[index % LINES.length]);
    index += 1;
    button.classList.add('is-talking');
  };

  const hush = () => button.classList.remove('is-talking');

  button.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'mouse') talk();
  });
  button.addEventListener('pointerleave', (event) => {
    if (event.pointerType === 'mouse') hush();
  });
  button.addEventListener('focus', talk);
  button.addEventListener('blur', hush);
  button.addEventListener('click', () => {
    talk();
    window.clearTimeout(holdTimer);
    holdTimer = window.setTimeout(hush, TOUCH_HOLD);
  });
}
