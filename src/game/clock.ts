import { TUNING } from '../config/tuning';

const secondsPerDay = TUNING.clock.secondsPerDay;

// 純函式：已遊玩秒數 → 第幾天（從 1 開始，無上限）
export function dayAt(elapsed: number): number {
  return 1 + Math.floor(elapsed / secondsPerDay);
}

// 以幀 delta 累計遊玩時間；delta 已被限幅，分頁隱藏時自然暫停
export function createClock(startDay = 1) {
  let elapsed = (Math.max(1, Math.floor(startDay)) - 1) * secondsPerDay;
  return {
    update(dt: number) {
      elapsed += dt;
    },
    get day() {
      return dayAt(elapsed);
    },
    setDay(n: number) {
      elapsed = (Math.max(1, Math.floor(n)) - 1) * secondsPerDay;
    },
  };
}
