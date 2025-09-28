interface ToneSpec {
  frequency: number;
  duration: number;
}

const TONES: Record<string, ToneSpec> = {
  jump: { frequency: 440, duration: 0.12 },
  collect: { frequency: 660, duration: 0.1 },
  hurt: { frequency: 200, duration: 0.2 },
  door: { frequency: 520, duration: 0.15 },
  win: { frequency: 800, duration: 0.4 },
};

export class AudioSystem {
  private ctx: AudioContext | null = null;

  private ensure() {
    if (!this.ctx) {
      this.ctx = new AudioContext();
    }
  }

  play(name: string) {
    const spec = TONES[name];
    if (!spec) return;
    this.ensure();
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = spec.frequency;
    gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + spec.duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + spec.duration);
  }
}
