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

// Which chromatic notes are black keys on a piano
export const BLACK_KEYS = new Set(["C#", "D#", "F#", "G#", "A#"]);

/**
 * For a given scale (root + mode), determine which chromatic notes
 * are diatonic and what their scale degree / chord quality is.
 */
export interface ChromaticNoteInfo {
  note: string;
  isBlackKey: boolean;
  isDiatonic: boolean;
  degree: number | null; // 1-7 if diatonic
  quality: ChordVoicing["quality"] | null;
  romanNumeral: string | null;
}

export function getChromaticInfo(
  scaleRoot: string,
  mode: string
): ChromaticNoteInfo[] {
  const scaleName =
    mode === "minor" ? `${scaleRoot} natural minor` : `${scaleRoot} major`;
  const scaleNotes = Scale.get(scaleName).notes;
  const qualities = DEGREE_QUALITIES[mode] ?? DEGREE_QUALITIES.major;
  const romanNumerals =
    mode === "minor" ? ROMAN_NUMERALS_MINOR : ROMAN_NUMERALS_MAJOR;

  // Normalize scale notes to match ALL_ROOTS (enharmonic)
  const noteToMidi: Record<string, number> = {};
  for (const n of ALL_ROOTS) {
    const m = Note.midi(`${n}4`);
    if (m !== null) noteToMidi[n] = m % 12;
  }

  const scaleNoteMidis = scaleNotes.map((n) => {
    const m = Note.midi(`${n}4`);
    return m !== null ? m % 12 : -1;
  });

  return ALL_ROOTS.map((note) => {
    const noteMidi = noteToMidi[note];
    const degreeIndex = scaleNoteMidis.indexOf(noteMidi);
    const isDiatonic = degreeIndex !== -1;

    return {
      note,
      isBlackKey: BLACK_KEYS.has(note),
      isDiatonic,
      degree: isDiatonic ? degreeIndex + 1 : null,
      quality: isDiatonic ? qualities[degreeIndex] : null,
      romanNumeral: isDiatonic ? romanNumerals[degreeIndex] : null,
    };
  });
}

/**
 * Build a single chord voicing for any root, quality, and extension.
 */
export function buildChordVoicing(
  root: string,
  quality: ChordVoicing["quality"],
  extension: ChordExtension,
  degree: number,
  romanNumeral: string,
  octave: number = 3
): ChordVoicing {
  const chordType = getChordType(quality, extension);
  let chord = Chord.get(`${root} ${chordType}`);

  // Fallback: tonal doesn't recognize maj11 - build from maj9 + 11th
  if (chord.notes.length === 0) {
    const fallbackMap: Record<string, string> = {
      maj11: "maj9",
      m7b5: "m7b5",
    };
    const fallback = fallbackMap[chordType];
    if (fallback) {
      chord = Chord.get(`${root} ${fallback}`);
      // Add the 11th (perfect 4th) for maj11
      if (chordType === "maj11" && chord.notes.length > 0) {
        const eleventh = Note.transpose(root, "4P");
        if (eleventh) {
          chord = { ...chord, notes: [...chord.notes, eleventh] };
        }
      }
    }
  }

  const notes = chord.notes.map((n, idx) => {
    const noteOctave = octave + Math.floor(idx / 4);
    return `${n}${noteOctave}`;
  });

  const midiNotes = notes
    .map((n) => Note.midi(n))
    .filter((m): m is number => m !== null);

  return {
    degree,
    romanNumeral,
    root,
    name: `${root}${chordType === "major" ? "" : chordType}`,
    fullName: chord.name || `${root} ${chordType}`,
    notes,
    midiNotes,
    quality,
  };
}
