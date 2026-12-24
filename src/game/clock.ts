import { TUNING } from '../config/tuning';

const secondsPerDay = TUNING.clock.secondsPerDay;

// 純函式：已遊玩秒數 → 第幾天（從 1 開始，無上限）
export function dayAt(elapsed: number): number {
  return 1 + Math.floor(elapsed / secondsPerDay);
}

export function secondsForDay(day: number): number {
  return (Math.max(1, Math.floor(day)) - 1) * secondsPerDay;
}

// 以幀 delta 累計遊玩時間；delta 已被限幅，分頁隱藏時自然暫停
export function createClock(startDay = 1) {
  let elapsed = secondsForDay(startDay);
  return {
    update(dt: number) {
      elapsed += dt;
    },
    get day() {
      return dayAt(elapsed);
    },
    get elapsed() {
      return elapsed;
    },
    setElapsed(s: number) {
      elapsed = s;
    },
    setDay(n: number) {
      elapsed = secondsForDay(n);
    },
  };
}
