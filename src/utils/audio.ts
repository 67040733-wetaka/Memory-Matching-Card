let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  frequency: number,
  duration: number,
  type: OscillatorType = 'sine',
  volume: number = 0.08,
  delay: number = 0
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export const soundEffects = {
  correct(muted: boolean) {
    if (muted) return;
    playTone(523.25, 0.16, 'triangle', 0.07, 0);
    playTone(659.25, 0.18, 'triangle', 0.07, 0.08);
    playTone(783.99, 0.28, 'triangle', 0.08, 0.16);
  },
  wrong(muted: boolean) {
    if (muted) return;
    playTone(220, 0.14, 'sine', 0.07, 0);
    playTone(185, 0.2, 'sine', 0.07, 0.09);
  },
  hint(muted: boolean) {
    if (muted) return;
    playTone(587.33, 0.12, 'sine', 0.06, 0);
    playTone(880, 0.14, 'sine', 0.04, 0.06);
  },
  finish(muted: boolean) {
    if (muted) return;
    playTone(523.25, 0.18, 'triangle', 0.07, 0);
    playTone(659.25, 0.18, 'triangle', 0.07, 0.1);
    playTone(783.99, 0.2, 'triangle', 0.07, 0.2);
    playTone(1046.5, 0.4, 'triangle', 0.08, 0.32);
  },
};
