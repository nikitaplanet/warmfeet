import { TUNING } from '../config/tuning';
import type { WeatherPhase } from './weather';

const B = TUNING.bodyTemp;
const H = TUNING.hp;
const Wm = TUNING.warmth;

// 取暖圈半徑：家長半徑 + 小企鵝半徑 + 伸手距離，永遠碰得到
export function zoneRadiusFor(chickRadius: number): number {
  return TUNING.world.adultRadius + chickRadius + Wm.zoneReach;
}

// 醒來時離家長中心的距離：剛好不重疊
export function wakeDistanceFor(chickRadius: number): number {
  return TUNING.world.adultRadius + chickRadius + Wm.wakeGap;
}

export interface WarmthState {
  temperature: number;
  hp: number;
}

// 離家長 distance 公尺時每秒掉的體溫（安全半徑內為 0）
export function drainRate(distance: number): number {
  if (distance <= B.safeRadius) return 0;
  return Math.min(
    B.maxDrain,
    B.baseDrain + (distance - B.safeRadius) * B.drainPerMetre,
  );
}

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

export interface WeatherInput {
  phase: WeatherPhase;
  intensity: number;
}

export const CALM: WeatherInput = { phase: 'calm', intensity: 0 };

export type WarmthSource = 'parent' | 'huddleCentre' | 'huddleEdge' | 'exposed';

// 目前適用的來源中取最高者：家長取暖圈、擠擠團、裸露
export function temperatureRate(
  distance: number,
  zoneRadius: number,
  neighbours: number,
  weather: WeatherInput,
): { rate: number; source: WarmthSource } {
  const blizzard = weather.phase === 'blizzard';
  const wind = blizzard ? B.perSecond.strongWind * weather.intensity : 0;
  let best: { rate: number; source: WarmthSource } = {
    rate: wind - drainRate(distance),
    source: 'exposed',
  };
  const consider = (rate: number, source: WarmthSource) => {
    if (rate > best.rate) best = { rate, source };
  };
  if (distance <= zoneRadius) {
    consider(
      blizzard ? B.perSecond.broodPouchBlizzard : B.perSecond.broodPouch,
      'parent',
    );
  }
  if (neighbours >= TUNING.huddle.centreMin) {
    consider(B.perSecond.huddleCentre, 'huddleCentre');
  } else if (neighbours >= 1) {
    consider(B.perSecond.huddleEdge, 'huddleEdge');
  }
  return best;
}

// 純函式：狀態 + dt + 離家長距離 + 鄰居數 + 天氣 → 新狀態
export function stepWarmth(
  state: WarmthState,
  dt: number,
  distance: number,
  zoneRadius: number,
  neighbours: number,
  weather: WeatherInput,
): WarmthState {
  const { rate } = temperatureRate(distance, zoneRadius, neighbours, weather);
  const temperature = clamp(state.temperature + rate * dt, B.min, B.max);
  const recovers =
    (distance <= zoneRadius && weather.phase !== 'blizzard') ||
    neighbours >= TUNING.huddle.centreMin;
  const hRate =
    state.temperature <= B.min
      ? -H.drainAtZeroTemp
      : recovers
        ? H.recoverInZone
        : 0;
  return { temperature, hp: clamp(state.hp + hRate * dt, H.min, H.max) };
}

// 玩家周圍的育幼團小企鵝數（距離 ≤ 倍數 × 兩者半徑和）
export function countNeighbours(
  chicks: { x: number; z: number; r: number }[],
  player: { x: number; z: number },
  playerRadius: number,
): number {
  let n = 0;
  for (const c of chicks) {
    const reach = TUNING.huddle.neighbourFactor * (c.r + playerRadius);
    if (Math.hypot(c.x - player.x, c.z - player.z) <= reach) n++;
  }
  return n;
}

export function distanceTo(
  player: { x: number; z: number },
  parent: { x: number; z: number },
): number {
  return Math.hypot(player.x - parent.x, player.z - parent.z);
}

// 發抖強度 0–1：剛低於門檻為 0，體溫 0 為 1
export function shiverAmount(temperature: number): number {
  if (temperature >= Wm.shiverBelow) return 0;
  return 1 - Math.max(temperature, B.min) / Wm.shiverBelow;
}

export function createWarmth() {
  const state: WarmthState = { temperature: B.max, hp: H.start };
  return {
    state,
    inZone: false,
    distance: 0,
    drain: 0, // 距離造成的每秒失溫（0 = 安全半徑內）
    rate: 0, // 目前每秒體溫變化
    source: 'exposed' as WarmthSource,
    update(
      dt: number,
      player: { x: number; z: number },
      parent: { x: number; z: number },
      chickRadius: number,
      neighbours: number,
      weather: WeatherInput,
    ) {
      const zone = zoneRadiusFor(chickRadius);
      this.distance = distanceTo(player, parent);
      this.inZone = this.distance <= zone;
      this.drain = drainRate(this.distance);
      const r = temperatureRate(this.distance, zone, neighbours, weather);
      this.rate = r.rate;
      this.source = r.source;
      Object.assign(
        state,
        stepWarmth(state, dt, this.distance, zone, neighbours, weather),
      );
    },
  };
}
