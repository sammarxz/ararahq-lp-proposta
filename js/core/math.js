/**
 * Funções numéricas usadas pelas cenas.
 */

export const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));

export const lerp = (from, to, t) => from + (to - from) * t;

/** Progresso de `value` dentro do intervalo [start, end], de 0 a 1. */
export const progressIn = (value, start, end) => clamp((value - start) / (end - start));

export const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

export const smoothstep = (t) => t * t * (3 - 2 * t);

/** Índice do último marco já alcançado (ou -1). */
export function phaseAt(progress, starts) {
  let index = -1;
  starts.forEach((start, i) => {
    if (progress >= start) index = i;
  });
  return index;
}

const numberFormats = new Map();

/** Formata números no padrão brasileiro com um número fixo de casas decimais. */
export function formatNumber(value, decimals = 0) {
  if (!numberFormats.has(decimals)) {
    numberFormats.set(
      decimals,
      new Intl.NumberFormat('pt-BR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }),
    );
  }
  return numberFormats.get(decimals).format(value);
}
