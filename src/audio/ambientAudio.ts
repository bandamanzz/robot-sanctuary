import type { WeatherEvent } from '../types/simulation';

export class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private enabled = false;

  private masterGain: GainNode | null = null;
  private waterGain: GainNode | null = null;
  private rainGain: GainNode | null = null;

  private lastGreetTime = 0;

  public get isEnabled(): boolean {
    return this.enabled;
  }

  public toggle(): boolean {
    this.enabled = !this.enabled;
    if (this.enabled) {
      this.ensureInitialized();
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(0.45, this.ctx.currentTime, 0.25);
      }
    } else if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(0.0, this.ctx.currentTime, 0.15);
    }
    return this.enabled;
  }

  private ensureInitialized(): void {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    const master = ctx.createGain();
    master.gain.value = 0.0;
    master.connect(ctx.destination);
    this.masterGain = master;

    // Generate 3-second seamless pink-ish noise buffer for water & rain
    const bufferSize = ctx.sampleRate * 3;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.96300 * b1 + white * 0.2965164;
      b2 = 0.57000 * b2 + white * 1.0526913;
      data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.08;
    }

    // Canal Water Layer (soft low bandpass + subtle LFO)
    const waterSrc = ctx.createBufferSource();
    waterSrc.buffer = noiseBuffer;
    waterSrc.loop = true;

    const waterFilter = ctx.createBiquadFilter();
    waterFilter.type = 'bandpass';
    waterFilter.frequency.value = 420;
    waterFilter.Q.value = 1.4;

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.22;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 85;
    lfo.connect(lfoGain);
    lfoGain.connect(waterFilter.frequency);
    lfo.start();

    const waterGain = ctx.createGain();
    waterGain.gain.value = 0.08;
    waterSrc.connect(waterFilter);
    waterFilter.connect(waterGain);
    waterGain.connect(master);
    waterSrc.start();
    this.waterGain = waterGain;

    // Rain Patter Layer (higher soft filtered noise)
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = noiseBuffer;
    rainSrc.loop = true;

    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 1350;
    rainFilter.Q.value = 0.7;

    const rainGain = ctx.createGain();
    rainGain.gain.value = 0.0;
    rainSrc.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(master);
    rainSrc.start();
    this.rainGain = rainGain;
  }

  public updateAmbience(weather: WeatherEvent, waterRatio: number, isPaused: boolean): void {
    if (!this.enabled || !this.ctx || !this.waterGain || !this.rainGain) return;
    const now = this.ctx.currentTime;
    if (isPaused) {
      this.waterGain.gain.setTargetAtTime(0.01, now, 0.2);
      this.rainGain.gain.setTargetAtTime(0.0, now, 0.2);
      return;
    }
    const targetWater = 0.03 + Math.min(0.16, waterRatio * 0.34);
    const targetRain = weather === 'rain' ? 0.22 : 0.0;
    this.waterGain.gain.setTargetAtTime(targetWater, now, 0.5);
    this.rainGain.gain.setTargetAtTime(targetRain, now, 0.6);
  }

  public playGreetingBeep(): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    if (now - this.lastGreetTime < 1.1) return; // gentle rate limit
    this.lastGreetTime = now;

    const baseFreq = 680 + Math.random() * 280;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.setValueAtTime(baseFreq * 1.25, now + 0.055);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.045, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playLegendaryChime(): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    // Serene pentatonic harmonic chime (D5 - F#5 - A5 - E6)
    const notes = [587.33, 739.99, 880.0, 1318.51];
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const start = now + idx * 0.14;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(0.09, start + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 1.6);

      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 1.65);
    });
  }

  public playDiscoveryChime(isMilestone = false): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const notes = isMilestone ? [523.25, 659.25, 783.99, 1046.5, 1318.51] : [659.25, 880.0, 1174.66];
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const start = now + idx * (isMilestone ? 0.09 : 0.075);
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = isMilestone ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(isMilestone ? 0.08 : 0.055, start + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, start + (isMilestone ? 0.95 : 0.55));
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + (isMilestone ? 1.0 : 0.58));
    });
  }

  public playInterventionTone(kind: 'sluice' | 'crystal' | 'part'): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    if (kind === 'crystal') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(988, now);
      osc.frequency.exponentialRampToValueAtTime(1480, now + 0.12);
    } else if (kind === 'sluice') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.linearRampToValueAtTime(320, now + 0.14);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.linearRampToValueAtTime(390, now + 0.08);
    }
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.06, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playHatchChime(isLarge = false): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const notes = isLarge ? [392.0, 493.88, 587.33, 783.99, 987.77] : [587.33, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const start = now + idx * 0.065;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = isLarge ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(isLarge ? 0.075 : 0.05, start + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, start + (isLarge ? 0.65 : 0.42));
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + (isLarge ? 0.7 : 0.45));
    });
  }

  public playPredationCue(): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(145, now + 0.16);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.065, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  public playThunderCrack(): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    // Brief crisp electric zap + low thunder rumble
    const zap = this.ctx.createOscillator();
    const zapGain = this.ctx.createGain();
    zap.type = 'sawtooth';
    zap.frequency.setValueAtTime(1180, now);
    zap.frequency.exponentialRampToValueAtTime(190, now + 0.11);
    zapGain.gain.setValueAtTime(0.0001, now);
    zapGain.gain.linearRampToValueAtTime(0.08, now + 0.01);
    zapGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    zap.connect(zapGain);
    zapGain.connect(this.masterGain);
    zap.start(now);
    zap.stop(now + 0.16);

    const rumble = this.ctx.createOscillator();
    const rumbleGain = this.ctx.createGain();
    rumble.type = 'triangle';
    rumble.frequency.setValueAtTime(76, now + 0.04);
    rumble.frequency.exponentialRampToValueAtTime(38, now + 0.55);
    rumbleGain.gain.setValueAtTime(0.0001, now + 0.04);
    rumbleGain.gain.linearRampToValueAtTime(0.11, now + 0.09);
    rumbleGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.62);
    rumble.connect(rumbleGain);
    rumbleGain.connect(this.masterGain);
    rumble.start(now + 0.04);
    rumble.stop(now + 0.65);
  }

  public playPartImpact(): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320 + Math.random() * 140, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.14);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.085, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playCrystalErupt(): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const notes = [880, 1174.66, 1760];
    notes.forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + idx * 0.06;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.055, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  }

  public playEventCue(weather: WeatherEvent): void {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    if (weather === 'magnetic_storm') {
      this.playThunderCrack();
      return;
    }
    if (weather === 'crystal_bloom') {
      this.playCrystalErupt();
      return;
    }
    if (weather === 'ancient_resonance') {
      [196, 392, 587.33].forEach((freq, i) => {
        if (!this.ctx || !this.masterGain) return;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = i === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.05);
        g.gain.setValueAtTime(0.0001, now + i * 0.05);
        g.gain.linearRampToValueAtTime(i === 0 ? 0.1 : 0.045, now + 0.15 + i * 0.05);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 1.45);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(now + i * 0.05);
        osc.stop(now + 1.5);
      });
      return;
    }
    if (weather === 'high_water') {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(92, now + 0.55);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.09, now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.7);
      return;
    }
    // Gentle atmospheric shimmer chord for meteor_shower, aurora_night, solar_halo, pollen_wind, fog, rain, part_fall
    const chords: Partial<Record<WeatherEvent, number[]>> = {
      meteor_shower: [1046.5, 880, 659.25],
      aurora_night: [523.25, 783.99, 987.77],
      solar_halo: [587.33, 739.99, 880],
      pollen_wind: [659.25, 783.99, 1046.5],
      part_fall: [493.88, 392],
      fog: [293.66, 440],
      rain: [440, 523.25],
    };
    const notes = chords[weather];
    if (!notes) return;
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + idx * 0.11;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.045, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.75);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.8);
    });
  }
}
