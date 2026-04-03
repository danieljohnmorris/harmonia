# harmonia

A web-based chord generator inspired by [Nopia](https://nopia.io/). Pick a key, play chords by scale degree, and layer in bass, arpeggios, and synth pads.

## Features

- **Chord Builder** — Select a key and mode, then trigger diatonic chords (I–VII) with extensions from triads up to 13ths
- **Bass Layer** — Monophonic bass following the chord root
- **Arpeggiator** — Patterns (up/down/up-down/random) with selectable rate, driven by the current chord
- **Synth Pad** — Blendable FM synth layer
- **Tap Tempo** — Tap to set BPM (spacebar supported), with nudge ±1 fine-tuning
- **Layer Toggles** — Enable/disable keys, bass, arp, and synth independently

## Tech Stack

- [React](https://react.dev/) + TypeScript (Vite)
- [Tone.js](https://tonejs.github.io/) — audio engine
- [Tonal](https://github.com/tonaljs/tonal) — music theory (scales, chords, intervals)

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) and click to enable audio.

## Project Structure

```
src/
  engine/          # Non-UI music logic
    harmony.ts     # Scale degrees, chord voicings, extensions
    audio.ts       # Tone.js synth management (chord/bass/arp/synth layers)
    arp.ts         # Arpeggiator engine
    tapTempo.ts    # Tap tempo with averaging and timeout
  components/      # React UI
    ChordKeyboard  # Main chord triggering surface
    KeySelector    # Root note + mode picker
    ExtensionSelector
    TapTempo       # Tap button + BPM display + nudge
    LayerToggles   # Enable/disable layers
    ArpControls    # Pattern + rate controls
  hooks/           # React hooks bridging engine ↔ UI
    useHarmony
    useAudioEngine
    useTapTempo
```

## Roadmap

- [ ] MIDI output via Web MIDI API
- [ ] Secondary dominants & modal interchange
- [ ] Bass pattern selector (whole notes, walking, octave)
- [ ] Synth bank crossfade slider
- [ ] Preset save/load
- [ ] Keyboard shortcuts for chord degrees (1-7)

## License

MIT
