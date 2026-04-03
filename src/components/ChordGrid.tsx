import { useMemo } from "react";
import {
  getChromaticInfo,
  buildChordVoicing,
  EXTENSIONS,
} from "../engine/harmony";
import type { ChordExtension, ChordVoicing } from "../engine/harmony";

interface ChordGridProps {
  scaleRoot: string;
  mode: string;
  activeChord: ChordVoicing | null;
  activeExtension: ChordExtension | null;
  onChordDown: (chord: ChordVoicing, extension: ChordExtension) => void;
  onChordUp: () => void;
}

const QUALITY_COLORS: Record<string, string> = {
  major: "#b8f0c8",
  minor: "#a0c4e8",
  diminished: "#e8a0a0",
  dominant: "#f0d888",
  augmented: "#d0a8f0",
};

export function ChordGrid({
  scaleRoot,
  mode,
  activeChord,
  activeExtension,
  onChordDown,
  onChordUp,
}: ChordGridProps) {
  const chromaticInfo = useMemo(
    () => getChromaticInfo(scaleRoot, mode),
    [scaleRoot, mode]
  );

  const handlePointerDown = (
    noteInfo: (typeof chromaticInfo)[0],
    ext: ChordExtension
  ) => {
    if (!noteInfo.isDiatonic || !noteInfo.quality || !noteInfo.degree || !noteInfo.romanNumeral) return;
    const voicing = buildChordVoicing(
      noteInfo.note,
      noteInfo.quality,
      ext,
      noteInfo.degree,
      noteInfo.romanNumeral
    );
    onChordDown(voicing, ext);
  };

  return (
    <div className="chord-grid">
      <label className="module-label">CHORD BUILDER</label>
      <div className="chord-grid__container">
        {/* Extension labels on left */}
        <div className="chord-grid__ext-labels">
          <div className="chord-grid__corner" />
          {EXTENSIONS.map((ext) => (
            <div
              key={ext}
              className={`chord-grid__ext-label ${
                activeExtension === ext ? "chord-grid__ext-label--active" : ""
              }`}
            >
              {ext}
            </div>
          ))}
        </div>

        {/* Columns for each chromatic note */}
        {chromaticInfo.map((info) => (
          <div
            key={info.note}
            className={`chord-grid__column ${
              info.isBlackKey ? "chord-grid__column--black" : ""
            } ${!info.isDiatonic ? "chord-grid__column--chromatic" : ""}`}
          >
            {/* Note header */}
            <div
              className={`chord-grid__note-header ${
                info.isBlackKey
                  ? "chord-grid__note-header--black"
                  : "chord-grid__note-header--white"
              } ${info.isDiatonic ? "chord-grid__note-header--diatonic" : ""}`}
            >
              <span className="chord-grid__note-name">{info.note}</span>
              {info.romanNumeral && (
                <span
                  className="chord-grid__numeral"
                  style={{ color: QUALITY_COLORS[info.quality ?? "major"] }}
                >
                  {info.romanNumeral}
                </span>
              )}
            </div>

            {/* Extension cells */}
            {EXTENSIONS.map((ext) => {
              const isActive =
                activeChord?.root === info.note && activeExtension === ext;
              const isDiatonic = info.isDiatonic;

              return (
                <button
                  key={ext}
                  className={`chord-grid__cell ${
                    isActive ? "chord-grid__cell--active" : ""
                  } ${!isDiatonic ? "chord-grid__cell--disabled" : ""} ${
                    info.isBlackKey ? "chord-grid__cell--black" : ""
                  }`}
                  style={
                    isDiatonic
                      ? ({
                          "--cell-color":
                            QUALITY_COLORS[info.quality ?? "major"],
                        } as React.CSSProperties)
                      : undefined
                  }
                  disabled={!isDiatonic}
                  onPointerDown={() => handlePointerDown(info, ext)}
                  onPointerUp={onChordUp}
                  onPointerLeave={onChordUp}
                />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
