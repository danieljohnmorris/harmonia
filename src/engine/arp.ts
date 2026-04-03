import { getAudioEngine, Tone } from "./audio";

export type ArpPattern = "up" | "down" | "updown" | "random";
export type ArpRate = "4n" | "8n" | "8t" | "16n" | "16t";

export class ArpEngine {
  private pattern: ArpPattern = "up";
  private rate: ArpRate = "8n";
  private gate: number = 0.8; // 0-1, proportion of step held
  private notes: string[] = [];
  private running = false;
  private stepIndex = 0;

  setPattern(pattern: ArpPattern): void {
    this.pattern = pattern;
    this.stepIndex = 0;
  }

  setRate(rate: ArpRate): void {
    this.rate = rate;
    if (this.running) {
      this.stop();
      this.start();
    }
  }

  setGate(gate: number): void {
    this.gate = Math.max(0.1, Math.min(1, gate));
  }

  setNotes(notes: string[]): void {
    this.notes = [...notes];
    this.stepIndex = 0;
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.stepIndex = 0;

    // Use Tone.Transport for synced arp
    Tone.getTransport().scheduleRepeat((time) => {
      this.step(time);
    }, this.rate);
    Tone.getTransport().start();
  }

  stop(): void {
    this.running = false;
    Tone.getTransport().stop();
    Tone.getTransport().cancel();
    getAudioEngine().triggerRelease("arp");
  }

  get isRunning(): boolean {
    return this.running;
  }

  private step(_time: number): void {
    if (!this.notes.length || !this.running) return;

    const note = this.getNextNote();
    if (!note) return;

    const duration = Tone.Time(this.rate).toSeconds() * this.gate;
    getAudioEngine().triggerAttackRelease("arp", [note], duration);
  }

  private getNextNote(): string | null {
    if (!this.notes.length) return null;

    let sequence: string[];

    switch (this.pattern) {
      case "up":
        sequence = this.notes;
        break;
      case "down":
        sequence = [...this.notes].reverse();
        break;
      case "updown": {
        if (this.notes.length <= 1) {
          sequence = this.notes;
        } else {
          // up then down without repeating top/bottom
          const up = this.notes;
          const down = [...this.notes].reverse().slice(1, -1);
          sequence = [...up, ...down];
        }
        break;
      }
      case "random":
        return this.notes[Math.floor(Math.random() * this.notes.length)];
      default:
        sequence = this.notes;
    }

    const note = sequence[this.stepIndex % sequence.length];
    this.stepIndex = (this.stepIndex + 1) % sequence.length;
    return note;
  }
}

// Singleton
let instance: ArpEngine | null = null;

export function getArpEngine(): ArpEngine {
  if (!instance) {
    instance = new ArpEngine();
  }
  return instance;
}
