import { TUNING } from '../config/tuning';
import type { Obstacle, Penguin } from './colony';
import { edgeGap, type EdgeRadius } from './island';
import type { Weather } from './weather';

const K = TUNING.creche;
const EDGE = TUNING.world.island.edgeMargin;
const CLEAR = TUNING.world.colony.edgeClearance;

export interface CrechePlayer {
  state: { x: number; z: number };
  readonly radius: number;
  shove(dx: number, dz: number): void;
}

interface Walker {
  vx: number;
  vz: number;
  tx: number;
  tz: number;
  hasTarget: boolean;
  pause: number;
  giveUp: number;
  speed: number;
  heading: number; // 不含發抖的朝向
  offset: number; // 擠在一起時朝向順風的個別偏差
  phase: number;
  px: number; // 本幀開始時的位置
  pz: number;
  budget: number; // 本幀還能被玩家推開的距離
}

const between = (rand: () => number, lo: number, hi: number) =>
  lo + rand() * (hi - lo);

function approachAngle(a: number, b: number, t: number) {
  const d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + d * t;
}

export function createCreche(
  chicks: Penguin[],
  spot: { x: number; z: number },
  adults: Obstacle[],
  edgeRadius: EdgeRadius,
  rand: () => number,
  sync: (scale: number) => void,
) {
  const walkers: Walker[] = chicks.map((c) => ({
    vx: 0,
    vz: 0,
    tx: c.x,
    tz: c.z,
    hasTarget: false,
    pause: between(rand, 0, K.pauseMax),
    giveUp: 0,
    speed: K.wanderSpeed * (1 + (rand() * 2 - 1) * K.wanderSpeedVariance),
    heading: c.heading,
    offset: (rand() * 2 - 1) * K.headingJitter,
    phase: rand() * Math.PI * 2,
    px: c.x,
    pz: c.z,
    budget: 0,
  }));
  let wasPacked = false;
  let time = 0;

  function pickTarget(c: Penguin, w: Walker) {
    for (let tries = 0; tries < 20; tries++) {
      const a = rand() * Math.PI * 2;
      const d = Math.sqrt(rand()) * K.wanderRadius;
      const x = spot.x + Math.cos(a) * d;
      const z = spot.z + Math.sin(a) * d;
      if (edgeGap(edgeRadius, x, z) < CLEAR + c.r) continue;
      if (adults.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + c.r + 0.15)) {
        continue;
      }
      w.tx = x;
      w.tz = z;
      w.hasTarget = true;
      w.giveUp = Math.hypot(x - c.x, z - c.z) / w.speed + 4;
      return;
    }
    w.tx = spot.x;
    w.tz = spot.z;
    w.hasTarget = true;
    w.giveUp = 10;
  }

  // 回傳玩家是否正貼著小企鵝（擠過去時移動變慢）
  function update(
    dt: number,
    weather: Weather,
    player: CrechePlayer,
    scale: number,
  ): boolean {
    if (dt <= 0) return false;
    time += dt;
    const packed = weather.phase !== 'calm';
    if (packed !== wasPacked) {
      wasPacked = packed;
      if (!packed) {
        // 暴風雪結束：各自晚一點再散開
        for (const w of walkers) {
          w.hasTarget = false;
          w.pause = between(rand, 0, K.pauseMax * 0.6);
        }
      }
    }
    const windX = Math.sin(weather.wind);
    const windZ = Math.cos(weather.wind);
    const kv = 1 - Math.exp(-dt / K.velocityTau);

    // 1. 想去的速度 → 平滑 → 移動
    chicks.forEach((c, i) => {
      const w = walkers[i];
      w.px = c.x;
      w.pz = c.z;
      w.budget = K.pushSpeed * dt;
      let dvx = 0;
      let dvz = 0;
      if (packed) {
        const dx = spot.x - c.x;
        const dz = spot.z - c.z;
        const d = Math.hypot(dx, dz);
        if (d > 1e-6) {
          const s = K.packSpeed * Math.min(1, d / K.packRamp);
          dvx = (dx / d) * s;
          dvz = (dz / d) * s;
        }
      } else if (w.pause > 0) {
        w.pause -= dt;
      } else {
        if (!w.hasTarget) pickTarget(c, w);
        const dx = w.tx - c.x;
        const dz = w.tz - c.z;
        const d = Math.hypot(dx, dz);
        w.giveUp -= dt;
        if (d < K.arriveDistance || w.giveUp <= 0) {
          w.hasTarget = false;
          w.pause = between(rand, K.pauseMin, K.pauseMax);
        } else {
          dvx = (dx / d) * w.speed;
          dvz = (dz / d) * w.speed;
        }
      }
      w.vx += (dvx - w.vx) * kv;
      w.vz += (dvz - w.vz) * kv;
      c.x += w.vx * dt;
      c.z += w.vz * dt;
    });

    // 2. 互相、與成年企鵝、島緣、玩家的分離（最後一輪玩家吃下剩餘重疊）
    let pushX = 0;
    let pushZ = 0;
    const px = () => player.state.x + pushX;
    const pz = () => player.state.z + pushZ;
    const n = chicks.length;
    for (let it = 0; it < K.separationIterations; it++) {
      for (let i = 0; i < n; i++) {
        const a = chicks[i];
        for (let j = i + 1; j < n; j++) {
          const b = chicks[j];
          let dx = b.x - a.x;
          let dz = b.z - a.z;
          let d = Math.hypot(dx, dz);
          const min = a.r + b.r;
          if (d >= min) continue;
          if (d < 1e-6) {
            const ang = rand() * Math.PI * 2;
            dx = Math.cos(ang);
            dz = Math.sin(ang);
            d = 1e-6;
          } else {
            dx /= d;
            dz /= d;
          }
          const push = (min - d) / 2;
          a.x -= dx * push;
          a.z -= dz * push;
          b.x += dx * push;
          b.z += dz * push;
        }
      }
      for (const c of chicks) {
        for (const o of adults) {
          const dx = c.x - o.x;
          const dz = c.z - o.z;
          const d = Math.hypot(dx, dz);
          const min = o.r + c.r;
          if (d < min && d > 1e-6) {
            c.x = o.x + (dx / d) * min;
            c.z = o.z + (dz / d) * min;
          }
        }
        if (edgeGap(edgeRadius, c.x, c.z) < EDGE + c.r) {
          const ang = Math.atan2(c.z, c.x);
          const maxR = edgeRadius(ang) - EDGE - c.r;
          c.x = Math.cos(ang) * maxR;
          c.z = Math.sin(ang) * maxR;
        }
      }
      const last = it === K.separationIterations - 1;
      chicks.forEach((c, i) => {
        const w = walkers[i];
        const dx = c.x - px();
        const dz = c.z - pz();
        const d = Math.hypot(dx, dz);
        const min = c.r + player.radius;
        if (d >= min) return;
        const nx = d > 1e-6 ? dx / d : 1;
        const nz = d > 1e-6 ? dz / d : 0;
        const over = min - d;
        const take = last ? 0 : Math.min(over, w.budget);
        w.budget -= take;
        c.x += nx * take;
        c.z += nz * take;
        pushX -= nx * (over - take);
        pushZ -= nz * (over - take);
      });
    }
    if (pushX !== 0 || pushZ !== 0) player.shove(pushX, pushZ);

    // 3. 實際速度、朝向、發抖
    const turn = 1 - Math.exp(-dt * K.turnRate);
    const downwind = Math.atan2(windX, windZ);
    const shiver = packed ? weather.intensity : 0;
    let touching = false;
    const gap = K.squeezeGap * player.radius;
    chicks.forEach((c, i) => {
      const w = walkers[i];
      w.vx = (c.x - w.px) / dt;
      w.vz = (c.z - w.pz) / dt;
      const speed = Math.hypot(w.vx, w.vz);
      if (speed > K.faceSpeed) {
        w.heading = approachAngle(w.heading, Math.atan2(w.vx, w.vz), turn);
      } else if (packed) {
        w.heading = approachAngle(w.heading, downwind + w.offset, turn);
      }
      c.heading =
        w.heading +
        Math.sin(time * K.shiverFrequency + w.phase) * K.shiverAngle * shiver;
      const d = Math.hypot(c.x - player.state.x, c.z - player.state.z);
      if (d < c.r + player.radius + gap) touching = true;
    });

    sync(scale);
    return touching;
  }

  return { update };
}
