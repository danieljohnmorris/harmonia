import { ALL_ROOTS, MODES } from "../engine/harmony";

interface KeySelectorProps {
  root: string;
  mode: string;
  onRootChange: (root: string) => void;
  onModeChange: (mode: string) => void;
}

export function KeySelector({
  root,
  mode,
  onRootChange,
  onModeChange,
}: KeySelectorProps) {
  return (
    <div className="key-selector">
      <label className="module-label">KEY</label>
      <div className="key-selector__roots">
        {ALL_ROOTS.map((r) => (
          <button
            key={r}
            className={`key-btn ${r === root ? "key-btn--active" : ""} ${
              r.includes("#") ? "key-btn--sharp" : ""
            }`}
            onClick={() => onRootChange(r)}
          >
            {r}
          </button>
        ))}
      </div>
      <div className="key-selector__modes">
        {MODES.map((m) => (
          <button
            key={m}
            className={`mode-btn ${m === mode ? "mode-btn--active" : ""}`}
            onClick={() => onModeChange(m)}
          >
            {m}
          </button>
        ))}
      </div>
    </div>
  );
}
