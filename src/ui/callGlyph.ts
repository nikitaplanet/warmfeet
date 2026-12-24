import { TUNING } from '../config/tuning';

const G = TUNING.call.glyph;

// 4 根長條的叫聲圖樣：長條高度 = 音高，無聲也能辨認
export function createGlyph(pattern: number[], color: string): HTMLElement {
  const el = document.createElement('div');
  el.className = 'call-glyph';
  el.style.setProperty('--glyph-color', color);
  for (const note of pattern) {
    const bar = document.createElement('i');
    bar.dataset.note = String(note);
    bar.style.width = `${G.barWidth}px`;
    bar.style.height = `${G.barMin + note * G.barStep}px`;
    el.append(bar);
  }
  return el;
}
