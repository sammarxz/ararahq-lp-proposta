/**
 * Simulador do custo da Meta (10 · quanto custa).
 *
 * Dois controles: o tipo de mensagem e o volume mensal. O resultado mostra o
 * custo em dólar e, numa linha só, em reais no câmbio do dia (buscado uma vez
 * na carga; se falhar, usa a referência em data-fallback-rate).
 */

/** Tarifas da Meta por mensagem, em US$ (as mesmas da FAQ). */
const PRICE = {
  utility: 0.0068,
  marketing: 0.0625,
};

const MIN_VOLUME = 1000;
const MAX_VOLUME = 2000000;
const SLIDER_STEPS = 1000;
const RATE_URL = 'https://economia.awesomeapi.com.br/json/last/USD-BRL';

const integer = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
const money = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const LOG_MIN = Math.log10(MIN_VOLUME);
const LOG_SPAN = Math.log10(MAX_VOLUME) - LOG_MIN;

/** Posição do slider (0–1000) para volume, em escala logarítmica e arredondado. */
function positionToVolume(position) {
  const raw = 10 ** (LOG_MIN + (position / SLIDER_STEPS) * LOG_SPAN);
  const step = raw < 10000 ? 500 : raw < 100000 ? 1000 : raw < 1000000 ? 5000 : 10000;
  return Math.min(MAX_VOLUME, Math.max(MIN_VOLUME, Math.round(raw / step) * step));
}

function volumeToPosition(volume) {
  return Math.round(((Math.log10(volume) - LOG_MIN) / LOG_SPAN) * SLIDER_STEPS);
}

async function fetchRate(fallback) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const response = await fetch(RATE_URL, { signal: controller.signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    const value = Number.parseFloat(data?.USDBRL?.bid);
    if (!Number.isFinite(value)) throw new Error('cotação inválida');
    return { value, live: true };
  } catch {
    return { value: fallback, live: false };
  } finally {
    clearTimeout(timer);
  }
}

export function initCalculator(root) {
  if (!root) return;

  const ref = (name) => root.querySelector(`[data-ref="${name}"]`);
  const range = ref('range');
  const volumeOut = ref('volumeOut');
  const totalUsd = ref('totalUsd');
  const totalBrl = ref('totalBrl');
  const rateNote = ref('rateNote');
  const presets = [...root.querySelectorAll('[data-volume]')];

  const state = {
    volume: 100000,
    type: 'utility',
    rate: { value: Number.parseFloat(root.dataset.fallbackRate) || 5.4, live: false },
  };

  function render() {
    const { volume, type, rate } = state;
    const total = volume * PRICE[type];

    volumeOut.textContent = integer.format(volume);
    volumeOut.style.setProperty('--len', volumeOut.textContent.length);
    range.value = String(volumeToPosition(volume));
    range.style.setProperty('--fill', `${(range.value / SLIDER_STEPS) * 100}%`);
    range.setAttribute('aria-valuetext', `${integer.format(volume)} mensagens`);
    presets.forEach((button) => button.classList.toggle('is-active', Number(button.dataset.volume) === volume));

    totalUsd.textContent = money.format(total);
    totalUsd.parentElement.style.setProperty('--len', totalUsd.textContent.length);
    totalBrl.textContent = `≈ R$ ${money.format(total * rate.value)} no câmbio de hoje`;
    rateNote.textContent = `Valor da Meta, sem margem da Arara. US$ 1 = R$ ${money.format(rate.value)}${rate.live ? '' : ' (referência)'}, IOF à parte. A operação da Arara sai na proposta.`;
  }

  range.addEventListener('input', () => {
    state.volume = positionToVolume(Number(range.value));
    render();
  });

  presets.forEach((button) => {
    button.addEventListener('click', () => {
      state.volume = Number(button.dataset.volume);
      render();
    });
  });

  root.addEventListener('change', (event) => {
    if (event.target.name !== 'tipo') return;
    state.type = event.target.value;
    render();
  });

  presets.forEach((button) => {
    const at = (volumeToPosition(Number(button.dataset.volume)) / SLIDER_STEPS) * 100;
    button.style.setProperty('--at', `${at}%`);
  });

  render();
  fetchRate(state.rate.value).then((rate) => {
    state.rate = rate;
    render();
  });
}
