import type { Settings } from "./types";

type AudioSettings = Pick<Settings, "music" | "sfx" | "ambience">;

/**
 * A small generative soundscape. Everything is synthesized locally with WebAudio:
 * no external audio files, no connection, no copyrighted recordings.
 */
class AmbienceEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private ambienceBus: GainNode | null = null;
  private padNodes: OscillatorNode[] = [];
  private ambienceNodes: AudioScheduledSourceNode[] = [];
  private noise: AudioBuffer | null = null;
  private timer: number | null = null;
  private settings: AudioSettings = { music: 0.5, sfx: 0.7, ambience: 0.55 };
  private chapter = 1;
  private started = false;
  private paused = false;

  get available() {
    return this.started;
  }

  ensure(): boolean {
    if (typeof window === "undefined") return false;
    try {
      if (!this.ctx) {
        const AudioCtor = window.AudioContext;
        if (!AudioCtor) return false;
        this.ctx = new AudioCtor();
        const compressor = this.ctx.createDynamicsCompressor();
        compressor.threshold.value = -22;
        compressor.knee.value = 20;
        compressor.ratio.value = 3;
        compressor.attack.value = 0.01;
        compressor.release.value = 0.25;
        compressor.connect(this.ctx.destination);
        this.master = this.ctx.createGain();
        this.master.gain.value = this.paused ? 0.32 : 1;
        this.master.connect(compressor);
        this.musicBus = this.ctx.createGain();
        this.sfxBus = this.ctx.createGain();
        this.ambienceBus = this.ctx.createGain();
        this.musicBus.connect(this.master);
        this.sfxBus.connect(this.master);
        this.ambienceBus.connect(this.master);
        this.noise = this.makeNoise(this.ctx);
        this.applyVolumes();
      }
      if (this.ctx.state === "suspended") {
        void this.ctx.resume();
      }
      if (!this.started) {
        this.started = true;
        this.startAmbience();
      }
      return true;
    } catch {
      return false;
    }
  }

  private makeNoise(ctx: AudioContext): AudioBuffer {
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.1;
    }
    return buffer;
  }

  setVolumes(settings: AudioSettings) {
    this.settings = {
      music: Math.max(0, Math.min(1, settings.music)),
      sfx: Math.max(0, Math.min(1, settings.sfx)),
      ambience: Math.max(0, Math.min(1, settings.ambience)),
    };
    this.applyVolumes();
  }

  private applyVolumes() {
    if (!this.ctx || !this.musicBus || !this.sfxBus || !this.ambienceBus) return;
    const now = this.ctx.currentTime;
    this.musicBus.gain.setTargetAtTime(this.settings.music * 0.15, now, 0.35);
    this.sfxBus.gain.setTargetAtTime(this.settings.sfx * 0.34, now, 0.08);
    this.ambienceBus.gain.setTargetAtTime(this.settings.ambience * 0.2, now, 0.4);
  }

  setPaused(paused: boolean) {
    this.paused = paused;
    if (!this.ctx || !this.master) return;
    this.master.gain.setTargetAtTime(paused ? 0.3 : 1, this.ctx.currentTime, 0.25);
  }

  setChapter(chapter: number) {
    if (this.chapter === chapter && this.started) {
      this.ensure();
      return;
    }
    this.chapter = chapter;
    if (!this.ensure()) return;
    this.stopAmbience();
    this.startAmbience();
  }

  private startAmbience() {
    if (!this.ctx || !this.ambienceBus || !this.musicBus || !this.noise) return;
    const roots = [98, 82.41, 73.42, 110, 65.41, 61.74, 55, 130.81];
    const root = roots[(this.chapter - 1) % roots.length] ?? 82.41;
    const ratios = [1, 1.5, 2.006, 2.997];
    ratios.slice(0, 3).forEach((ratio, index) => {
      if (!this.ctx || !this.musicBus) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      osc.type = index === 0 ? "sine" : "triangle";
      osc.frequency.value = root * ratio;
      osc.detune.value = index * 4 - 4;
      filter.type = "lowpass";
      filter.frequency.value = 700 + index * 260;
      gain.gain.value = index === 0 ? 0.16 : 0.055;
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.value = 0.035 + index * 0.018;
      lfoGain.gain.value = 0.025;
      lfo.connect(lfoGain);
      lfoGain.connect(gain.gain);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicBus);
      osc.start();
      lfo.start();
      this.padNodes.push(osc, lfo);
    });

    // Filtered noise gives each place a different weather.
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    filter.type = "bandpass";
    filter.frequency.value = this.chapter === 2 || this.chapter === 5 ? 1300 : 520;
    filter.Q.value = this.chapter === 7 ? 0.4 : 0.8;
    gain.gain.value = 0.085;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ambienceBus);
    src.start();
    this.ambienceNodes.push(src);

    if (this.timer) window.clearInterval(this.timer);
    this.timer = window.setInterval(() => {
      if (this.paused || !this.ctx) return;
      const scale = [0, 3, 7, 10, 12, 15];
      const note = scale[Math.floor(Math.random() * scale.length)] ?? 7;
      this.tone(root * 4 * Math.pow(2, note / 12), 0.04, 3.8, "sine", this.musicBus);
    }, 7600);
  }

  private stopAmbience() {
    this.padNodes.forEach((node) => {
      try {
        node.stop();
      } catch {
        // Node may already have stopped.
      }
      node.disconnect();
    });
    this.ambienceNodes.forEach((node) => {
      try {
        node.stop();
      } catch {
        // Node may already have stopped.
      }
      node.disconnect();
    });
    this.padNodes = [];
    this.ambienceNodes = [];
    if (this.timer) window.clearInterval(this.timer);
    this.timer = null;
  }

  private tone(
    frequency: number,
    volume: number,
    duration: number,
    type: OscillatorType,
    destination: AudioNode | null,
    frequencyEnd?: number
  ) {
    if (!this.ctx || !destination) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);
    if (frequencyEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(20, frequencyEnd), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(destination);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  private burst(volume: number, duration: number, frequency: number, destination: AudioNode | null) {
    if (!this.ctx || !destination || !this.noise) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = frequency;
    filter.Q.value = 1.2;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(destination);
    src.start(now);
    src.stop(now + duration + 0.03);
  }

  ui() {
    if (!this.ensure()) return;
    this.tone(460, 0.1, 0.09, "sine", this.sfxBus, 620);
  }

  jump() {
    if (!this.ensure()) return;
    this.tone(190, 0.18, 0.18, "triangle", this.sfxBus, 440);
    this.burst(0.08, 0.08, 500, this.sfxBus);
  }

  land() {
    if (!this.ensure()) return;
    this.tone(95, 0.2, 0.12, "sine", this.sfxBus, 62);
    this.burst(0.12, 0.1, 200, this.sfxBus);
  }

  step(inWater = false) {
    if (!this.ctx) return;
    if (inWater) this.burst(0.05, 0.16, 520, this.sfxBus);
    else this.burst(0.035, 0.045, 260, this.sfxBus);
  }

  pulse(level = 1) {
    if (!this.ensure()) return;
    const base = 210 + level * 18;
    this.tone(base, 0.22, 0.8, "sine", this.sfxBus, base * 4.4);
    this.tone(base * 1.5, 0.08, 1.2, "triangle", this.sfxBus, base * 5.2);
    this.burst(0.12, 0.4, 1100, this.sfxBus);
  }

  shrine() {
    if (!this.ensure()) return;
    [523.25, 659.25, 783.99].forEach((f, i) => {
      window.setTimeout(() => this.tone(f, 0.14, 1.5, "sine", this.sfxBus), i * 90);
    });
  }

  collect() {
    if (!this.ensure()) return;
    this.tone(1046.5, 0.1, 0.42, "sine", this.sfxBus);
    window.setTimeout(() => this.tone(1568, 0.07, 0.65, "sine", this.sfxBus), 90);
  }

  checkpoint() {
    if (!this.ensure()) return;
    this.tone(392, 0.11, 0.8, "sine", this.sfxBus);
    window.setTimeout(() => this.tone(587.33, 0.09, 1.1, "sine", this.sfxBus), 130);
  }

  gate() {
    if (!this.ensure()) return;
    this.tone(120, 0.18, 1.4, "sawtooth", this.sfxBus, 64);
    this.burst(0.16, 0.7, 420, this.sfxBus);
  }

  death() {
    if (!this.ensure()) return;
    this.tone(146.83, 0.22, 1.7, "sawtooth", this.sfxBus, 40);
    this.burst(0.2, 1.2, 350, this.sfxBus);
  }

  enemy() {
    if (!this.ensure()) return;
    this.tone(72, 0.2, 0.8, "sawtooth", this.sfxBus, 46);
    this.burst(0.15, 0.4, 240, this.sfxBus);
  }

  complete() {
    if (!this.ensure()) return;
    [261.63, 392, 523.25, 659.25, 783.99].forEach((f, i) => {
      window.setTimeout(() => this.tone(f, 0.1, 2.4, "sine", this.sfxBus), i * 160);
    });
  }

  ending() {
    if (!this.ensure()) return;
    [130.81, 196, 261.63, 329.63, 392, 523.25].forEach((f, i) => {
      window.setTimeout(() => this.tone(f, 0.09, 4.6, "sine", this.sfxBus), i * 280);
    });
  }

  dispose() {
    this.stopAmbience();
    if (this.ctx) void this.ctx.close();
    this.ctx = null;
    this.started = false;
  }
}

export const audio = new AmbienceEngine();
