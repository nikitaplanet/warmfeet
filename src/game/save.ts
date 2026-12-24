import { TUNING } from '../config/tuning';

const S = TUNING.save;

export const SAVE_VERSION = 1;

export interface SaveData {
  version: typeof SAVE_VERSION;
  seed: number;
  /** 遊玩秒數；天數與大小由它推出 */
  elapsed: number;
  hp: number;
  temperature: number;
  savedAt: number;
}

export type SaveResult =
  { status: 'none' } | { status: 'invalid' } | { status: 'ok'; data: SaveData };

const inRange = (v: unknown, lo: number, hi: number): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;

export function encodeSave(data: SaveData): string {
  return JSON.stringify(data);
}

// 純函式：不合格就回 null，不做半套載入
export function parseSave(raw: string): SaveData | null {
  let v: unknown;
  try {
    v = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return null;
  const o = v as Record<string, unknown>;
  if (o.version !== SAVE_VERSION) return null;
  if (
    !inRange(o.seed, 0, 0xffffffff) ||
    !Number.isInteger(o.seed) ||
    !inRange(o.elapsed, 0, S.maxElapsed) ||
    !inRange(o.hp, TUNING.hp.min, TUNING.hp.max) ||
    !inRange(o.temperature, TUNING.bodyTemp.min, TUNING.bodyTemp.max) ||
    !inRange(o.savedAt, 0, Number.MAX_SAFE_INTEGER)
  ) {
    return null;
  }
  return {
    version: SAVE_VERSION,
    seed: o.seed,
    elapsed: o.elapsed,
    hp: o.hp,
    temperature: o.temperature,
    savedAt: o.savedAt,
  };
}

// 以下全部包 try/catch：儲存被停用或已滿時，就只是不存檔
export function readSave(): SaveResult {
  let raw: string | null;
  try {
    raw = localStorage.getItem(S.key);
  } catch {
    return { status: 'none' };
  }
  if (raw === null) return { status: 'none' };
  const data = parseSave(raw);
  return data ? { status: 'ok', data } : { status: 'invalid' };
}

export function writeSave(data: SaveData): void {
  try {
    localStorage.setItem(S.key, encodeSave(data));
  } catch {
    // 無法儲存就算了
  }
}

export function clearSave(): void {
  try {
    localStorage.removeItem(S.key);
  } catch {
    // 無法儲存就算了
  }
}
