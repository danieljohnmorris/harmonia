import { useState, useCallback, useMemo } from "react";
import {
  buildDiatonicChords,
  getBassNotes,
} from "../engine/harmony";
import type {
  ChordExtension,
  ChordVoicing,
} from "../engine/harmony";

export function useHarmony(initialRoot = "C", initialMode = "major") {
  const [root, setRoot] = useState(initialRoot);
  const [mode, setMode] = useState(initialMode);
  const [extension, setExtension] = useState<ChordExtension>("triad");
  const [activeChord, setActiveChord] = useState<ChordVoicing | null>(null);

  const chords = useMemo(
    () => buildDiatonicChords(root, mode, extension),
    [root, mode, extension]
  );

  const bassNotes = useMemo(() => {
    if (!activeChord) return null;
    return getBassNotes(activeChord);
  }, [activeChord]);

  const selectChord = useCallback(
    (degree: number) => {
      const chord = chords.find((c) => c.degree === degree) ?? null;
      setActiveChord(chord);
      return chord;
    },
    [chords]
  );

  const clearChord = useCallback(() => {
    setActiveChord(null);
  }, []);

  return {
    root,
    setRoot,
    mode,
    setMode,
    extension,
    setExtension,
    chords,
    activeChord,
    bassNotes,
    selectChord,
    clearChord,
  };
}
