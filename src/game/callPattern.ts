import { TUNING } from '../config/tuning';
import { mulberry32 } from './rng';

const C = TUNING.call;

function randomPattern(rand: () => number): number[] {
  for (;;) {
    const p = Array.from({ length: C.noteCount }, () =>
      Math.floor(rand() * C.pitchLevels),
    );
    if (p.some((n) => n !== p[0])) return p;
  }
}

const diffCount = (a: number[], b: number[]) =>
  a.filter((n, i) => n !== b[i]).length;

// 每次載入由種子產生：家長的叫聲 + 其他成年企鵝各自的叫聲（互不相同）
export function generateCalls(seed: number, otherCount: number) {
  const rand = mulberry32(seed ^ 0x3c6ef372);
  const parent = randomPattern(rand);
  const others: number[][] = [];
  while (others.length < otherCount) {
    const p = randomPattern(rand);
    if (diffCount(p, parent) < C.minDifferentNotes) continue;
    if (others.some((o) => diffCount(p, o) === 0)) continue;
    others.push(p);
  }
  return { parent, others };
}
