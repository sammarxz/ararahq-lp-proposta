/**
 * Encaixe dos cards nos palcos das seções divididas.
 *
 * Desktop: o card escala para caber na altura e na largura do palco e fica
 * centralizado na vertical. Celular: escala só pela largura, fica centralizado
 * na horizontal e o palco passa a ter a altura do card.
 */

const DESKTOP_MIN_WIDTH = 1000;
/** Faixa do palco que fica atrás do nav fixo (lida do token --nav-height). */
const navBand = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-height')) || 0;
const SIDE_PADDING = 48;
const MOBILE_GUTTER = 24;
const MOBILE_PADDING_TOP = 76;
const MOBILE_PADDING_BOTTOM = 28;

function fitDesktop({ stage, width, height, reserved, heightPad }) {
  const band = window.innerWidth > DESKTOP_MIN_WIDTH ? navBand() : 0;
  const availableHeight = stage.clientHeight - reserved - band;
  const availableWidth = stage.clientWidth - SIDE_PADDING;
  const scale = Math.min(1, availableHeight / (height + heightPad), availableWidth / width);
  return { scale, offsetY: Math.max(0, (availableHeight - height * scale) / 2) };
}

function fitMobile({ stage, body, width, height }) {
  const usable = stage.clientWidth - MOBILE_GUTTER;
  body.style.justifySelf = 'start';
  body.style.marginLeft = `${(usable - body.offsetWidth) / 2}px`;
  body.style.transformOrigin = '50% 0';

  const scale = Math.min(1, usable / width);
  stage.style.height = `${Math.ceil(MOBILE_PADDING_TOP + height * scale + MOBILE_PADDING_BOTTOM)}px`;
  return { scale, offsetY: 0 };
}

/**
 * Calcula e (por padrão) aplica o encaixe do card no palco.
 *
 * @param {object} options
 * @param {HTMLElement} options.stage
 * @param {HTMLElement} options.body        elemento escalado
 * @param {boolean} options.isMobile
 * @param {number} [options.width]          largura de referência (padrão: a medida)
 * @param {number} [options.height]         altura do card (padrão: a medida)
 * @param {number} [options.reserved]       espaço do badge no topo do palco (desktop)
 * @param {number} [options.heightPad]      folga somada à altura (desktop)
 * @param {boolean} [options.apply]         false devolve os valores sem aplicar o transform
 * @returns {{ scale: number, offsetY: number }}
 */
export function fitCardToStage({
  stage,
  body,
  isMobile,
  width = body.offsetWidth,
  height = body.offsetHeight,
  reserved = 100,
  heightPad = 0,
  apply = true,
}) {
  const fit = isMobile
    ? fitMobile({ stage, body, width, height })
    : fitDesktop({ stage, width, height, reserved, heightPad });

  if (apply) body.style.transform = `translateY(${fit.offsetY}px) scale(${fit.scale})`;
  return fit;
}
