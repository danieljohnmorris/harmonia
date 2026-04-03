import { Scale, Chord, Note, Interval } from "tonal";

export type ChordExtension = "triad" | "7th" | "9th" | "11th" | "13th";

export interface ChordVoicing {
  degree: number;
  romanNumeral: string;
  root: string;
  name: string;
  fullName: string;
  notes: string[];
  midiNotes: number[];
  quality: "major" | "minor" | "diminished" | "augmented" | "dominant";
}

export interface HarmonyState {
  root: string;
  mode: string;
  extension: ChordExtension;
  chords: ChordVoicing[];
}

const ROMAN_NUMERALS_MAJOR = [
  "I",
  "ii",
  "iii",
  "IV",
  "V",
  "vi",
  "vii°",
];

const ROMAN_NUMERALS_MINOR = [
  "i",
  "ii°",
  "III",
  "iv",
  "v",
  "VI",
  "VII",
];

// Chord quality for each degree by mode
const DEGREE_QUALITIES: Record<string, Array<ChordVoicing["quality"]>> = {
  major: [
    "major",
    "minor",
    "minor",
    "major",
    "dominant",
    "minor",
    "diminished",
  ],
  minor: [
    "minor",
    "diminished",
    "major",
    "minor",
    "minor",
    "major",
    "major",
  ],
};

// Map quality + extension to chord type suffix
function getChordType(
  quality: ChordVoicing["quality"],
  extension: ChordExtension
): string {
  const map: Record<string, Record<ChordExtension, string>> = {
    major: {
      triad: "major",
      "7th": "maj7",
      "9th": "maj9",
      "11th": "maj11",
      "13th": "maj13",
    },
    minor: {
      triad: "minor",
      "7th": "m7",
      "9th": "m9",
      "11th": "m11",
      "13th": "m13",
    },
    dominant: {
      triad: "major",
      "7th": "7",
      "9th": "9",
      "11th": "11",
      "13th": "13",
    },
    diminished: {
      triad: "dim",
      "7th": "m7b5",
      "9th": "m7b5",
      "11th": "m7b5",
      "13th": "m7b5",
    },
    augmented: {
      triad: "aug",
      "7th": "maj7#5",
      "9th": "maj7#5",
      "11th": "maj7#5",
      "13th": "maj7#5",
    },
  };

  return map[quality]?.[extension] ?? "major";
}

/**
 * Generate all diatonic chords for a given key and extension depth.
 */
export function buildDiatonicChords(
  root: string,
  mode: string,
  extension: ChordExtension,
  octave: number = 3
): ChordVoicing[] {
  const scaleName = mode === "minor" ? `${root} natural minor` : `${root} major`;
  const scaleNotes = Scale.get(scaleName).notes;

  if (!scaleNotes.length) return [];

  const romanNumerals =
    mode === "minor" ? ROMAN_NUMERALS_MINOR : ROMAN_NUMERALS_MAJOR;
  const qualities = DEGREE_QUALITIES[mode] ?? DEGREE_QUALITIES.major;

  return scaleNotes.map((noteRoot, i) => {
    const quality = qualities[i];
    const chordType = getChordType(quality, extension);
    const chord = Chord.get(`${noteRoot} ${chordType}`);

    // Get the notes and assign octaves (voice leading friendly)
    const notes = chord.notes.map((n, idx) => {
      const noteOctave = octave + Math.floor(idx / 4);
      return `${n}${noteOctave}`;
    });

    const midiNotes = notes
      .map((n) => Note.midi(n))
      .filter((m): m is number => m !== null);

    return {
      degree: i + 1,
      romanNumeral: romanNumerals[i],
      root: noteRoot,
      name: `${noteRoot}${chordType === "major" ? "" : chordType}`,
      fullName: chord.name || `${noteRoot} ${chordType}`,
      notes,
      midiNotes,
      quality,
    };
  });
}

/**
 * Get the bass note for a given chord degree.
 * Returns root and an alternative (usually the 5th).
 */
export function getBassNotes(
  chord: ChordVoicing,
  octave: number = 2
): { root: string; alt: string } {
  const root = `${chord.root}${octave}`;
  // Alternative bass note: the 5th
  const fifth = Note.transpose(chord.root, Interval.fromSemitones(7));
  const alt = `${fifth}${octave}`;
  return { root, alt };
}

export const ALL_ROOTS = [
  "C", "C#", "D", "D#", "E", "F",
  "F#", "G", "G#", "A", "A#", "B",
];

export const MODES = ["major", "minor"] as const;

export const EXTENSIONS: ChordExtension[] = [
  "triad",
  "7th",
  "9th",
  "11th",
  "13th",
];
