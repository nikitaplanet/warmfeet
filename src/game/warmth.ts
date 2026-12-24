import { TUNING } from '../config/tuning';

const B = TUNING.bodyTemp;
const H = TUNING.hp;
const Wm = TUNING.warmth;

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

// 純函式：狀態 + dt + 離家長距離 → 新狀態
export function stepWarmth(
  state: WarmthState,
  dt: number,
  distance: number,
): WarmthState {
  const inZone = distance <= Wm.zoneRadius;
  const tRate = inZone ? B.perSecond.broodPouch : -drainRate(distance);
  const temperature = clamp(state.temperature + tRate * dt, B.min, B.max);
  const hRate =
    state.temperature <= B.min
      ? -H.drainAtZeroTemp
      : inZone
        ? H.recoverInZone
        : 0;
  return { temperature, hp: clamp(state.hp + hRate * dt, H.min, H.max) };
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
    drain: 0, // 目前每秒掉的體溫（0 = 沒在失溫）
    update(
      dt: number,
      player: { x: number; z: number },
      parent: { x: number; z: number },
    ) {
      this.distance = distanceTo(player, parent);
      this.inZone = this.distance <= Wm.zoneRadius;
      this.drain = drainRate(this.distance);
      Object.assign(state, stepWarmth(state, dt, this.distance));
    },
  };
}
