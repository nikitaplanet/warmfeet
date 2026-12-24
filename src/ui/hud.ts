import { TUNING } from '../config/tuning';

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
    // drain > 0：體溫下降中；recovering：在家長腳邊回暖
    set(hp: number, temperature: number, drain: number, recovering: boolean) {
      hpEl.fill.style.width = `${(hp / H.max) * 100}%`;
      hpEl.value.textContent = String(Math.ceil(hp));
      tempEl.fill.style.width = `${(temperature / B.max) * 100}%`;
      tempEl.value.textContent = String(Math.ceil(temperature));
      // 橘 (30°) → 冷藍 (205°)
      const k = 1 - temperature / B.max;
      tempEl.fill.style.background = `hsl(${30 + 175 * k} 80% 58%)`;
      status.textContent =
        drain > 0
          ? `失溫中 −${drain.toFixed(1)}/秒`
          : recovering
            ? '取暖中'
            : '';
    },
  };
}
