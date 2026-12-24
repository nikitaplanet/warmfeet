import { TUNING } from '../config/tuning';
import type { WarmthSource } from '../game/warmth';

const B = TUNING.bodyTemp;
const H = TUNING.hp;

function row(label: string, extra = '') {
  return (
    `<div class="hud-row${extra}"><span class="hud-label">${label}</span>` +
    '<div class="hud-bar"><div class="hud-fill"></div></div>' +
    '<span class="hud-value"></span></div>'
  );
}

// 左上角 HP 與體溫條：永遠顯示，pointer-events: none
export function createHud() {
  const root = document.createElement('div');
  root.className = 'hud';
  root.innerHTML =
    row('HP', ' hud-hp') +
    row('體溫', ' hud-temp') +
    '<div class="hud-status"></div>';
  document.body.append(root);
  const part = (cls: string) => {
    const r = root.querySelector<HTMLElement>(cls)!;
    return {
      fill: r.querySelector<HTMLElement>('.hud-fill')!,
      value: r.querySelector<HTMLElement>('.hud-value')!,
    };
  };
  const hpEl = part('.hud-hp');
  const tempEl = part('.hud-temp');
  const status = root.querySelector<HTMLElement>('.hud-status')!;
  return {
    // rate：目前每秒體溫變化；source：目前取用的熱源（null = 不顯示）
    set(
      hp: number,
      temperature: number,
      rate: number,
      source: WarmthSource | null,
    ) {
      hpEl.fill.style.width = `${(hp / H.max) * 100}%`;
      hpEl.value.textContent = String(Math.ceil(hp));
      tempEl.fill.style.width = `${(temperature / B.max) * 100}%`;
      tempEl.value.textContent = String(Math.ceil(temperature));
      // 橘 (30°) → 冷藍 (205°)
      const k = 1 - temperature / B.max;
      tempEl.fill.style.background = `hsl(${30 + 175 * k} 80% 58%)`;
      const loss = `−${Math.abs(rate).toFixed(1)}/秒`;
      status.textContent =
        source === 'huddleCentre'
          ? '抱團取暖中'
          : source === 'huddleEdge'
            ? `擠在外圍 ${loss}`
            : rate < 0
              ? `失溫中 ${loss}`
              : source === 'parent' && temperature < B.max
                ? '取暖中'
                : '';
    },
  };
}
