import type * as THREE from 'three';
import { TUNING } from '../config/tuning';
import { answerEnvelope, type Call } from '../game/call';
import { createGlyph } from './callGlyph';
import type { createEdgeArrow } from './edgeArrow';
import { screenPoint } from './screenPoint';

const C = TUNING.call;

// 呼叫圈與回應符號：都是 pointer-events: none 的 DOM，每幀投影定位
export function createCallFx(
  camera: THREE.PerspectiveCamera,
  adults: { x: number; z: number }[],
  chick: { x: number; z: number },
  chickHeight: () => number,
) {
  const ring = document.createElement('div');
  ring.className = 'call-ring';
  const ringDisc = document.createElement('div');
  ringDisc.style.width = ringDisc.style.height = `${C.pulseSize}px`;
  ring.append(ringDisc);
  ring.hidden = true;
  document.body.append(ring);
  const glyphs = new Map<number, HTMLElement>();
  let seen = 0;
  let ringT = Infinity;

  function glyphFor(
    adult: number,
    kind: 'parent' | 'other',
    pattern: number[],
  ) {
    let g = glyphs.get(adult);
    if (!g) {
      g = createGlyph(
        pattern,
        kind === 'parent' ? C.glyph.coral : C.glyph.grey,
      );
      g.classList.add('call-glyph-float');
      g.hidden = true;
      document.body.append(g);
      glyphs.set(adult, g);
    }
    return g;
  }

  return {
    update(
      dt: number,
      call: Call,
      parentOnScreen: boolean,
      parentArrow: ReturnType<typeof createEdgeArrow>,
    ) {
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (call.count !== seen) {
        seen = call.count;
        ringT = 0;
        ringDisc.getAnimations().forEach((a) => a.cancel());
        ringDisc.animate(
          [
            { transform: 'translate(-50%,-50%) scale(0.15)', opacity: 0.9 },
            { transform: 'translate(-50%,-50%) scale(1)', opacity: 0 },
          ],
          { duration: C.pulseSeconds * 1000, easing: 'ease-out' },
        );
      }
      ringT += dt;
      ring.hidden = ringT > C.pulseSeconds;
      if (!ring.hidden) {
        const p = screenPoint(camera, chick.x, chickHeight(), chick.z);
        ring.style.transform = `translate(${p.x}px, ${p.y}px)`;
        ring.hidden = !p.front;
      }

      const used = new Set<number>();
      let arrowPattern: number[] | null = null;
      let arrowOpacity = 0;
      for (const { answer, t } of call.active) {
        const env = answerEnvelope(t - answer.delay);
        if (env <= 0) continue;
        if (answer.kind === 'parent' && !parentOnScreen) {
          arrowPattern = answer.pattern;
          arrowOpacity = env;
          continue;
        }
        const a = adults[answer.adult];
        const p = screenPoint(
          camera,
          a.x,
          TUNING.world.adultHeight + C.headLift,
          a.z,
        );
        if (!p.front || p.x < 0 || p.x > w) continue;
        const g = glyphFor(answer.adult, answer.kind, answer.pattern);
        // 頭頂若高出畫面，就貼著上緣
        const x = Math.max(40, Math.min(w - 40, p.x));
        const y = Math.max(C.glyph.minY, Math.min(h - 20, p.y));
        g.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
        g.style.opacity = String(env);
        g.hidden = false;
        used.add(answer.adult);
      }
      for (const [id, g] of glyphs) if (!used.has(id)) g.hidden = true;
      parentArrow.setGlyph(arrowPattern, arrowOpacity);
    },
  };
}
