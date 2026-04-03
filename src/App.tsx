import { useEffect, useState } from "react";
import { useHarmony } from "./hooks/useHarmony";
import { useAudioEngine } from "./hooks/useAudioEngine";
import { useTapTempo } from "./hooks/useTapTempo";
import { SynthScene } from "./components/SynthScene";
import type { ChordVoicing, ChordExtension } from "./engine/harmony";

export default function App() {
  const harmony = useHarmony();
  const audio = useAudioEngine();
  const tempo = useTapTempo(120);
  const [activeExtension, setActiveExtension] =
    useState<ChordExtension | null>(null);

  // Sync BPM to transport
  useEffect(() => {
    audio.setBpm(tempo.bpm);
  }, [tempo.bpm, audio.setBpm]);

  const handleChordDown = async (
    chord: ChordVoicing,
    extension: ChordExtension
  ) => {
    harmony.selectChord(chord.degree);
    setActiveExtension(extension);
    await audio.playChord(chord);
  };

  const handleChordUp = () => {
    audio.releaseChord();
    harmony.clearChord();
    setActiveExtension(null);
  };

  return (
    <SynthScene
      scaleRoot={harmony.root}
      mode={harmony.mode}
      activeChord={harmony.activeChord}
      activeExtension={activeExtension}
      onChordDown={handleChordDown}
      onChordUp={handleChordUp}
      layerStates={audio.layerStates}
      onToggleLayer={audio.toggleLayer}
      bpm={tempo.bpm}
      pulse={tempo.pulse}
      onTap={tempo.tap}
      onNudge={tempo.nudge}
      started={audio.started}
      onStart={() => audio.ensureStarted()}
      arpMode={audio.arpMode}
    />
  );
}
