/**
 * Elementos com [data-reveal] entram quando aparecem na tela (uma vez só).
 */
export function initReveal(elements) {
  if (!elements.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.18 },
  );

  elements.forEach((el) => observer.observe(el));
}
