import { TUNING } from '../config/tuning';
import { writeSave, type SaveData } from './save';

// snapshot 回傳 null 代表現在不該存（例如白茫茫期間）
export function createAutosave(snapshot: () => SaveData | null) {
  let timer = 0;
  let stopped = false;
  function flush() {
    if (stopped) return;
    const s = snapshot();
    if (s) writeSave(s);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush();
  });
  window.addEventListener('pagehide', flush);
  return {
    update(dt: number) {
      timer += dt;
      if (timer < TUNING.save.intervalSeconds) return;
      timer = 0;
      flush();
    },
    flush,
    stop() {
      stopped = true;
    },
  };
}
