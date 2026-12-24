import { TUNING } from '../config/tuning';

const T = TUNING.weather;

export type WeatherPhase = 'calm' | 'warning' | 'blizzard';

export interface Weather {
  phase: WeatherPhase;
  /** 目前階段剩餘秒數 */
  timeLeft: number;
  /** 風吹向的方向（弧度，0 = +z，與朝向同一慣例） */
  wind: number;
  /** 線性進度 0–1：預警中爬升、暴風雪維持 1、結束後緩降 */
  ramp: number;
  /** 平滑強度 0–1 */
  intensity: number;
}

const between = (rand: () => number, lo: number, hi: number) =>
  lo + rand() * (hi - lo);
const smooth = (t: number) => t * t * (3 - 2 * t);

export function createWeather(
  rand: () => number,
  firstWarningIn?: number,
): Weather {
  return {
    phase: 'calm',
    timeLeft: firstWarningIn ?? between(rand, T.firstCalmMin, T.firstCalmMax),
    wind: 0,
    ramp: 0,
    intensity: 0,
  };
}

// 純函式（給定 rand）：天氣狀態 + dt → 新狀態
export function stepWeather(
  w: Weather,
  dt: number,
  rand: () => number,
): Weather {
  let { phase, timeLeft, wind } = w;
  timeLeft -= dt;
  while (timeLeft <= 0) {
    if (phase === 'calm') {
      phase = 'warning';
      timeLeft += T.warningSeconds;
      wind = rand() * Math.PI * 2;
    } else if (phase === 'warning') {
      phase = 'blizzard';
      timeLeft += between(rand, T.blizzardMin, T.blizzardMax);
    } else {
      phase = 'calm';
      timeLeft += between(rand, T.calmMin, T.calmMax);
    }
  }
  let ramp = w.ramp;
  if (phase === 'warning') {
    ramp = Math.max(ramp, 1 - timeLeft / T.warningSeconds);
  } else if (phase === 'blizzard') {
    ramp = 1;
  } else {
    ramp = Math.max(0, ramp - dt / T.easeOutSeconds);
  }
  return { phase, timeLeft, wind, ramp, intensity: smooth(ramp) };
}

// 除錯用：平靜時直接跳到預警
export function startWarning(w: Weather, rand: () => number): Weather {
  if (w.phase !== 'calm') return w;
  return {
    ...w,
    phase: 'warning',
    timeLeft: T.warningSeconds,
    wind: rand() * Math.PI * 2,
  };
}
