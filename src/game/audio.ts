import { WeatherState } from './types';

export class HorrorAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private droneOsc1: OscillatorNode | null = null;
  private droneOsc2: OscillatorNode | null = null;
  private droneGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private rainFilter: BiquadFilterNode | null = null;
  private rainSrc: AudioBufferSourceNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private muted = false;
  private lastHeartbeat = 0;
  private lastStep = 0;
  private lastBreath = 0;
  private lastEnemyStep = 0;
  private lastDrip = 0;
  private epilogueScoreTimer: number | null = null;
  private epilogueStep = 0;

  public init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.72;
    this.masterGain.connect(this.ctx.destination);

    // Deep ominous ambient drone
    this.droneGain = this.ctx.createGain();
    this.droneGain.gain.value = 0.075;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 128;

    this.droneOsc1 = this.ctx.createOscillator();
    this.droneOsc1.type = 'sawtooth';
    this.droneOsc1.frequency.value = 46.25;

    this.droneOsc2 = this.ctx.createOscillator();
    this.droneOsc2.type = 'triangle';
    this.droneOsc2.frequency.value = 48.0;

    this.droneOsc1.connect(filter);
    this.droneOsc2.connect(filter);
    filter.connect(this.droneGain);
    this.droneGain.connect(this.masterGain);
    this.droneOsc1.start();
    this.droneOsc2.start();

    // Continuous motorcycle/vehicle engine loop (muted until riding/intro)
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0.0;
    const engFilter = this.ctx.createBiquadFilter();
    engFilter.type = 'lowpass';
    engFilter.frequency.value = 260;
    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 44;
    this.engineOsc.connect(engFilter);
    engFilter.connect(this.engineGain);
    this.engineGain.connect(this.masterGain);
    this.engineOsc.start();

    // Continuous filtered rain & wind loop
    const rainBuf = this.createNoiseBuffer(2.0);
    if (rainBuf) {
      const rSrc = this.ctx.createBufferSource();
      rSrc.buffer = rainBuf;
      rSrc.loop = true;

      const rainFilter = this.ctx.createBiquadFilter();
      rainFilter.type = 'bandpass';
      rainFilter.frequency.value = 720;
      rainFilter.Q.value = 0.65;
      this.rainFilter = rainFilter;

      this.rainGain = this.ctx.createGain();
      this.rainGain.gain.value = 0.045;

      rSrc.connect(rainFilter);
      rainFilter.connect(this.rainGain);
      this.rainGain.connect(this.masterGain);
      rSrc.start();
      this.rainSrc = rSrc;
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, this.ctx.currentTime, 0.05);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private createNoiseBuffer(duration: number): AudioBuffer | null {
    if (!this.ctx) return null;
    const len = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  public setRainExposure(indoorsFactor: number) {
    this.setWeatherSound('calm_drizzle', indoorsFactor);
  }

  public setWeatherSound(weather: WeatherState, indoorsFactor: number) {
    if (!this.ctx || !this.rainGain) return;
    const weatherGainMul =
      weather === 'thunder_squall'
        ? 1.55
        : weather === 'heavy_monsoon'
        ? 1.32
        : weather === 'dense_fog'
        ? 0.62
        : 0.95;
    const target = (0.024 + indoorsFactor * 0.115) * weatherGainMul;
    this.rainGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.35);

    if (this.rainFilter) {
      const baseFreq =
        weather === 'thunder_squall'
          ? 960
          : weather === 'heavy_monsoon'
          ? 840
          : weather === 'dense_fog'
          ? 440
          : 680;
      const muffledFreq = baseFreq * (0.55 + indoorsFactor * 0.55);
      this.rainFilter.frequency.setTargetAtTime(muffledFreq, this.ctx.currentTime, 0.35);
    }
  }

  public playWindGust() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const buf = this.createNoiseBuffer(2.1);
    if (!buf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(220, now);
    bp.frequency.exponentialRampToValueAtTime(520, now + 0.85);
    bp.frequency.exponentialRampToValueAtTime(170, now + 2.0);
    bp.Q.value = 3.2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.085, now + 0.7);
    g.gain.exponentialRampToValueAtTime(0.001, now + 2.05);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    src.start(now);
  }

  public fadeAmbientOut(durationSec = 1.8) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.droneGain) {
      this.droneGain.gain.cancelScheduledValues(now);
      this.droneGain.gain.setValueAtTime(this.droneGain.gain.value, now);
      this.droneGain.gain.linearRampToValueAtTime(0.0005, now + durationSec);
    }
    if (this.rainGain) {
      this.rainGain.gain.cancelScheduledValues(now);
      this.rainGain.gain.setValueAtTime(this.rainGain.gain.value, now);
      this.rainGain.gain.linearRampToValueAtTime(0.0005, now + durationSec);
    }
  }

  public restoreAmbient() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.droneGain) {
      this.droneGain.gain.setTargetAtTime(0.075, now, 0.3);
    }
    if (this.rainGain) {
      this.rainGain.gain.setTargetAtTime(0.045, now, 0.3);
    }
  }

  public playThunder() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const buf = this.createNoiseBuffer(2.4);
    if (!buf) return;

    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(340, now);
    lp.frequency.exponentialRampToValueAtTime(75, now + 2.2);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.01, now);
    g.gain.linearRampToValueAtTime(0.32, now + 0.14);
    g.gain.exponentialRampToValueAtTime(0.001, now + 2.35);

    src.connect(lp);
    lp.connect(g);
    g.connect(this.masterGain);
    src.start(now);
  }

  public playWaterDrip(pan = 0) {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    if (now - this.lastDrip < 0.7) return;
    this.lastDrip = now;

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    const base = 980 + Math.random() * 340;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.45, now + 0.055);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.045, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.075);

    if (this.ctx.createStereoPanner) {
      const panner = this.ctx.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, pan));
      osc.connect(g);
      g.connect(panner);
      panner.connect(this.masterGain);
    } else {
      osc.connect(g);
      g.connect(this.masterGain);
    }
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playGlassBreak() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const buf = this.createNoiseBuffer(0.35);
    if (buf) {
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1800;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.24, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      src.connect(hp);
      hp.connect(g);
      g.connect(this.masterGain);
      src.start(now);
    }
    // Tinkling shards
    [0, 0.04, 0.09, 0.16].forEach((offset) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(2200 + Math.random() * 1900, now + offset);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.08, now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.12);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + offset);
      osc.stop(now + offset + 0.13);
    });
  }

  public playFootstep(
    surface: 'wood' | 'stone' | 'tile' | 'dirt' | 'grass',
    crouching: boolean,
    running: boolean
  ) {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const interval = running ? 0.28 : crouching ? 0.56 : 0.43;
    if (now - this.lastStep < interval) return;
    this.lastStep = now;

    const vol = crouching ? 0.06 : running ? 0.22 : 0.13;
    const buf = this.createNoiseBuffer(0.09);
    if (!buf) return;

    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value =
      surface === 'wood'
        ? 280 + Math.random() * 90
        : surface === 'stone'
        ? 520 + Math.random() * 140
        : surface === 'dirt'
        ? 360 + Math.random() * 80
        : surface === 'grass'
        ? 850 + Math.random() * 240
        : 410;
    filter.Q.value = surface === 'wood' ? 2.5 : surface === 'grass' ? 1.1 : 1.4;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(now);

    if (surface === 'wood' && Math.random() < (crouching ? 0.08 : 0.28)) {
      const creak = this.ctx.createOscillator();
      creak.type = 'sine';
      creak.frequency.setValueAtTime(160 + Math.random() * 80, now);
      creak.frequency.exponentialRampToValueAtTime(110, now + 0.18);
      const cg = this.ctx.createGain();
      cg.gain.setValueAtTime(0.028, now);
      cg.gain.exponentialRampToValueAtTime(0.0008, now + 0.18);
      creak.connect(cg);
      cg.connect(this.masterGain);
      creak.start(now);
      creak.stop(now + 0.19);
    }
  }

  public playSplashStep(crouching: boolean, running: boolean) {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const interval = running ? 0.32 : crouching ? 0.62 : 0.48;
    if (now - this.lastStep < interval) return;
    this.lastStep = now;

    const buf = this.createNoiseBuffer(0.22);
    if (!buf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(950, now);
    bp.frequency.exponentialRampToValueAtTime(420, now + 0.2);
    bp.Q.value = 1.4;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(crouching ? 0.07 : running ? 0.22 : 0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    src.start(now);
  }

  public playPhantomStep(pan: number, distance: number) {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const att = Math.max(0.15, 1 - distance / 18);
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(68, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + 0.15);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.19 * att, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    if (this.ctx.createStereoPanner) {
      const p = this.ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      osc.connect(g);
      g.connect(p);
      p.connect(this.masterGain);
    } else {
      osc.connect(g);
      g.connect(this.masterGain);
    }
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playDirectionalWhisper(pan: number) {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const buf = this.createNoiseBuffer(1.0);
    if (!buf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1150, now);
    bp.frequency.linearRampToValueAtTime(1950, now + 0.45);
    bp.frequency.linearRampToValueAtTime(780, now + 0.95);
    bp.Q.value = 6.5;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.1, now + 0.28);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.98);
    if (this.ctx.createStereoPanner) {
      const p = this.ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      src.connect(bp);
      bp.connect(g);
      g.connect(p);
      p.connect(this.masterGain);
    } else {
      src.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain);
    }
    src.start(now);
  }

  public playEnemySpatialStep(distance: number, pan: number, chasing: boolean, minInterval?: number) {
    if (!this.ctx || !this.masterGain || this.muted || distance > 20) return;
    const now = this.ctx.currentTime;
    const interval = minInterval ?? (chasing ? 0.3 : 0.52);
    if (now - this.lastEnemyStep < interval) return;
    this.lastEnemyStep = now;

    const att = Math.max(0, 1 - distance / 18);
    const vol = (chasing ? 0.28 : 0.18) * att * att;
    if (vol < 0.01) return;

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(chasing ? 78 : 58, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.14);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    if (this.ctx.createStereoPanner) {
      const panner = this.ctx.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, pan));
      osc.connect(g);
      g.connect(panner);
      panner.connect(this.masterGain);
    } else {
      osc.connect(g);
      g.connect(this.masterGain);
    }
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public updateBreathing(dangerLevel: number, lowStamina: boolean, injured: boolean, exhausted = false) {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const intensity = Math.max(
      dangerLevel,
      exhausted ? 0.85 : lowStamina ? 0.55 : 0,
      injured ? 0.65 : 0
    );
    if (intensity < 0.3) return;

    const now = this.ctx.currentTime;
    const interval = exhausted ? 0.68 : 1.45 - intensity * 0.72;
    if (now - this.lastBreath < interval) return;
    this.lastBreath = now;

    const buf = this.createNoiseBuffer(0.38);
    if (!buf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(exhausted ? 330 : 420, now);
    filter.frequency.linearRampToValueAtTime(exhausted ? 560 : 620, now + 0.18);
    filter.Q.value = exhausted ? 1.8 : 2.4;

    const g = this.ctx.createGain();
    const peak = (exhausted ? 0.045 : 0.03) + intensity * 0.068;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.12);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(now);
  }

  public playDoorCreak(open: boolean) {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(open ? 125 : 195, now);
    osc.frequency.linearRampToValueAtTime(open ? 210 : 110, now + 0.42);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 380;
    filter.Q.value = 5.5;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.46);

    osc.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.48);
  }

  public playLockedRattle() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      const t = now + i * 0.09;
      const osc = this.ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(240 + i * 40, t);
      osc.frequency.exponentialRampToValueAtTime(90, t + 0.06);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.09, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.075);
    }
  }

  public playDrawerSlide() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const buf = this.createNoiseBuffer(0.24);
    if (!buf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(340, now);
    filter.frequency.linearRampToValueAtTime(520, now + 0.22);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(now);
  }

  public playPickup() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.12);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playDropClatter() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [0, 0.07, 0.13].forEach((offset, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520 - idx * 90, now + offset);
      osc.frequency.exponentialRampToValueAtTime(140, now + offset + 0.06);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.16 / (idx + 1), now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.07);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + offset);
      osc.stop(now + offset + 0.08);
    });
  }

  public playFlashlightClick() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1200, now);
    osc.frequency.exponentialRampToValueAtTime(300, now + 0.025);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  public playPowerRestore() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(55, now);
    osc.frequency.exponentialRampToValueAtTime(120, now + 0.9);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.01, now);
    g.gain.linearRampToValueAtTime(0.22, now + 0.3);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
    osc.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 1.15);
  }

  public playWhisperOrScare(kind: 'whisper' | 'thud' | 'musicbox') {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    if (kind === 'whisper') {
      const buf = this.createNoiseBuffer(1.2);
      if (!buf) return;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(900, now);
      filter.frequency.linearRampToValueAtTime(1750, now + 0.6);
      filter.frequency.linearRampToValueAtTime(650, now + 1.15);
      filter.Q.value = 6.0;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.09, now + 0.35);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.18);
      src.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain);
      src.start(now);
    } else if (kind === 'thud') {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(95, now);
      osc.frequency.exponentialRampToValueAtTime(34, now + 0.25);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.24, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.32);
    } else {
      const notes = [523.25, 659.25, 622.25, 493.88, 392.0];
      notes.forEach((freq, i) => {
        if (!this.ctx || !this.masterGain) return;
        const t = now + i * 0.28;
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.09, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.46);
      });
    }
  }

  public playChaseSting() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [146.8, 155.6, 220].forEach((freq) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.linearRampToValueAtTime(freq * 1.12, now + 0.35);
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 900;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.11, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.9);
    });
  }

  public playCaughtImpact() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.65);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.72);
  }

  public playAlligatorSnap() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    // Deep reptilian hiss/growl
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(118, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.42);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(620, now);
    lp.frequency.exponentialRampToValueAtTime(190, now + 0.42);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc.connect(lp);
    lp.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.46);

    // Sharp jaw clack at t+0.14
    const clack = this.ctx.createOscillator();
    clack.type = 'triangle';
    clack.frequency.setValueAtTime(340, now + 0.12);
    clack.frequency.exponentialRampToValueAtTime(65, now + 0.22);
    const cg = this.ctx.createGain();
    cg.gain.setValueAtTime(0.32, now + 0.12);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    clack.connect(cg);
    cg.connect(this.masterGain);
    clack.start(now + 0.12);
    clack.stop(now + 0.25);
  }

  public playAlligatorFeed() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    // Two wet splashes + satisfied low chomps
    [0, 0.28, 0.54].forEach((offset, i) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + offset;
      const osc = this.ctx.createOscillator();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(i === 0 ? 280 : 190, t);
      osc.frequency.exponentialRampToValueAtTime(58, t + 0.18);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(i === 0 ? 0.2 : 0.24, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.22);
    });
  }

  public playLightFlickerBuzz() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.linearRampToValueAtTime(84, now + 0.09);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 640;
    bp.Q.value = 3.2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.06, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playCutsceneHorrorSwell() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [55, 58.27, 116.54, 174.61].forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = idx < 2 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.linearRampToValueAtTime(freq * (idx === 2 ? 1.18 : 1.04), now + 3.8);

      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(220, now);
      lp.frequency.exponentialRampToValueAtTime(1250, now + 3.4);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(idx < 2 ? 0.16 : 0.09, now + 2.8);
      g.gain.exponentialRampToValueAtTime(0.001, now + 4.3);

      osc.connect(lp);
      lp.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 4.35);
    });
  }

  public playYouDiedBoom() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    // Deep funeral sub-bass slam
    const sub = this.ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(92, now);
    sub.frequency.exponentialRampToValueAtTime(24, now + 2.2);
    const subGain = this.ctx.createGain();
    subGain.gain.setValueAtTime(0.42, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 2.6);
    sub.connect(subGain);
    subGain.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 2.65);

    // Dissonant minor-second brass/bell toll
    [110, 116.54, 220, 311.13].forEach((freq) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.94, now + 2.4);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(980, now);
      lp.frequency.exponentialRampToValueAtTime(160, now + 2.4);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.11, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 2.6);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 2.65);
    });
  }

  public playEscapeChime() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [293.66, 369.99, 440, 587.33].forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + i * 0.14;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.8);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.82);
    });
  }

  private playSoftPianoNote(freq: number, volume: number, durationSec: number) {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1450, now);
    lp.frequency.exponentialRampToValueAtTime(420, now + durationSec);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0005, now);
    g.gain.linearRampToValueAtTime(volume, now + 0.045);
    g.gain.exponentialRampToValueAtTime(0.0005, now + durationSec);

    const osc1 = this.ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);

    const osc2 = this.ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, now);
    const harmGain = this.ctx.createGain();
    harmGain.gain.value = 0.22;

    osc1.connect(lp);
    osc2.connect(harmGain);
    harmGain.connect(lp);
    lp.connect(g);
    g.connect(this.masterGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + durationSec + 0.05);
    osc2.stop(now + durationSec + 0.05);
  }

  public startEmotionalPianoScore() {
    this.init();
    this.stopEmotionalPianoScore();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // Fade ominous horror drone completely away; bring in gentle nostalgic rain
    if (this.droneGain) {
      this.droneGain.gain.cancelScheduledValues(now);
      this.droneGain.gain.setValueAtTime(this.droneGain.gain.value, now);
      this.droneGain.gain.linearRampToValueAtTime(0.0001, now + 1.2);
    }
    if (this.rainGain) {
      this.rainGain.gain.setTargetAtTime(0.068, now, 0.7);
    }
    if (this.rainFilter) {
      this.rainFilter.frequency.setTargetAtTime(620, now, 0.7);
    }

    // Nostalgic Am - Fmaj7 - Dm9 - Esus4/E gentle felt-piano pattern
    const pattern: Array<{ bass?: number; melody?: number; vol: number; dur: number; waitMs: number }> = [
      { bass: 110.0, melody: 440.0, vol: 0.11, dur: 2.6, waitMs: 740 },
      { melody: 523.25, vol: 0.085, dur: 2.1, waitMs: 680 },
      { melody: 659.25, vol: 0.095, dur: 2.4, waitMs: 760 },
      { melody: 587.33, vol: 0.08, dur: 2.0, waitMs: 820 },

      { bass: 87.31, melody: 349.23, vol: 0.11, dur: 2.7, waitMs: 740 },
      { melody: 440.0, vol: 0.085, dur: 2.1, waitMs: 680 },
      { melody: 523.25, vol: 0.095, dur: 2.5, waitMs: 760 },
      { melody: 493.88, vol: 0.08, dur: 2.2, waitMs: 860 },

      { bass: 73.42, melody: 329.63, vol: 0.105, dur: 2.7, waitMs: 740 },
      { melody: 392.0, vol: 0.08, dur: 2.0, waitMs: 680 },
      { melody: 440.0, vol: 0.095, dur: 2.5, waitMs: 780 },
      { melody: 523.25, vol: 0.085, dur: 2.2, waitMs: 840 },

      { bass: 82.41, melody: 329.63, vol: 0.11, dur: 2.8, waitMs: 760 },
      { melody: 415.3, vol: 0.085, dur: 2.2, waitMs: 720 },
      { melody: 493.88, vol: 0.09, dur: 2.5, waitMs: 880 },
      { melody: 440.0, vol: 0.075, dur: 3.1, waitMs: 1120 },
    ];

    this.epilogueStep = 0;
    const scheduleNext = () => {
      if (!this.ctx) return;
      const step = pattern[this.epilogueStep % pattern.length];
      this.epilogueStep++;
      if (step.bass) this.playSoftPianoNote(step.bass, step.vol * 0.9, step.dur + 0.5);
      if (step.melody) this.playSoftPianoNote(step.melody, step.vol, step.dur);
      this.epilogueScoreTimer = window.setTimeout(scheduleNext, step.waitMs);
    };
    scheduleNext();
  }

  public stopEmotionalPianoScore() {
    if (this.epilogueScoreTimer !== null) {
      window.clearTimeout(this.epilogueScoreTimer);
      this.epilogueScoreTimer = null;
    }
  }

  public updateHeartbeat(dangerLevel: number) {
    if (!this.ctx || !this.masterGain || this.muted || dangerLevel < 0.15) return;
    const now = this.ctx.currentTime;
    const interval = 0.95 - dangerLevel * 0.52;
    if (now - this.lastHeartbeat < interval) return;
    this.lastHeartbeat = now;

    [0, 0.16].forEach((offset, beat) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + offset;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(beat === 0 ? 64 : 52, t);
      osc.frequency.exponentialRampToValueAtTime(30, t + 0.12);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime((0.12 + dangerLevel * 0.18) * (beat === 0 ? 1 : 0.72), t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  }

  public playStunFire() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    // High-voltage arc snap + 50Hz crackle
    const buf = this.createNoiseBuffer(0.28);
    if (buf) {
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2400, now);
      bp.Q.value = 1.6;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.32, now);
      g.gain.exponentialRampToValueAtTime(0.002, now + 0.26);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain);
      src.start(now);
    }
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.linearRampToValueAtTime(92, now + 0.24);
    const og = this.ctx.createGain();
    og.gain.setValueAtTime(0.18, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(og);
    og.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  public playWellCrank() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [0, 0.14, 0.28].forEach((off, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + off;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(140 + idx * 18, t);
      osc.frequency.linearRampToValueAtTime(95, t + 0.11);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.13, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.13);
    });
  }

  public playMotorcycleStart(success: boolean) {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const t = now + i * 0.16;
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(135, t);
      osc.frequency.linearRampToValueAtTime(success && i === 2 ? 210 : 95, t + 0.13);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.15, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.15);
    }
  }

  public updateMotorcycleEngine(
    active: boolean,
    speedNorm: number,
    kind: 'moto' | 'car' | 'boat' = 'moto'
  ) {
    if (!this.ctx || !this.engineGain || !this.engineOsc) return;
    const now = this.ctx.currentTime;
    if (!active || this.muted) {
      this.engineGain.gain.setTargetAtTime(0.0, now, 0.08);
      return;
    }
    const clamped = Math.max(0, Math.min(1, speedNorm));
    const baseFreq = kind === 'car' ? 34 : kind === 'boat' ? 28 : 42;
    const spanFreq = kind === 'car' ? 56 : kind === 'boat' ? 42 : 68;
    this.engineOsc.frequency.setTargetAtTime(baseFreq + clamped * spanFreq, now, 0.08);
    this.engineGain.gain.setTargetAtTime(0.085 + clamped * 0.085, now, 0.08);
  }

  public playMirrorScare() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [311.13, 329.63, 622.25].forEach((freq) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + 0.85);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.88);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.9);
    });
  }

  public playValveTurn() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [0, 0.14].forEach((off, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(190 - idx * 35, now + off);
      osc.frequency.linearRampToValueAtTime(115, now + off + 0.11);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.14, now + off);
      g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.12);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + off);
      osc.stop(now + off + 0.13);
    });
  }

  public playGeneratorStart(running: boolean) {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(running ? 48 : 88, now);
    osc.frequency.exponentialRampToValueAtTime(running ? 115 : 42, now + 0.85);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 280;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.01, now);
    g.gain.linearRampToValueAtTime(0.19, now + 0.18);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.92);
    osc.connect(lp);
    lp.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.95);
  }

  public playTelephoneVoice() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const buf = this.createNoiseBuffer(0.95);
    if (!buf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1250, now);
    bp.frequency.linearRampToValueAtTime(780, now + 0.45);
    bp.Q.value = 4.5;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.92);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    src.start(now);
  }

  public playAudioTapeLog(seed = 1) {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    // Tape deck click + eerie low-fi warble tone sequence
    const freqs = [246.94, 233.08, 196.0, 220.0];
    freqs.forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + idx * 0.28;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f * (1 + ((seed % 3) - 1) * 0.04), t);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.065, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playCarHorn() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [349.23, 440.0].forEach((freq) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1100;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.11, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.36);
    });
  }

  public playWidowShriek() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [480, 620, 910].forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = idx === 1 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.56, now + 0.72);
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1100;
      bp.Q.value = 2.5;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.11, now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
      osc.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.78);
    });
  }

  public playPhoneRing() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [0, 0.22].forEach((off) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + off;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, t);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.09, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.17);
    });
  }

  public playNight1Sting() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [65.41, 98.0, 138.59].forEach((freq) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.002, now);
      g.gain.linearRampToValueAtTime(0.15, now + 0.15);
      g.gain.exponentialRampToValueAtTime(0.001, now + 2.2);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 2.25);
    });
  }

  public playGateGearInsert() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [320, 480].forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + i * 0.08;
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.52, t + 0.12);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.14);
    });
  }

  public playGateCrankGrind() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 4; i++) {
      const t = now + i * 0.085;
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(110 + i * 16, t);
      osc.frequency.linearRampToValueAtTime(75, t + 0.07);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 650;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.085);
    }
  }

  public playGateBoltSlide() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.24);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 420;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(lp);
    lp.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  public dispose() {
    this.stopEmotionalPianoScore();
    if (this.droneOsc1) this.droneOsc1.stop();
    if (this.droneOsc2) this.droneOsc2.stop();
    if (this.engineOsc) this.engineOsc.stop();
    if (this.rainSrc) this.rainSrc.stop();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
