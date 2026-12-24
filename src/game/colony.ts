import { TUNING } from '../config/tuning';
import { edgeGap, type EdgeRadius } from './island';

const W = TUNING.world;
const C = W.colony;

export interface Obstacle {
  x: number;
  z: number;
  r: number;
}

/** 面向 heading（弧度，0 = +z） */
export interface Penguin extends Obstacle {
  heading: number;
}

export interface Colony {
  parent: Penguin;
  /** 家長 + 其他成年企鵝（都是固定障礙物） */
  adults: Penguin[];
  crecheSpot: { x: number; z: number };
  /** 育幼團小企鵝：階段 2 會每幀改 x/z/heading */
  chicks: Penguin[];
}

const dist = (a: { x: number; z: number }, b: { x: number; z: number }) =>
  Math.hypot(a.x - b.x, a.z - b.z);

export function placeColony(rand: () => number, edgeRadius: EdgeRadius) {
  const chickMaxR = TUNING.player.radius * TUNING.growth.maxScale;
  const inside = (x: number, z: number, r: number) =>
    edgeGap(edgeRadius, x, z) >= C.edgeClearance + r;
  const pointIn = (cx: number, cz: number, rad: number) => {
    const a = rand() * Math.PI * 2;
    const d = Math.sqrt(rand()) * rad;
    return { x: cx + Math.cos(a) * d, z: cz + Math.sin(a) * d };
  };

  // 家長：中央區
  let p = pointIn(0, 0, C.parentMaxFromCentre);
  while (!inside(p.x, p.z, W.adultRadius)) {
    p = pointIn(0, 0, C.parentMaxFromCentre);
  }
  const parent: Penguin = { x: p.x, z: p.z, r: W.adultRadius, heading: 0 };

  // 育幼團中心：離家長 9–14 m，且離島緣至少 crecheEdgeInset
  const spot = { x: 0, z: 0 };
  for (let tries = 0; ; tries++) {
    const a = rand() * Math.PI * 2;
    const d = C.crecheMinFromParent + rand() * C.crecheRange;
    spot.x = parent.x + Math.cos(a) * d;
    spot.z = parent.z + Math.sin(a) * d;
    if (edgeGap(edgeRadius, spot.x, spot.z) >= C.crecheEdgeInset) break;
    if (tries > 2000) throw new Error('no creche spot');
  }

  // 小企鵝：鬆散成團，彼此間距 chickSpacingMin–chickSpacingMax
  const chicks: Penguin[] = [];
  let reach = C.crecheRadius;
  let fails = 0;
  while (chicks.length < C.chickCount) {
    const c = pointIn(spot.x, spot.z, reach);
    const near = chicks.map((o) => dist(c, o));
    const ok =
      inside(c.x, c.z, chickMaxR) &&
      near.every((d) => d >= C.chickSpacingMin) &&
      (chicks.length === 0 || near.some((d) => d <= C.chickSpacingMax));
    if (ok) {
      chicks.push({
        x: c.x,
        z: c.z,
        r: TUNING.player.radius,
        heading: rand() * Math.PI * 2,
      });
      fails = 0;
    } else if (++fails > 60) {
      reach += 0.3;
      fails = 0;
    }
  }

  // 其他成年企鵝：散布全島
  const adults: Penguin[] = [parent];
  let guard = 0;
  while (adults.length < C.adultCount + 1) {
    if (++guard > 20000) throw new Error('cannot place adults');
    const c = pointIn(0, 0, W.island.radius * 1.3);
    if (!inside(c.x, c.z, W.adultRadius)) continue;
    if (dist(c, parent) < C.adultParentGap) continue;
    if (adults.some((o) => dist(c, o) < C.adultSpacing)) continue;
    if (chicks.some((o) => dist(c, o) < C.adultChickGap)) continue;
    adults.push({
      x: c.x,
      z: c.z,
      r: W.adultRadius,
      heading: rand() * Math.PI * 2,
    });
  }

  return { parent, adults, crecheSpot: spot, chicks } satisfies Colony;
}
