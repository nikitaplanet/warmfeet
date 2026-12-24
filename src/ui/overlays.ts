import { TUNING } from '../config/tuning';

const Wm = TUNING.warmth;

function layer(className: string) {
  const el = document.createElement('div');
  el.className = className;
  document.body.append(el);
  return el;
}

// 霜、暖光、白幕：都是 pointer-events: none 的 DOM 疊層
export function createOverlays() {
  const frost = layer('fx fx-frost');
  const warm = layer('fx fx-warm');
  const white = layer('fx fx-white');
  return {
    setFrost(temperature: number) {
      const k = Math.max(
        0,
        (Wm.frostStartBelow - temperature) / Wm.frostStartBelow,
      );
      frost.style.opacity = String(Math.min(1, k ** Wm.frostCurve));
    },
    setWarm(on: boolean) {
      warm.style.opacity = on ? '1' : '0';
    },
    setWhite(amount: number) {
      white.style.opacity = String(amount);
    },
  };
}

// 一次性提示
export function createHints() {
  const el = layer('hint');
  const shown = new Set<string>();
  let timer = 0;
  return {
    show(id: string, text: string) {
      if (shown.has(id)) return;
      shown.add(id);
      el.textContent = text;
      el.classList.add('hint-on');
      window.clearTimeout(timer);
      timer = window.setTimeout(
        () => el.classList.remove('hint-on'),
        Wm.hintSeconds * 1000,
      );
    },
  };
}
