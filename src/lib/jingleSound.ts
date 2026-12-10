const SOUND_PREF_KEY = "chris_mom_jingle_sound";

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctx =
    window.AudioContext ||
    (window as Window & { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === "suspended") {
    void audioCtx.resume();
  }
  return audioCtx;
}

export function isJingleSoundEnabled(): boolean {
  if (typeof window === "undefined") return true;
  return localStorage.getItem(SOUND_PREF_KEY) !== "0";
}

export function setJingleSoundEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(SOUND_PREF_KEY, enabled ? "1" : "0");
}

/**
 * Synthesizes a cheerful Santa sleigh-bell chime ("Jingle Bells" motif + bell shimmer)
 * using the Web Audio API with zero external audio files.
 */
export function playSantaJingle(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  // E5, E5, E5, G5, C5, D5, E5 (quick festive bell motif)
  const notes: Array<{ freq: number; offset: number; dur: number }> = [
    { freq: 659.25, offset: 0.0, dur: 0.14 },
    { freq: 659.25, offset: 0.14, dur: 0.14 },
    { freq: 659.25, offset: 0.28, dur: 0.24 },
    { freq: 783.99, offset: 0.52, dur: 0.16 },
    { freq: 1046.5, offset: 0.68, dur: 0.38 },
  ];

  for (const n of notes) {
    const start = now + n.offset;

    // Primary bell tone (sine) + metallic overtone (triangle)
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = "sine";
    osc1.frequency.setValueAtTime(n.freq, start);

    osc2.type = "triangle";
    osc2.frequency.setValueAtTime(n.freq * 2, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.16, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + n.dur);

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.25, start);

    osc1.connect(gain);
    osc2.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(start);
    osc2.start(start);
    osc1.stop(start + n.dur + 0.02);
    osc2.stop(start + n.dur + 0.02);
  }
}
