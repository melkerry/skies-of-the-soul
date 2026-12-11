import type { MoodId } from "./skymood";

/** Small, entirely synthesized soundscapes. No audio files or network requests. */
export class SkyAmbience {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private sources: AudioScheduledSourceNode[] = [];
  private timers: number[] = [];
  private volume = 0.35;
  private mood: MoodId | null = null;

  private ensureContext(): AudioContext {
    if (this.context && this.master) return this.context;

    const context = new AudioContext();
    const master = context.createGain();
    master.gain.value = 0;
    master.connect(context.destination);
    this.context = context;
    this.master = master;
    return context;
  }

  async start(mood: MoodId, volume = this.volume): Promise<void> {
    const context = this.ensureContext();
    this.volume = volume;

    if (context.state === "running" && this.mood === mood && this.sources.length > 0) {
      this.setVolume(volume);
      return;
    }

    await context.resume();
    this.stopSources();
    this.setVolume(volume);
    this.mood = mood;
    this.configure(mood);
  }

  setMood(mood: MoodId): void {
    if (!this.context || this.context.state !== "running") return;
    if (this.mood === mood && this.sources.length > 0) return;
    this.stopSources();
    this.mood = mood;
    this.configure(mood);
  }

  setVolume(volume: number): void {
    this.volume = volume;
    if (!this.context || !this.master) return;
    this.master.gain.setTargetAtTime(volume * 0.5, this.context.currentTime, 0.08);
  }

  stop(): void {
    this.stopSources();
    this.mood = null;
    if (!this.context || !this.master) return;
    this.master.gain.setValueAtTime(0, this.context.currentTime);
    void this.context.suspend();
  }

  dispose(): void {
    this.stopSources();
    this.mood = null;
    if (this.context) void this.context.close();
    this.context = null;
    this.master = null;
  }

  private stopSources(): void {
    for (const timer of this.timers) window.clearInterval(timer);
    this.timers = [];
    for (const source of this.sources) {
      try {
        source.stop();
      } catch {
        // A source that already ended needs no further cleanup.
      }
    }
    this.sources = [];
  }

  private loop(callback: () => void, interval: number): void {
    callback();
    this.timers.push(window.setInterval(callback, interval));
  }

  private tone(
    frequency: number,
    delay = 0,
    duration = 2,
    level = 0.045,
    type: OscillatorType = "sine",
    endFrequency?: number,
  ): void {
    if (!this.context || !this.master) return;
    const start = this.context.currentTime + delay;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (endFrequency) {
      oscillator.frequency.exponentialRampToValueAtTime(endFrequency, start + duration * 0.6);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(level, start + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(this.master);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.05);
    this.sources.push(oscillator);
  }

  private noise(kind: "brown" | "wind"): void {
    if (!this.context || !this.master) return;
    const length = this.context.sampleRate * 4;
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;

    for (let index = 0; index < length; index += 1) {
      const white = Math.random() * 2 - 1;
      if (kind === "brown") {
        last = (last + 0.02 * white) / 1.02;
        data[index] = last * 3.2;
      } else {
        last = last * 0.94 + white * 0.06;
        data[index] = last * 1.8;
      }
    }

    const source = this.context.createBufferSource();
    const filter = this.context.createBiquadFilter();
    const gain = this.context.createGain();
    source.buffer = buffer;
    source.loop = true;
    filter.type = "lowpass";
    filter.frequency.value = kind === "brown" ? 1450 : 720;
    gain.gain.value = kind === "brown" ? 0.18 : 0.09;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start();
    this.sources.push(source);
  }

  private pad(frequencies: number[]): void {
    if (!this.context || !this.master) return;
    for (const [index, frequency] of frequencies.entries()) {
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      oscillator.type = index % 2 === 0 ? "sine" : "triangle";
      oscillator.frequency.value = frequency;
      oscillator.detune.value = index * 3 - 3;
      gain.gain.value = 0.012;
      oscillator.connect(gain);
      gain.connect(this.master);
      oscillator.start();
      this.sources.push(oscillator);
    }
  }

  private configure(mood: MoodId): void {
    switch (mood) {
      case "sunny":
        this.pad([261.63, 329.63]);
        this.loop(() => {
          this.tone(1046.5, 0.1, 2.8, 0.035);
          this.tone(1318.51, 0.55, 2.4, 0.026);
          this.tone(1567.98, 1.25, 2.2, 0.022);
          this.tone(1450, 2.5, 0.28, 0.018, "sine", 2100);
          this.tone(1700, 2.9, 0.24, 0.015, "sine", 2300);
        }, 5600);
        break;
      case "breezy":
        this.noise("wind");
        this.loop(() => {
          this.tone(783.99, 0.2, 3.5, 0.024);
          this.tone(987.77, 1.1, 3.2, 0.02);
          this.tone(1174.66, 2.2, 3, 0.017);
        }, 6200);
        break;
      case "rain":
        this.noise("brown");
        this.loop(() => {
          this.tone(740, 0.4, 0.16, 0.012, "sine", 420);
          this.tone(880, 2.1, 0.13, 0.01, "sine", 510);
        }, 4800);
        break;
      case "star": {
        const melody = [523.25, 659.25, 783.99, 659.25, 587.33, 493.88, 523.25, 392];
        this.loop(() => {
          melody.forEach((note, index) => {
            this.tone(note, index * 0.72, 2.5, 0.035, "sine");
            this.tone(note * 2, index * 0.72, 1.5, 0.009, "sine");
          });
        }, 8200);
        break;
      }
      case "cloudy":
        this.pad([196, 246.94, 293.66]);
        break;
      case "rainbow": {
        const arpeggio = [523.25, 659.25, 783.99, 1046.5, 783.99, 659.25];
        this.pad([261.63, 392]);
        this.loop(() => {
          arpeggio.forEach((note, index) => {
            this.tone(note, index * 0.38, 2.2, 0.035);
            this.tone(note * 2, index * 0.38, 1.1, 0.008);
          });
        }, 6000);
        break;
      }
    }
  }
}
