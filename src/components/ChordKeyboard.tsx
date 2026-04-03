import type { ChordVoicing } from "../engine/harmony";

interface ChordKeyboardProps {
  chords: ChordVoicing[];
  activeChord: ChordVoicing | null;
  onChordDown: (chord: ChordVoicing) => void;
  onChordUp: () => void;
}

const DEGREE_COLORS: Record<string, string> = {
  major: "var(--color-major)",
  minor: "var(--color-minor)",
  diminished: "var(--color-dim)",
  dominant: "var(--color-dominant)",
  augmented: "var(--color-aug)",
};

export function ChordKeyboard({
  chords,
  activeChord,
  onChordDown,
  onChordUp,
}: ChordKeyboardProps) {
  return (
    <div className="chord-keyboard">
      <label className="module-label">CHORD BUILDER</label>
      <div className="chord-keyboard__keys">
        {chords.map((chord) => {
          const isActive = activeChord?.degree === chord.degree;
          return (
            <button
              key={chord.degree}
              className={`chord-key ${isActive ? "chord-key--active" : ""}`}
              style={
                {
                  "--quality-color": DEGREE_COLORS[chord.quality],
                } as React.CSSProperties
              }
              onPointerDown={() => onChordDown(chord)}
              onPointerUp={onChordUp}
              onPointerLeave={onChordUp}
            >
              <span className="chord-key__numeral">{chord.romanNumeral}</span>
              <span className="chord-key__name">{chord.name}</span>
              <span className="chord-key__notes">
                {chord.notes.map((n) => n.replace(/\d/, "")).join(" ")}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
