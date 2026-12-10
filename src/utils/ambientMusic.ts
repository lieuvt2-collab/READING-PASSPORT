/**
 * Gentle, cozy storybook ambient music synthesizer (felt-piano / celesta & warm pad)
 * built on the Web Audio API with zero external audio asset dependencies.
 */

type MusicStateListener = (state: AmbientMusicState) => void;

export interface AmbientMusicState {
  enabled: boolean;
  playing: boolean;
  waitingForGesture: boolean;
}

interface MelodyStep {
  melody?: number;
  harmony?: number;
  bass?: number;
  vel?: number;
}

// MIDI note number to frequency (Hz)
function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Peaceful, warm 32-step (~15.5s loop) Ghibli-inspired reading melody in F Major / D Minor 9
const SCORE: MelodyStep[] = [
  // Bar 1: Fmaj9
  { bass: 53, harmony: 60, melody: 69, vel: 0.78 },
  { melody: 72, vel: 0.62 },
  { harmony: 64, melody: 74, vel: 0.72 },
  { melody: 72, vel: 0.55 },
  // Bar 2: Cmaj7/E
  { bass: 52, harmony: 60, melody: 76, vel: 0.8 },
  { melody: 72, vel: 0.58 },
  { harmony: 67, melody: 74, vel: 0.7 },
  { melody: 72, vel: 0.52 },
  // Bar 3: Dm9
  { bass: 50, harmony: 57, melody: 69, vel: 0.78 },
  { melody: 72, vel: 0.6 },
  { harmony: 64, melody: 76, vel: 0.74 },
  { melody: 74, vel: 0.56 },
  // Bar 4: Am7
  { bass: 45, harmony: 57, melody: 72, vel: 0.74 },
  { melody: 69, vel: 0.56 },
  { harmony: 64, melody: 67, vel: 0.68 },
  {},
  // Bar 5: Bbmaj7
  { bass: 46, harmony: 58, melody: 69, vel: 0.78 },
  { melody: 70, vel: 0.62 },
  { harmony: 62, melody: 74, vel: 0.74 },
  { melody: 72, vel: 0.58 },
  // Bar 6: Fmaj7/A
  { bass: 45, harmony: 57, melody: 72, vel: 0.76 },
  { melody: 69, vel: 0.58 },
  { harmony: 60, melody: 67, vel: 0.7 },
  { melody: 69, vel: 0.55 },
  // Bar 7: Gm9 -> C9sus4
  { bass: 43, harmony: 58, melody: 70, vel: 0.76 },
  { melody: 69, vel: 0.58 },
  { bass: 48, harmony: 58, melody: 67, vel: 0.72 },
  { melody: 69, vel: 0.6 },
  // Bar 8: Fmaj9 resolve
  { bass: 53, harmony: 60, melody: 72, vel: 0.8 },
  { harmony: 64, vel: 0.45 },
  { melody: 69, vel: 0.62 },
  {},
];

const STEP_DURATION_SEC = 0.48; // Calm ~62.5 BPM eighth-note pace

class AmbientMusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private timerId: number | null = null;
  private stepIndex = 0;

  private enabled = true;
  private playing = false;
  private waitingForGesture = false;
  private gestureBound = false;
  private listeners = new Set<MusicStateListener>();

  public getState(): AmbientMusicState {
    return {
      enabled: this.enabled,
      playing: this.playing,
      waitingForGesture: this.waitingForGesture,
    };
  }

  public subscribe(listener: MusicStateListener): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit() {
    const snapshot = this.getState();
    this.listeners.forEach((fn) => fn(snapshot));
  }

  private ensureGraph(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (this.ctx) return this.ctx;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    const ctx = new AudioCtx();
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);

    // Gentle warm lowpass filter on master bus so tone stays dreamy and never harsh
    const masterFilter = ctx.createBiquadFilter();
    masterFilter.type = 'lowpass';
    masterFilter.frequency.setValueAtTime(2400, ctx.currentTime);
    masterFilter.Q.setValueAtTime(0.5, ctx.currentTime);

    // Soft echo tail for cozy library / storybook room warmth
    const delay = ctx.createDelay(1.0);
    delay.delayTime.setValueAtTime(0.38, ctx.currentTime);
    const delayFilter = ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.setValueAtTime(1350, ctx.currentTime);
    const feedback = ctx.createGain();
    feedback.gain.setValueAtTime(0.32, ctx.currentTime);
    const wetGain = ctx.createGain();
    wetGain.gain.setValueAtTime(0.28, ctx.currentTime);

    master.connect(masterFilter);
    masterFilter.connect(ctx.destination);

    // Parallel wet reverb-like echo loop
    masterFilter.connect(delay);
    delay.connect(delayFilter);
    delayFilter.connect(feedback);
    feedback.connect(delay);
    delayFilter.connect(wetGain);
    wetGain.connect(ctx.destination);

    this.ctx = ctx;
    this.masterGain = master;
    return ctx;
  }

  private playTone(
    freq: number,
    startTime: number,
    duration: number,
    volume: number,
    kind: 'melody' | 'harmony' | 'bass'
  ) {
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;

    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const noteGain = ctx.createGain();
    const overtoneGain = ctx.createGain();

    if (kind === 'bass') {
      osc.type = 'sine';
      overtone.type = 'triangle';
      osc.frequency.setValueAtTime(freq, startTime);
      overtone.frequency.setValueAtTime(freq * 2, startTime);
      overtoneGain.gain.setValueAtTime(0.08, startTime);
    } else if (kind === 'harmony') {
      osc.type = 'sine';
      overtone.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);
      overtone.frequency.setValueAtTime(freq * 2, startTime);
      overtoneGain.gain.setValueAtTime(0.12, startTime);
    } else {
      // Felt piano / music-box warmth
      osc.type = 'triangle';
      overtone.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);
      overtone.frequency.setValueAtTime(freq * 2, startTime);
      overtoneGain.gain.setValueAtTime(0.18, startTime);
    }

    const attack = kind === 'bass' ? 0.14 : 0.028;
    const peak = Math.max(0.001, volume);

    noteGain.gain.setValueAtTime(0.0001, startTime);
    noteGain.gain.linearRampToValueAtTime(peak, startTime + attack);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(noteGain);
    overtone.connect(overtoneGain);
    overtoneGain.connect(noteGain);
    noteGain.connect(this.masterGain);

    osc.start(startTime);
    overtone.start(startTime);
    osc.stop(startTime + duration + 0.05);
    overtone.stop(startTime + duration + 0.05);
  }

  private scheduleStep() {
    if (!this.ctx || !this.playing) return;
    const step = SCORE[this.stepIndex % SCORE.length];
    this.stepIndex = (this.stepIndex + 1) % SCORE.length;

    const now = this.ctx.currentTime + 0.02;
    const v = step.vel ?? 0.65;

    if (step.bass) {
      this.playTone(midiToFreq(step.bass), now, STEP_DURATION_SEC * 3.8, 0.24 * v, 'bass');
    }
    if (step.harmony) {
      this.playTone(midiToFreq(step.harmony), now, STEP_DURATION_SEC * 2.4, 0.16 * v, 'harmony');
    }
    if (step.melody) {
      this.playTone(midiToFreq(step.melody), now, STEP_DURATION_SEC * 1.9, 0.24 * v, 'melody');
    }
  }

  private startLoop() {
    if (this.timerId !== null) return;
    this.scheduleStep();
    this.timerId = window.setInterval(() => {
      this.scheduleStep();
    }, STEP_DURATION_SEC * 1000);
  }

  private stopLoop() {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private bindGestureUnlock() {
    if (this.gestureBound || typeof window === 'undefined') return;
    this.gestureBound = true;

    const unlock = (event: Event) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest?.('[data-music-toggle="true"]')) {
        return;
      }
      this.unbindGestureUnlock();
      if (this.enabled && !this.playing) {
        void this.play();
      }
    };

    window.addEventListener('pointerdown', unlock, { passive: true, capture: true });
    window.addEventListener('keydown', unlock, { passive: true, capture: true });
    this.cleanupGesture = () => {
      window.removeEventListener('pointerdown', unlock, true);
      window.removeEventListener('keydown', unlock, true);
    };
  }

  private cleanupGesture: (() => void) | null = null;

  private unbindGestureUnlock() {
    if (this.cleanupGesture) {
      this.cleanupGesture();
      this.cleanupGesture = null;
    }
    this.gestureBound = false;
  }

  /** Attempt initial gentle playback on app load; gracefully falls back to unlocking on first tap/key */
  public initAutoplay() {
    if (!this.enabled) return;
    void this.play();
  }

  public async play() {
    this.enabled = true;
    const ctx = this.ensureGraph();
    if (!ctx || !this.masterGain) return;

    try {
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
    } catch {
      // Blocked until user interaction
    }

    if (ctx.state !== 'running') {
      this.playing = false;
      this.waitingForGesture = true;
      this.bindGestureUnlock();
      this.emit();
      return;
    }

    this.unbindGestureUnlock();
    this.waitingForGesture = false;
    this.playing = true;

    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
    this.masterGain.gain.linearRampToValueAtTime(0.32, now + 0.55);

    this.startLoop();
    this.emit();
  }

  public pause() {
    this.enabled = false;
    this.waitingForGesture = false;
    this.unbindGestureUnlock();

    if (this.ctx && this.masterGain && this.playing) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.3);
    }

    this.playing = false;
    this.stopLoop();
    this.emit();
  }

  public toggle() {
    if (this.playing) {
      this.pause();
    } else {
      void this.play();
    }
  }
}

export const ambientMusic = new AmbientMusicEngine();
