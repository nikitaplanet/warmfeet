import { TUNING } from '../config/tuning';
import { createGlyph } from './callGlyph';

const A = TUNING.edgeArrow;
const narrow = window.matchMedia('(max-width: 820px)');

export interface Point {
  x: number;
  y: number;
}

// 目標在鏡頭視角下的方向：0 = 正前方，順時針為正
export function relativeAngle(
  from: { x: number; z: number },
  to: { x: number; z: number },
  cameraYaw: number,
): number {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const fwd = -Math.sin(cameraYaw) * dx - Math.cos(cameraYaw) * dz;
  const right = Math.cos(cameraYaw) * dx - Math.sin(cameraYaw) * dz;
  return Math.atan2(right, fwd);
}

// 沿 angle 方向，畫面中心射線與邊緣內縮矩形的交點；避開「叫」按鈕
function edgePoint(angle: number): Point {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const top = narrow.matches ? A.topMarginNarrow : A.topMargin;
  const left = A.edgeMargin;
  const right = w - A.edgeMargin;
  const bottom = h - A.bottomMargin;
  const cx = w / 2;
  const cy = (top + bottom) / 2;
  const dx = Math.sin(angle);
  const dy = -Math.cos(angle);
  const t = Math.min(
    Math.abs(dx) > 1e-6 ? (right - cx) / Math.abs(dx) : Infinity,
    Math.abs(dy) > 1e-6 ? (bottom - cy) / Math.abs(dy) : Infinity,
  );
  const p = {
    x: Math.max(left, Math.min(right, cx + dx * t)),
    y: Math.max(top, Math.min(bottom, cy + dy * t)),
  };
  const btn = document.querySelector('.call-button')?.getBoundingClientRect();
  if (btn && btn.width > 0) {
    const half = A.size / 2 + A.keepOutGap;
    if (
      p.x > btn.left - half &&
      p.x < btn.right + half &&
      p.y > btn.top - half &&
      p.y < btn.bottom + half
    ) {
      p.y = btn.top - half;
    }
  }
  return p;
}

const tooClose = (p: Point, avoid: Point[]) =>
  avoid.some((o) => Math.hypot(p.x - o.x, p.y - o.y) < A.minGap);

// 太靠近別的箭頭時，沿邊緣把位置錯開（箭頭本身仍指向真正的方向）
function placeApart(angle: number, avoid: Point[]): Point {
  const p = edgePoint(angle);
  if (!tooClose(p, avoid)) return p;
  for (let k = 1; k <= A.nudgeMaxSteps; k++) {
    for (const sign of [1, -1]) {
      const q = edgePoint(angle + sign * k * A.nudgeStep);
      if (!tooClose(q, avoid)) return q;
    }
  }
  return p;
}

// 靠近畫面邊緣的小箭頭（育幼團、家長共用），pointer-events: none
export function createEdgeArrow(opts: { color: string; label: string }) {
  const el = document.createElement('div');
  el.className = 'edge-arrow';
  el.style.width = el.style.height = `${A.size}px`;
  el.style.setProperty('--arrow-color', opts.color);
  el.innerHTML =
    `<svg viewBox="-12 -12 24 24" width="26" height="26"><path d="M0 -9 L8 7 L0 3 L-8 7 Z" fill="${opts.color}" stroke="#1c3550" stroke-width="1.5" stroke-linejoin="round"/></svg>` +
    `<span class="edge-arrow-label">${opts.label}</span>`;
  document.body.append(el);
  const svg = el.firstElementChild as SVGElement;
  let on = false;
  let glyph: HTMLElement | null = null;
  let glyphKey = '';

  return {
    /** 回傳箭頭中心位置（不顯示時為 null），給下一個箭頭避開 */
    set(visible: boolean, angle = 0, avoid: Point[] = []): Point | null {
      if (visible !== on) {
        on = visible;
        el.classList.toggle('edge-arrow-on', visible);
      }
      if (!visible) return null;
      const p = placeApart(angle, avoid);
      el.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -50%)`;
      svg.style.transform = `rotate(${angle}rad)`;
      // 符號放在靠畫面中心的那一側
      el.classList.toggle('edge-arrow-glyph-left', p.x > window.innerWidth / 2);
      return p;
    },
    /** 箭頭旁的叫聲符號與脈動；pattern 為 null 時移除 */
    setGlyph(pattern: number[] | null, opacity = 1) {
      const key = pattern ? pattern.join() : '';
      if (key !== glyphKey) {
        glyphKey = key;
        glyph?.remove();
        glyph = pattern ? createGlyph(pattern, TUNING.call.glyph.coral) : null;
        if (glyph) el.append(glyph);
        el.classList.toggle('edge-arrow-pulse', glyph !== null);
      }
      if (glyph) glyph.style.opacity = String(opacity);
    },
  };
}
