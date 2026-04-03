import { useCallback, useRef, useState } from "react";
import { getAudioEngine } from "../engine/audio";
import type { SynthLayer } from "../engine/audio";
import { getArpEngine } from "../engine/arp";
import type { ArpPattern, ArpRate } from "../engine/arp";
import type { ChordVoicing } from "../engine/harmony";
import { Tone } from "../engine/audio";

export function useAudioEngine() {
  const engine = useRef(getAudioEngine());
  const arp = useRef(getArpEngine());
  const [started, setStarted] = useState(false);
  const [layerStates, setLayerStates] = useState<Record<SynthLayer, boolean>>({
    chord: true,
    bass: false,
    arp: false,
    synth: false,
  });
  const [arpRunning, setArpRunning] = useState(false);

  const ensureStarted = useCallback(async () => {
    if (!started) {
      await engine.current.ensureStarted();
      setStarted(true);
    }
  }, [started]);

  const playChord = useCallback(
    async (chord: ChordVoicing) => {
      await ensureStarted();
      // Release previous
      engine.current.triggerRelease("chord");
      engine.current.triggerRelease("synth");

      // Play chord
      engine.current.triggerAttack("chord", chord.notes);
      engine.current.triggerAttack("synth", chord.notes);

      // Update arp notes
      arp.current.setNotes(chord.notes);

      // Play bass
      engine.current.triggerRelease("bass");
      engine.current.triggerAttack("bass", [`${chord.root}2`]);
    },
    [ensureStarted]
  );

  const releaseChord = useCallback(() => {
    engine.current.releaseAll();
  }, []);

  const toggleLayer = useCallback((layer: SynthLayer) => {
    setLayerStates((prev) => {
      const next = { ...prev, [layer]: !prev[layer] };
      engine.current.setLayerMuted(layer, !next[layer]);
      return next;
    });
  }, []);

  const setBpm = useCallback((bpm: number) => {
    Tone.getTransport().bpm.value = bpm;
  }, []);

  const toggleArp = useCallback(async () => {
    await ensureStarted();
    if (arp.current.isRunning) {
      arp.current.stop();
      setArpRunning(false);
    } else {
      arp.current.start();
      setArpRunning(true);
    }
  }, [ensureStarted]);

  const setArpPattern = useCallback((pattern: ArpPattern) => {
    arp.current.setPattern(pattern);
  }, []);

  const setArpRate = useCallback((rate: ArpRate) => {
    arp.current.setRate(rate);
  }, []);

  return {
    started,
    ensureStarted,
    playChord,
    releaseChord,
    toggleLayer,
    layerStates,
    toggleArp,
    arpRunning,
    setArpPattern,
    setArpRate,
    setBpm,
  };
}
