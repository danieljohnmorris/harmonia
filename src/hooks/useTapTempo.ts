import { useState, useCallback, useRef, useEffect } from "react";
import { TapTempoEngine } from "../engine/tapTempo";
import type { TapTempoState } from "../engine/tapTempo";

export function useTapTempo(initialBpm = 120) {
  const [state, setState] = useState<TapTempoState>({
    bpm: initialBpm,
    tapCount: 0,
    lastTapTime: null,
  });
  const [pulse, setPulse] = useState(false);

  const engineRef = useRef<TapTempoEngine | null>(null);

  if (!engineRef.current) {
    engineRef.current = new TapTempoEngine(initialBpm, (newState) => {
      setState(newState);
    });
  }

  const tap = useCallback(() => {
    engineRef.current?.tap();
    // Visual pulse
    setPulse(true);
    setTimeout(() => setPulse(false), 100);
  }, []);

  const nudge = useCallback((delta: number) => {
    engineRef.current?.nudge(delta);
  }, []);

  // Keyboard shortcut: spacebar
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.code === "Space" && e.target === document.body) {
        e.preventDefault();
        tap();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [tap]);

  return {
    bpm: state.bpm,
    tapCount: state.tapCount,
    pulse,
    tap,
    nudge,
  };
}
