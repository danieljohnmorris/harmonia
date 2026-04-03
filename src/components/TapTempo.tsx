interface TapTempoProps {
  bpm: number;
  pulse: boolean;
  onTap: () => void;
  onNudge: (delta: number) => void;
}

export function TapTempo({ bpm, pulse, onTap, onNudge }: TapTempoProps) {
  return (
    <div className="tap-tempo">
      <label className="module-label">TEMPO</label>
      <div className="tap-tempo__display">
        <span className={`tap-tempo__led ${pulse ? "tap-tempo__led--on" : ""}`} />
        <span className="tap-tempo__bpm">{bpm}</span>
        <span className="tap-tempo__unit">BPM</span>
      </div>
      <div className="tap-tempo__controls">
        <button className="nudge-btn" onClick={() => onNudge(-1)}>
          −
        </button>
        <button className="tap-btn" onClick={onTap}>
          TAP
        </button>
        <button className="nudge-btn" onClick={() => onNudge(1)}>
          +
        </button>
      </div>
      <span className="tap-tempo__hint">or press spacebar</span>
    </div>
  );
}
