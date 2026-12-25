import { MUSIC_TRACKS, MusicTrack, MusicTrackId, SoundGroup } from './types';

export class DeepFreezeAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private stepIdx = 0;
  private muted = false;

  public currentTrack: MusicTrack | null = null;
  public isPlaying = false;
  public onTrackEnd: (() => void) | null = null;
  private trackElapsed = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.32;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
  }

  public setMuted(m: boolean) {
    this.muted = m;
    if (this.masterGain) {
      this.masterGain.gain.value = m ? 0 : 0.32;
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    slideTo?: number,
    delay = 0,
  ) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + duration);
    }
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  private playNoiseBurst(duration: number, volume: number, filterFreq: number, q = 1) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const size = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buf = ctx.createBuffer(1, size, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < size; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / size);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start();
  }

  public playBlock(group: SoundGroup, action: 'break' | 'place' | 'step') {
    const vol = action === 'step' ? 0.14 : action === 'place' ? 0.28 : 0.36;
    const rand = 0.9 + Math.random() * 0.2;
    switch (group) {
      case 'ice':
      case 'crystal':
        this.playTone(980 * rand, 0.12, 'triangle', vol * 0.7, 620 * rand);
        this.playTone(1580 * rand, 0.09, 'sine', vol * 0.45, 1920 * rand, 0.015);
        this.playNoiseBurst(0.08, vol * 0.45, 2900, 1.5);
        break;
      case 'glass':
        this.playNoiseBurst(0.18, vol * 0.9, 3600, 2.2);
        this.playTone(1900 * rand, 0.14, 'sine', vol * 0.5, 920 * rand);
        this.playTone(2500 * rand, 0.09, 'triangle', vol * 0.4, 1400 * rand, 0.02);
        break;
      case 'snow':
        this.playNoiseBurst(0.11, vol * 0.75, 1200 * rand, 0.7);
        break;
      case 'wood':
        this.playTone(180 * rand, 0.09, 'square', vol * 0.32, 95 * rand);
        this.playNoiseBurst(0.07, vol * 0.35, 700, 1.2);
        break;
      case 'grass':
        this.playNoiseBurst(0.09, vol * 0.5, 900 * rand, 0.8);
        break;
      case 'stone':
      default:
        this.playTone(135 * rand, 0.09, 'triangle', vol * 0.5, 72 * rand);
        this.playNoiseBurst(0.09, vol * 0.5, 600, 1.1);
        break;
    }
  }

  public playBrittleCrack() {
    this.playNoiseBurst(0.08, 0.35, 3400, 3);
    this.playTone(1420 + Math.random() * 400, 0.06, 'sawtooth', 0.12, 600);
  }

  public playIcicleShatter() {
    this.playNoiseBurst(0.24, 0.48, 3200, 1.8);
    this.playTone(1800, 0.16, 'triangle', 0.25, 420);
    this.playTone(2400, 0.12, 'sine', 0.2, 1200, 0.03);
    this.playTone(1350, 0.14, 'sine', 0.18, 600, 0.06);
  }

  public playThrow() {
    this.playNoiseBurst(0.11, 0.28, 1600, 1.4);
    this.playTone(420, 0.11, 'sine', 0.2, 740);
  }

  public playFreezeHit() {
    this.playTone(1120, 0.16, 'triangle', 0.28, 480);
    this.playTone(1680, 0.18, 'sine', 0.22, 880, 0.02);
    this.playNoiseBurst(0.14, 0.3, 2800, 2);
  }

  public playFrostbiteGroan() {
    const f = 140 + Math.random() * 35;
    this.playTone(f, 0.28, 'sawtooth', 0.14, f * 0.65);
    this.playTone(f * 1.45, 0.22, 'triangle', 0.08, f * 0.9, 0.04);
  }

  public playFrostbiteHurt() {
    this.playTone(280, 0.12, 'sawtooth', 0.2, 110);
    this.playNoiseBurst(0.08, 0.25, 1900, 2);
  }

  public playHealWarm() {
    this.playTone(440, 0.18, 'sine', 0.2, 554);
    this.playTone(659, 0.24, 'sine', 0.18, 880, 0.08);
  }

  public playCraft() {
    this.playTone(523, 0.08, 'triangle', 0.22);
    this.playTone(784, 0.14, 'triangle', 0.2, undefined, 0.07);
  }

  public playBell() {
    this.playTone(622, 0.9, 'sine', 0.34);
    this.playTone(1244, 0.55, 'triangle', 0.16);
    this.playTone(1866, 0.32, 'sine', 0.09);
  }

  public playVillagerHrmm(happy = false) {
    if (happy) {
      this.playTone(230, 0.14, 'triangle', 0.18, 290);
      this.playTone(290, 0.16, 'triangle', 0.18, 340, 0.1);
    } else {
      this.playTone(215, 0.22, 'sawtooth', 0.11, 185);
    }
  }

  public playEat() {
    this.playNoiseBurst(0.07, 0.22, 1200, 1.4);
    this.playNoiseBurst(0.06, 0.16, 950, 1.6);
    this.playTone(580, 0.08, 'sine', 0.08, 720, 0.18);
  }

  public playXp() {
    this.playTone(880, 0.08, 'sine', 0.12, 1180);
    this.playTone(1320, 0.12, 'sine', 0.1, 1560, 0.06);
  }

  // Procedural Jukebox Music Engine: "Flurry" (26.4), "Glacier", "Aurora"
  public startTrack(trackId: MusicTrackId) {
    this.stopMusic();
    const track = MUSIC_TRACKS.find((t) => t.id === trackId) ?? MUSIC_TRACKS[0];
    this.currentTrack = track;
    this.isPlaying = true;
    this.stepIdx = 0;
    this.trackElapsed = 0;

    const stepMs = Math.round((60 / track.bpm / 2) * 1000); // 8th notes

    const melodies: Record<MusicTrackId, { lead: number[]; bass: number[]; arp: number[] }> = {
      flurry: {
        // Crisp upbeat winter synth track ("Flurry")
        lead: [523.25, 0, 659.25, 783.99, 698.46, 0, 659.25, 587.33, 523.25, 587.33, 659.25, 0, 783.99, 1046.5, 880, 0],
        bass: [130.81, 0, 130.81, 0, 174.61, 0, 174.61, 0, 196.0, 0, 196.0, 0, 164.81, 0, 146.83, 0],
        arp: [523.25, 659.25, 783.99, 1046.5, 698.46, 880, 1046.5, 880, 783.99, 987.77, 1174.66, 987.77, 659.25, 783.99, 987.77, 783.99],
      },
      glacier: {
        lead: [392.0, 0, 0, 493.88, 587.33, 0, 493.88, 0, 440.0, 0, 392.0, 0, 329.63, 0, 392.0, 0],
        bass: [98.0, 0, 0, 0, 123.47, 0, 0, 0, 110.0, 0, 0, 0, 82.41, 0, 98.0, 0],
        arp: [392, 493.88, 587.33, 784, 493.88, 587.33, 784, 987.77, 440, 523.25, 659.25, 880, 329.63, 392, 493.88, 659.25],
      },
      aurora: {
        lead: [659.25, 0, 783.99, 0, 987.77, 880, 783.99, 0, 659.25, 0, 587.33, 0, 523.25, 659.25, 587.33, 0],
        bass: [164.81, 0, 0, 164.81, 146.83, 0, 0, 146.83, 130.81, 0, 0, 130.81, 123.47, 0, 146.83, 0],
        arp: [659.25, 987.77, 1318.5, 987.77, 587.33, 880, 1174.66, 880, 523.25, 783.99, 1046.5, 783.99, 587.33, 783.99, 987.77, 783.99],
      },
    };

    const m = melodies[track.id];

    this.musicTimer = window.setInterval(() => {
      if (!this.isPlaying || !this.currentTrack) return;
      const i = this.stepIdx % 16;
      const leadNote = m.lead[i];
      const bassNote = m.bass[i];
      const arpNote = m.arp[i];

      if (leadNote > 0) this.playTone(leadNote, 0.24, 'triangle', 0.11);
      if (bassNote > 0) this.playTone(bassNote, 0.26, 'sine', 0.13);
      if (arpNote > 0 && !this.muted) this.playTone(arpNote, 0.14, 'sine', 0.045);

      this.stepIdx++;
      this.trackElapsed += stepMs / 1000;
      if (this.trackElapsed >= track.durationSec) {
        this.onTrackEnd?.();
      }
    }, stepMs);
  }

  public stopMusic() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.isPlaying = false;
    this.currentTrack = null;
  }

  public dispose() {
    this.stopMusic();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
