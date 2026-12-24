import { TUNING } from '../config/tuning';

const G = TUNING.growth;

// 純函式：第幾天 → 目標 scale（第 1 天 1，線性到 fullGrownDay，之後不變）
export function scaleForDay(day: number): number {
  const k = Math.min(1, Math.max(0, (day - 1) / (G.fullGrownDay - 1)));
  return 1 + (G.maxScale - 1) * k;
}

const smooth = (t: number) => t * t * (3 - 2 * t);

// 每天一階：天數改變時，在 easeSeconds 內緩動到新大小
export function createGrowth(startDay: number) {
  let current = scaleForDay(startDay);
  let from = current;
  let to = current;
  let t = 1;
  return {
    update(dt: number, day: number) {
      const target = scaleForDay(day);
      if (target !== to) {
        from = current;
        to = target;
        t = 0;
      }
      if (t < 1) {
        t = Math.min(1, t + dt / G.easeSeconds);
        current = from + (to - from) * smooth(t);
      }
      return current;
    },
    get scale() {
      return current;
    },
  };
}
