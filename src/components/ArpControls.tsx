import type { ArpPattern, ArpRate } from "../engine/arp";

interface ArpControlsProps {
  running: boolean;
  onToggle: () => void;
  onPatternChange: (pattern: ArpPattern) => void;
  onRateChange: (rate: ArpRate) => void;
}

const PATTERNS: { value: ArpPattern; label: string }[] = [
  { value: "up", label: "↑" },
  { value: "down", label: "↓" },
  { value: "updown", label: "↕" },
  { value: "random", label: "?" },
];

const RATES: { value: ArpRate; label: string }[] = [
  { value: "4n", label: "1/4" },
  { value: "8n", label: "1/8" },
  { value: "8t", label: "1/8T" },
  { value: "16n", label: "1/16" },
  { value: "16t", label: "1/16T" },
];

export function ArpControls({
  running,
  onToggle,
  onPatternChange,
  onRateChange,
}: ArpControlsProps) {
  return (
    <div className="arp-controls">
      <label className="module-label">ARPEGGIATOR</label>
      <button
        className={`arp-toggle ${running ? "arp-toggle--active" : ""}`}
        onClick={onToggle}
      >
        {running ? "STOP" : "START"}
      </button>
      <div className="arp-controls__row">
        <span className="arp-controls__label">Pattern</span>
        <div className="arp-controls__buttons">
          {PATTERNS.map((p) => (
            <button
              key={p.value}
              className="arp-param-btn"
              onClick={() => onPatternChange(p.value)}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>
      <div className="arp-controls__row">
        <span className="arp-controls__label">Rate</span>
        <div className="arp-controls__buttons">
          {RATES.map((r) => (
            <button
              key={r.value}
              className="arp-param-btn"
              onClick={() => onRateChange(r.value)}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
