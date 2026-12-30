import { loadSoundEnabled, saveSoundEnabled } from './storage';

let audioContext: AudioContext | null = null;
let enabled = loadSoundEnabled();

type Wave = OscillatorType;

interface Tone {
  freq: number;
  start?: number;
  duration: number;
  gain?: number;
  type?: Wave;
  slideTo?: number;
}

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioContext) {
    const Ctor =
      window.AudioContext ??
      (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      audioContext = new Ctor();
    } catch {
      return null;
    }
  }
  if (audioContext.state === 'suspended') {
    void audioContext.resume().catch(() => undefined);
  }
  return audioContext;
}

function playTones(tones: Tone[]): void {
  if (!enabled) return;
  const context = getContext();
  if (!context) return;

  const now = context.currentTime;
  for (const tone of tones) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const startAt = now + (tone.start ?? 0);
    const peak = tone.gain ?? 0.05;

    oscillator.type = tone.type ?? 'sine';
    oscillator.frequency.setValueAtTime(tone.freq, startAt);
    if (tone.slideTo) {
      oscillator.frequency.exponentialRampToValueAtTime(tone.slideTo, startAt + tone.duration);
    }

    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(peak, startAt + Math.min(0.025, tone.duration / 3));
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + tone.duration);

    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(startAt);
    oscillator.stop(startAt + tone.duration + 0.06);
  }
}

export function isSoundEnabled(): boolean {
  return enabled;
}

export function setSoundEnabled(value: boolean): void {
  enabled = value;
  saveSoundEnabled(value);
  if (value) sounds.tap();
}

export function unlockAudio(): void {
  if (!enabled) return;
  getContext();
}

export const sounds = {
  tap(): void {
    playTones([{ freq: 560, duration: 0.09, gain: 0.035, type: 'sine', slideTo: 640 }]);
  },
  ready(): void {
    playTones([
      { freq: 523.25, duration: 0.16, gain: 0.04, type: 'sine' },
      { freq: 659.25, start: 0.08, duration: 0.2, gain: 0.035, type: 'sine' },
    ]);
  },
  flip(): void {
    playTones([
      { freq: 360, duration: 0.16, gain: 0.045, type: 'triangle', slideTo: 720 },
      { freq: 880, start: 0.14, duration: 0.18, gain: 0.03, type: 'sine' },
    ]);
  },
  stamp(): void {
    playTones([
      { freq: 210, duration: 0.13, gain: 0.075, type: 'sine', slideTo: 120 },
      { freq: 700, start: 0.03, duration: 0.1, gain: 0.03, type: 'triangle' },
    ]);
  },
  wrong(): void {
    playTones([
      { freq: 220, duration: 0.12, gain: 0.05, type: 'square', slideTo: 150 },
      { freq: 180, start: 0.09, duration: 0.14, gain: 0.045, type: 'square', slideTo: 120 },
    ]);
  },
  miss(): void {
    playTones([
      { freq: 392, duration: 0.16, gain: 0.04, type: 'sine', slideTo: 370 },
      { freq: 311.13, start: 0.14, duration: 0.26, gain: 0.04, type: 'sine', slideTo: 277.18 },
    ]);
  },
  win(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    playTones(
      notes.map((freq, index) => ({
        freq,
        start: index * 0.11,
        duration: index === notes.length - 1 ? 0.55 : 0.3,
        gain: 0.045,
        type: 'sine' as const,
      })),
    );
  },
  lose(): void {
    playTones([
      { freq: 440, duration: 0.28, gain: 0.035, type: 'sine' },
      { freq: 349.23, start: 0.16, duration: 0.34, gain: 0.035, type: 'sine' },
      { freq: 293.66, start: 0.33, duration: 0.46, gain: 0.03, type: 'sine' },
    ]);
  },
  countdown(go: boolean): void {
    playTones([
      {
        freq: go ? 784 : 440,
        duration: go ? 0.4 : 0.12,
        gain: go ? 0.05 : 0.035,
        type: 'sine',
      },
      ...(go ? [{ freq: 1046.5, start: 0.05, duration: 0.45, gain: 0.04, type: 'sine' as const }] : []),
    ]);
  },
};
