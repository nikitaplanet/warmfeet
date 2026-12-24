import { TUNING } from '../config/tuning';
import type { CallAudio } from './callAudio';
import type { Penguin } from './colony';

const C = TUNING.call;

export interface Answer {
  /** 成年企鵝在 adults 陣列的索引（0 = 家長） */
  adult: number;
  kind: 'parent' | 'other';
  pattern: number[];
  delay: number;
  distance: number;
}

export interface ActiveAnswer {
  answer: Answer;
  /** 呼叫後經過的秒數 */
  t: number;
}

// 回應從 delay 開始，持續 answerSeconds；回傳 0..1 的淡入淡出
export function answerEnvelope(age: number): number {
  if (age < 0 || age > C.answerSeconds) return 0;
  return Math.min(1, age / C.fadeIn, (C.answerSeconds - age) / C.fadeOut);
}

export function createCall(
  adults: Penguin[],
  calls: { parent: number[]; others: number[][] },
  player: { x: number; z: number },
  audio: CallAudio,
) {
  let cooldownLeft = 0;
  let count = 0;
  let active: ActiveAnswer[] = [];
  let last: Answer[] = [];

  function trigger(): void {
    const dist = (a: Penguin) => Math.hypot(a.x - player.x, a.z - player.z);
    const answers: Answer[] = [];
    const parentDist = dist(adults[0]);
    answers.push({
      adult: 0,
      kind: 'parent',
      pattern: calls.parent,
      delay: C.answerDelayBase + parentDist * C.answerDelayPerMetre,
      distance: parentDist,
    });
    adults
      .map((a, i) => ({ i, d: dist(a) }))
      .filter((e) => e.i > 0 && e.d <= C.nearbyRange)
      .sort((a, b) => a.d - b.d)
      .slice(0, C.maxOthers)
      .forEach((e, rank) => {
        answers.push({
          adult: e.i,
          kind: 'other',
          pattern: calls.others[e.i - 1],
          delay:
            C.answerDelayBase +
            e.d * C.answerDelayPerMetre +
            C.otherStagger * (rank + 1),
          distance: e.d,
        });
      });
    audio.chirp();
    for (const a of answers) {
      audio.answer(a.pattern, a.delay, a.kind, a.distance);
    }
    // 同一隻的舊回應被新的取代
    active = active
      .filter((x) => !answers.some((a) => a.adult === x.answer.adult))
      .concat(answers.map((answer) => ({ answer, t: 0 })));
    last = answers;
    count++;
  }

  return {
    /** 冷卻中回傳 false；force 略過冷卻（debug 用） */
    tryCall(force = false): boolean {
      if (cooldownLeft > 0 && !force) return false;
      cooldownLeft = C.cooldown;
      trigger();
      return true;
    },
    update(dt: number): void {
      cooldownLeft = Math.max(0, cooldownLeft - dt);
      for (const x of active) x.t += dt;
      active = active.filter((x) => x.t <= x.answer.delay + C.answerSeconds);
    },
    clear(): void {
      active = [];
    },
    get active() {
      return active;
    },
    get last() {
      return last;
    },
    get cooldownLeft() {
      return cooldownLeft;
    },
    /** 家長回應期間的光暈強度 0..1 */
    get parentGlow() {
      let g = 0;
      for (const x of active) {
        if (x.answer.kind === 'parent') {
          g = Math.max(g, answerEnvelope(x.t - x.answer.delay));
        }
      }
      return g;
    },
    /** 已呼叫次數（UI 用來觸發呼叫圈） */
    get count() {
      return count;
    },
  };
}

export type Call = ReturnType<typeof createCall>;
