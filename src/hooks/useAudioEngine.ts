import { useCallback, useRef, useState } from "react";
import { getAudioEngine } from "../engine/audio";
import type { SynthLayer } from "../engine/audio";
import { getArpEngine } from "../engine/arp";
import type { ArpPattern, ArpRate } from "../engine/arp";

const ARP_CYCLE: (ArpPattern | "off")[] = ["off", "up", "down", "updown", "random"];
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

      // Play chord (octave 3)
      engine.current.triggerAttack("chord", chord.notes);

      // Synth layer one octave higher
      const synthNotes = chord.notes.map((n) => {
        const match = n.match(/^([A-G]#?)(\d+)$/);
        if (!match) return n;
        return `${match[1]}${Number(match[2]) + 1}`;
      });
      engine.current.triggerAttack("synth", synthNotes);

      // Arp notes one octave higher
      const arpNotes = chord.notes.map((n) => {
        const match = n.match(/^([A-G]#?)(\d+)$/);
        if (!match) return n;
        return `${match[1]}${Number(match[2]) + 1}`;
      });
      arp.current.setNotes(arpNotes);

      // Bass in octave 1
      engine.current.triggerRelease("bass");
      engine.current.triggerAttack("bass", [`${chord.root}1`]);
    },
    [ensureStarted]
  );

  const releaseChord = useCallback(() => {
    engine.current.releaseAll();
  }, []);

  const [arpCycleIndex, setArpCycleIndex] = useState(0);

  const toggleLayer = useCallback(async (layer: SynthLayer) => {
    await ensureStarted();

    if (layer === "arp") {
      // Cycle through arp modes: off → up → down → updown → random → off
      setArpCycleIndex((prev) => {
        const nextIdx = (prev + 1) % ARP_CYCLE.length;
        const mode = ARP_CYCLE[nextIdx];

        if (mode === "off") {
          engine.current.setLayerMuted("arp", true);
          if (arp.current.isRunning) {
            arp.current.stop();
            setArpRunning(false);
          }
          setLayerStates((s) => ({ ...s, arp: false }));
        } else {
          engine.current.setLayerMuted("arp", false);
          arp.current.setPattern(mode);
          if (!arp.current.isRunning) {
            arp.current.start();
            setArpRunning(true);
          }
          setLayerStates((s) => ({ ...s, arp: true }));
        }

        return nextIdx;
      });
      return;
    }

    setLayerStates((prev) => {
      const next = { ...prev, [layer]: !prev[layer] };
      engine.current.setLayerMuted(layer, !next[layer]);
      return next;
    });
  }, [ensureStarted]);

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

  const arpMode = ARP_CYCLE[arpCycleIndex];

  return {
    started,
    ensureStarted,
    playChord,
    releaseChord,
    toggleLayer,
    layerStates,
    arpMode,
    toggleArp,
    arpRunning,
    setArpPattern,
    setArpRate,
    setBpm,
  };
}
