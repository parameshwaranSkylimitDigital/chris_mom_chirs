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

let musicTimer: number | null = null;
let musicPlaying = false;

const JINGLE_MELODY: Array<{ freq: number; beats: number }> = [
  { freq: 659.25, beats: 1 }, // E5
  { freq: 659.25, beats: 1 }, // E5
  { freq: 659.25, beats: 2 }, // E5
  { freq: 659.25, beats: 1 }, // E5
  { freq: 659.25, beats: 1 }, // E5
  { freq: 659.25, beats: 2 }, // E5
  { freq: 659.25, beats: 1 }, // E5
  { freq: 783.99, beats: 1 }, // G5
  { freq: 523.25, beats: 1.5 }, // C5
  { freq: 587.33, beats: 0.5 }, // D5
  { freq: 659.25, beats: 4 }, // E5
  { freq: 698.46, beats: 1 }, // F5
  { freq: 698.46, beats: 1 }, // F5
  { freq: 698.46, beats: 1.5 }, // F5
  { freq: 698.46, beats: 0.5 }, // F5
  { freq: 698.46, beats: 1 }, // F5
  { freq: 659.25, beats: 1 }, // E5
  { freq: 659.25, beats: 1 }, // E5
  { freq: 659.25, beats: 0.5 }, // E5
  { freq: 659.25, beats: 0.5 }, // E5
  { freq: 659.25, beats: 1 }, // E5
  { freq: 587.33, beats: 1 }, // D5
  { freq: 587.33, beats: 1 }, // D5
  { freq: 659.25, beats: 1 }, // E5
  { freq: 587.33, beats: 2 }, // D5
  { freq: 783.99, beats: 2 }, // G5
];

function scheduleJingleLoop() {
  if (!musicPlaying) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const beatSec = 0.24;
  let offset = 0;

  for (const n of JINGLE_MELODY) {
    const start = ctx.currentTime + offset;
    const dur = n.beats * beatSec;

    const osc = ctx.createOscillator();
    const bell = ctx.createOscillator();
    const gain = ctx.createGain();
    const bellGain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(n.freq, start);
    bell.type = "triangle";
    bell.frequency.setValueAtTime(n.freq * 2, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.075, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur * 0.92);

    bellGain.gain.setValueAtTime(0.2, start);

    osc.connect(gain);
    bell.connect(bellGain);
    bellGain.connect(gain);
    gain.connect(ctx.destination);

    osc.start(start);
    bell.start(start);
    osc.stop(start + dur);
    bell.stop(start + dur);

    offset += dur;
  }

  musicTimer = window.setTimeout(
    () => scheduleJingleLoop(),
    Math.round(offset * 1000)
  );
}

export function startJingleMusic(): void {
  if (musicPlaying) return;
  musicPlaying = true;
  scheduleJingleLoop();
}

export function stopJingleMusic(): void {
  musicPlaying = false;
  if (musicTimer !== null) {
    window.clearTimeout(musicTimer);
    musicTimer = null;
  }
}
