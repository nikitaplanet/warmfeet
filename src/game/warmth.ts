import { TUNING } from '../config/tuning';

const B = TUNING.bodyTemp;
const Wm = TUNING.warmth;

export interface WarmthState {
  temperature: number;
}

// 純函式：狀態 + dt + 是否在取暖圈 → 新狀態
export function stepWarmth(
  state: WarmthState,
  dt: number,
  inWarmZone: boolean,
): WarmthState {
  const rate = inWarmZone ? B.perSecond.broodPouch : B.perSecond.stillAirIce;
  const t = state.temperature + rate * dt;
  return { temperature: Math.min(B.max, Math.max(B.min, t)) };
}

export function isInWarmZone(
  player: { x: number; z: number },
  parent: { x: number; z: number },
): boolean {
  return Math.hypot(player.x - parent.x, player.z - parent.z) <= Wm.zoneRadius;
}

// 發抖強度 0–1：剛低於門檻為 0，體溫 0 為 1
export function shiverAmount(temperature: number): number {
  if (temperature >= Wm.shiverBelow) return 0;
  return 1 - Math.max(temperature, B.min) / Wm.shiverBelow;
}

export function createWarmth() {
  const state: WarmthState = { temperature: B.max };
  return {
    state,
    inZone: false,
    update(
      dt: number,
      player: { x: number; z: number },
      parent: { x: number; z: number },
    ) {
      this.inZone = isInWarmZone(player, parent);
      state.temperature = stepWarmth(state, dt, this.inZone).temperature;
    },
  };
}
