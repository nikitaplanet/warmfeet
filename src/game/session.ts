import { TUNING } from '../config/tuning';
import { clearSave, readSave } from './save';
import { randomSeed } from './rng';
import { secondsForDay } from './clock';

export interface StartState {
  seed: number;
  elapsed: number;
  hp: number;
  temperature: number;
  /** 'resumed' = 讀到存檔；'invalid' = 存檔壞了已移除 */
  from: 'fresh' | 'resumed' | 'invalid';
}

// 決定開局狀態：存檔 > 全新；?debug 的 seed / day 會蓋掉對應的存檔值
export function resolveStart(params: URLSearchParams, debug: boolean) {
  const saved = readSave();
  if (saved.status === 'invalid') clearSave();
  const s: StartState = {
    seed: randomSeed(),
    elapsed: 0,
    hp: TUNING.hp.start,
    temperature: TUNING.bodyTemp.max,
    from: saved.status === 'invalid' ? 'invalid' : 'fresh',
  };
  if (saved.status === 'ok') {
    const d = saved.data;
    Object.assign(s, {
      seed: d.seed,
      elapsed: d.elapsed,
      hp: d.hp,
      temperature: d.temperature,
      from: 'resumed',
    });
  }
  if (debug) {
    const seedText = params.get('seed');
    const seed = Number(seedText);
    if (seedText !== null && Number.isFinite(seed) && seed >= 0) {
      s.seed = Math.floor(seed) >>> 0;
    }
    const day = Number(params.get('day'));
    if (Number.isFinite(day) && day >= 1) s.elapsed = secondsForDay(day);
  }
  return s;
}

// 清掉存檔並重新載入（網址上的 debug 覆寫一併拿掉）；先停掉自動存檔，免得離開頁面時又寫回去
export function restartGame(stopAutosave: () => void) {
  stopAutosave();
  clearSave();
  const url = new URL(location.href);
  for (const k of ['seed', 'day', 'spawn']) url.searchParams.delete(k);
  location.replace(url);
}
