import * as Tone from "tone";

export type SynthLayer = "chord" | "bass" | "arp" | "synth";

interface LayerConfig {
  synth: Tone.PolySynth | Tone.MonoSynth;
  gain: Tone.Gain;
  muted: boolean;
}

class AudioEngine {
  private layers: Map<SynthLayer, LayerConfig> = new Map();
  private reverb: Tone.Reverb;
  private master: Tone.Gain;
  private _started = false;

  constructor() {
    this.master = new Tone.Gain(0.7).toDestination();
    this.reverb = new Tone.Reverb({ decay: 2.5, wet: 0.3 }).connect(
      this.master
    );

    // Chord layer - warm pad
    const chordSynth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: "triangle8" },
      envelope: {
        attack: 0.08,
        decay: 0.3,
        sustain: 0.6,
        release: 1.2,
      },
    });
    const chordGain = new Tone.Gain(0.5).connect(this.reverb);
    chordSynth.connect(chordGain);
    this.layers.set("chord", {
      synth: chordSynth,
      gain: chordGain,
      muted: false,
    });

    // Bass layer - mono, deeper
    const bassSynth = new Tone.MonoSynth({
      oscillator: { type: "sawtooth" },
      filter: {
        Q: 2,
        type: "lowpass",
        rolloff: -24,
      },
      envelope: {
        attack: 0.05,
        decay: 0.2,
        sustain: 0.7,
        release: 0.8,
      },
      filterEnvelope: {
        attack: 0.06,
        decay: 0.2,
        sustain: 0.5,
        release: 0.8,
        baseFrequency: 80,
        octaves: 2.5,
      },
    });
    const bassGain = new Tone.Gain(0.6).connect(this.master);
    bassSynth.connect(bassGain);
    this.layers.set("bass", {
      synth: bassSynth,
      gain: bassGain,
      muted: false,
    });

    // Arp layer - bright pluck
    const arpSynth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: "square8" },
      envelope: {
        attack: 0.01,
        decay: 0.15,
        sustain: 0.2,
        release: 0.4,
      },
    });
    const arpGain = new Tone.Gain(0.35).connect(this.reverb);
    arpSynth.connect(arpGain);
    this.layers.set("arp", {
      synth: arpSynth,
      gain: arpGain,
      muted: false,
    });

    // Synth layer - blendable pad
    const synthPad = new Tone.PolySynth(Tone.FMSynth, {
      harmonicity: 3,
      modulationIndex: 10,
      envelope: {
        attack: 0.2,
        decay: 0.3,
        sustain: 0.8,
        release: 1.5,
      },
    });
    const synthGain = new Tone.Gain(0.3).connect(this.reverb);
    synthPad.connect(synthGain);
    this.layers.set("synth", {
      synth: synthPad,
      gain: synthGain,
      muted: true, // off by default
    });
  }

  async ensureStarted(): Promise<void> {
    if (!this._started) {
      await Tone.start();
      this._started = true;
    }
  }

  get isStarted(): boolean {
    return this._started;
  }

  /**
   * Trigger notes on a layer.
   */
  triggerAttack(layer: SynthLayer, notes: string[]): void {
    const config = this.layers.get(layer);
    if (!config || config.muted) return;

    const synth = config.synth;
    if (synth instanceof Tone.MonoSynth) {
      // MonoSynth only plays one note
      synth.triggerAttack(notes[0]);
    } else {
      synth.triggerAttack(notes);
    }
  }

  triggerRelease(layer: SynthLayer, notes?: string[]): void {
    const config = this.layers.get(layer);
    if (!config) return;

    const synth = config.synth;
    if (synth instanceof Tone.MonoSynth) {
      synth.triggerRelease();
    } else if (notes) {
      synth.triggerRelease(notes);
    } else {
      synth.releaseAll();
    }
  }

  triggerAttackRelease(
    layer: SynthLayer,
    notes: string[],
    duration: Tone.Unit.Time
  ): void {
    const config = this.layers.get(layer);
    if (!config || config.muted) return;

    const synth = config.synth;
    if (synth instanceof Tone.MonoSynth) {
      synth.triggerAttackRelease(notes[0], duration);
    } else {
      synth.triggerAttackRelease(notes, duration);
    }
  }

  setLayerMuted(layer: SynthLayer, muted: boolean): void {
    const config = this.layers.get(layer);
    if (config) {
      config.muted = muted;
      if (muted) {
        this.triggerRelease(layer);
      }
    }
  }

  isLayerMuted(layer: SynthLayer): boolean {
    return this.layers.get(layer)?.muted ?? true;
  }

  setLayerVolume(layer: SynthLayer, volume: number): void {
    const config = this.layers.get(layer);
    if (config) {
      config.gain.gain.rampTo(volume, 0.1);
    }
  }

  setMasterVolume(volume: number): void {
    this.master.gain.rampTo(volume, 0.1);
  }

  releaseAll(): void {
    for (const [name] of this.layers) {
      this.triggerRelease(name as SynthLayer);
    }
  }

  dispose(): void {
    for (const [, config] of this.layers) {
      config.synth.dispose();
      config.gain.dispose();
    }
    this.reverb.dispose();
    this.master.dispose();
  }
}

// Singleton
let instance: AudioEngine | null = null;

export function getAudioEngine(): AudioEngine {
  if (!instance) {
    instance = new AudioEngine();
  }
  return instance;
}

export { Tone };
