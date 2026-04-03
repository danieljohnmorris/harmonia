const TAP_BUFFER_SIZE = 4;
const TAP_TIMEOUT_MS = 3000;
const MIN_BPM = 40;
const MAX_BPM = 240;

export interface TapTempoState {
  bpm: number;
  tapCount: number;
  lastTapTime: number | null;
}

export class TapTempoEngine {
  private tapTimestamps: number[] = [];
  private _bpm: number = 120;
  private onUpdate?: (state: TapTempoState) => void;

  constructor(initialBpm: number = 120, onUpdate?: (state: TapTempoState) => void) {
    this._bpm = initialBpm;
    this.onUpdate = onUpdate;
  }

  get bpm(): number {
    return this._bpm;
  }

  get intervalMs(): number {
    return 60000 / this._bpm;
  }

  tap(): void {
    const now = performance.now();

    // Reset buffer if too long since last tap
    const lastTap = this.tapTimestamps[this.tapTimestamps.length - 1];
    if (lastTap && now - lastTap > TAP_TIMEOUT_MS) {
      this.tapTimestamps = [];
    }

    this.tapTimestamps.push(now);

    // Keep only the last N taps
    if (this.tapTimestamps.length > TAP_BUFFER_SIZE) {
      this.tapTimestamps = this.tapTimestamps.slice(-TAP_BUFFER_SIZE);
    }

    // Need at least 2 taps to derive BPM
    if (this.tapTimestamps.length >= 2) {
      const intervals: number[] = [];
      for (let i = 1; i < this.tapTimestamps.length; i++) {
        intervals.push(this.tapTimestamps[i] - this.tapTimestamps[i - 1]);
      }

      const avgInterval =
        intervals.reduce((a, b) => a + b, 0) / intervals.length;
      const derivedBpm = Math.round(60000 / avgInterval);

      this._bpm = Math.max(MIN_BPM, Math.min(MAX_BPM, derivedBpm));
    }

    this.emitUpdate();
  }

  nudge(delta: number): void {
    this._bpm = Math.max(MIN_BPM, Math.min(MAX_BPM, this._bpm + delta));
    this.emitUpdate();
  }

  setBpm(bpm: number): void {
    this._bpm = Math.max(MIN_BPM, Math.min(MAX_BPM, bpm));
    this.tapTimestamps = [];
    this.emitUpdate();
  }

  reset(): void {
    this.tapTimestamps = [];
    this.emitUpdate();
  }

  private emitUpdate(): void {
    this.onUpdate?.({
      bpm: this._bpm,
      tapCount: this.tapTimestamps.length,
      lastTapTime: this.tapTimestamps[this.tapTimestamps.length - 1] ?? null,
    });
  }
}
