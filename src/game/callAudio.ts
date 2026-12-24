import { TUNING } from '../config/tuning';

const A = TUNING.call.audio;

export type VoiceKind = 'parent' | 'other';

// 用 Web Audio 現場合成，沒有音檔；AudioContext 在第一次呼叫時才建立
export function createCallAudio() {
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let unavailable = false;
  let tones = 0;

  function ensure(): AudioContext | null {
    if (unavailable) return null;
    try {
      if (!ctx) {
        const Ctor =
          window.AudioContext ??
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (!Ctor) {
          unavailable = true;
          return null;
        }
        ctx = new Ctor();
        master = ctx.createGain();
        master.gain.value = A.master;
        master.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') void ctx.resume();
      return ctx;
    } catch {
      unavailable = true;
      return null;
    }
  }

  function envelope(g: GainNode, t: number, peak: number, length: number) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.02);
    g.gain.setValueAtTime(peak, t + length * 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  }

  function chirp(): void {
    const c = ensure();
    if (!c || !master) return;
    try {
      const t = c.currentTime + 0.01;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(A.chickFreqFrom, t);
      osc.frequency.exponentialRampToValueAtTime(
        A.chickFreqTo,
        t + A.chickSeconds,
      );
      envelope(g, t, A.chickGain, A.chickSeconds);
      osc.connect(g).connect(master);
      osc.start(t);
      osc.stop(t + A.chickSeconds + 0.05);
      tones++;
    } catch {
      /* 靜默略過 */
    }
  }

  // 成年企鵝：較低、帶鼻音的號角聲（鋸齒波 + 方波經帶通濾波）
  function answer(
    pattern: number[],
    delay: number,
    kind: VoiceKind,
    distance: number,
  ): void {
    const c = ensure();
    if (!c || !master) return;
    try {
      const distGain = Math.max(
        A.minDistanceGain,
        1 / (1 + distance / A.rolloffMetres),
      );
      const peak = (kind === 'parent' ? A.parentGain : A.otherGain) * distGain;
      const step = A.noteSeconds + A.noteGap;
      pattern.forEach((note, i) => {
        const t = c.currentTime + delay + i * step;
        const f =
          A.adultBaseFreq * 2 ** ((note * A.adultSemitonesPerLevel) / 12);
        const filter = c.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = A.nasalFreq;
        filter.Q.value = A.nasalQ;
        const g = c.createGain();
        envelope(g, t, peak, A.noteSeconds);
        filter.connect(g).connect(master!);
        (['sawtooth', 'square'] as const).forEach((type, k) => {
          const osc = c.createOscillator();
          osc.type = type;
          // 號角式的起音：音高從略低處滑上來
          osc.frequency.setValueAtTime(f * 0.94 * (k ? 1.004 : 1), t);
          osc.frequency.linearRampToValueAtTime(f * (k ? 1.004 : 1), t + 0.05);
          const og = c.createGain();
          og.gain.value = k ? 0.35 : 0.65;
          osc.connect(og).connect(filter);
          osc.start(t);
          osc.stop(t + A.noteSeconds + 0.05);
        });
        tones++;
      });
    } catch {
      /* 靜默略過 */
    }
  }

  return {
    chirp,
    answer,
    get state(): string {
      return unavailable ? 'unavailable' : (ctx?.state ?? 'none');
    },
    get tones(): number {
      return tones;
    },
  };
}

export type CallAudio = ReturnType<typeof createCallAudio>;
