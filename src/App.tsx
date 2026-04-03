import { useEffect } from "react";
import { useHarmony } from "./hooks/useHarmony";
import { useAudioEngine } from "./hooks/useAudioEngine";
import { useTapTempo } from "./hooks/useTapTempo";
import { KeySelector } from "./components/KeySelector";
import { ChordKeyboard } from "./components/ChordKeyboard";
import { ExtensionSelector } from "./components/ExtensionSelector";
import { TapTempo } from "./components/TapTempo";
import { LayerToggles } from "./components/LayerToggles";
import { ArpControls } from "./components/ArpControls";
import type { ChordVoicing } from "./engine/harmony";

export default function App() {
  const harmony = useHarmony();
  const audio = useAudioEngine();
  const tempo = useTapTempo(120);

  // Sync BPM to transport
  useEffect(() => {
    audio.setBpm(tempo.bpm);
  }, [tempo.bpm, audio.setBpm]);

  const handleChordDown = async (chord: ChordVoicing) => {
    harmony.selectChord(chord.degree);
    await audio.playChord(chord);
  };

  const handleChordUp = () => {
    audio.releaseChord();
    harmony.clearChord();
  };

  return (
    <div className="harmonia">
      <header className="harmonia__header">
        <h1 className="logo">harmonia</h1>
        <span className="tagline">chord generator</span>
      </header>

      <main className="harmonia__main">
        <section className="harmonia__panel harmonia__panel--left">
          <KeySelector
            root={harmony.root}
            mode={harmony.mode}
            onRootChange={harmony.setRoot}
            onModeChange={harmony.setMode}
          />
          <ExtensionSelector
            extension={harmony.extension}
            onChange={harmony.setExtension}
          />
          <LayerToggles
            layers={audio.layerStates}
            onToggle={audio.toggleLayer}
          />
        </section>

        <section className="harmonia__panel harmonia__panel--center">
          <ChordKeyboard
            chords={harmony.chords}
            activeChord={harmony.activeChord}
            onChordDown={handleChordDown}
            onChordUp={handleChordUp}
          />
          {!audio.started && (
            <div className="start-overlay" onClick={() => audio.ensureStarted()}>
              <span>Click anywhere to enable audio</span>
            </div>
          )}
        </section>

        <section className="harmonia__panel harmonia__panel--right">
          <TapTempo
            bpm={tempo.bpm}
            pulse={tempo.pulse}
            onTap={tempo.tap}
            onNudge={tempo.nudge}
          />
          <ArpControls
            running={audio.arpRunning}
            onToggle={audio.toggleArp}
            onPatternChange={audio.setArpPattern}
            onRateChange={audio.setArpRate}
          />
        </section>
      </main>

      <footer className="harmonia__footer">
        <span className="harmonia__status">
          {harmony.root} {harmony.mode} · {harmony.extension}
          {harmony.activeChord && ` · ${harmony.activeChord.name}`}
        </span>
      </footer>
    </div>
  );
}
