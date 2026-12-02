/**
 * Perguntas frequentes: abre uma resposta por vez.
 */
export function initAccordion(root) {
  if (!root) return;

  const items = [...root.querySelectorAll('.accordion__item')];

  const setOpen = (item, open) => {
    item.classList.toggle('is-open', open);
    item.querySelector('.accordion__trigger').setAttribute('aria-expanded', String(open));
  };

  items.forEach((item) => {
    const trigger = item.querySelector('.accordion__trigger');
    trigger.addEventListener('click', () => {
      const willOpen = !item.classList.contains('is-open');
      items.forEach((other) => setOpen(other, false));
      if (willOpen) setOpen(item, true);
    });
  });
}
