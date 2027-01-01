/**
 * Canonical original, non-infringing structural style presets for KAMI DJ (AWAI-5114).
 *
 * Strictly zero Node builtins so both `osdk/` and `ui-dj/` share this single source of truth.
 * Compliant with JUN-1837: encodes only generic musical idioms (BPM ranges, meters, swing %,
 * step grids, Roman-numeral chord voicings, filter sweep curves, section structures, and
 * instrument roles). Zero copyrighted recordings, melodies, lyrics, samples, or endorsements.
 */

export const RIGHTS_STATUS_ORIGINAL = "original-structural-preset" as const;
export type RightsStatus = typeof RIGHTS_STATUS_ORIGINAL;

export const STYLE_PRESET_IDS = [
  "chamber-acoustic-waltz",
  "acoustic-choro-groove",
  "bossa-house-sparkle",
  "jazz-nu-disco-glide",
  "filtered-french-touch",
  "deep-lounge-minimal",
] as const;
export type StylePresetId = (typeof STYLE_PRESET_IDS)[number];

export const STYLE_FAMILIES = ["acoustic-chamber", "club-house"] as const;
export type StyleFamily = (typeof STYLE_FAMILIES)[number];

export const SECTION_IDS = [
  "intro",
  "groove",
  "break",
  "build",
  "drop",
  "outro",
] as const;
export type SectionId = (typeof SECTION_IDS)[number];

export type LowPulseRole =
  | "brushed-pulse"
  | "pandeiro-thumb"
  | "bossa-club-kick"
  | "disco-kick"
  | "punchy-kick"
  | "muted-sub-kick";

export type PercAccentRole =
  | "chamber-brush"
  | "pandeiro-rim-jingle"
  | "bossa-clave"
  | "layered-clap"
  | "tight-clap"
  | "organic-rim";

export type TopPercRole =
  | "brush-shimmer"
  | "shaker-swing"
  | "bossa-shaker-hat"
  | "disco-open-hat"
  | "pumping-hat"
  | "minimal-shaker";

export type BassStyleRole =
  | "upright"
  | "walking-chromatic"
  | "octave-bossa"
  | "disco-octave"
  | "choppy-pump"
  | "muted-sub";

export type CompStyleRole =
  | "nylon-arpeggio"
  | "plucked-syncopated"
  | "rhodes-stabs"
  | "epiano-sidechain"
  | "choppy-filtered-chords"
  | "dub-min9-stabs";

export type MelodicRole =
  | "warm-strings"
  | "woodwind-motif"
  | "airy-flute-pad"
  | "string-swell-piano"
  | "euphoric-filter-lead"
  | "ambient-dub-pad";

export interface DrumPattern {
  readonly stepsPerBar: 12 | 16;
  readonly kick: readonly number[];
  readonly snareRim: readonly number[];
  readonly hatShaker: readonly number[];
  readonly accentPerc: readonly number[];
}

export interface ChordVoicingDegree {
  readonly roman: string;
  readonly rootSemitones: number;
  readonly intervals: readonly number[];
  readonly passingSemitone?: number;
}

export interface SectionConfig {
  readonly labelJa: string;
  readonly labelEn: string;
  readonly barWeight: number;
  readonly filterCutoffStartHz: number;
  readonly filterCutoffEndHz: number;
  readonly hpfCutoffHz: number;
  readonly energyGain: number;
  readonly kickEnabled: boolean;
  readonly sidechainDepth: number;
  readonly padGain: number;
  readonly leadDensity: number;
}

export interface InstrumentRoles {
  readonly lowPulse: LowPulseRole;
  readonly percAccent: PercAccentRole;
  readonly topPerc: TopPercRole;
  readonly bassStyle: BassStyleRole;
  readonly compStyle: CompStyleRole;
  readonly melodicRole: MelodicRole;
  readonly summaryJa: string;
  readonly summaryEn: string;
}

export interface StructuralStylePreset {
  readonly presetId: StylePresetId;
  readonly labelJa: string;
  readonly labelEn: string;
  readonly family: StyleFamily;
  readonly familyLabelJa: string;
  readonly familyLabelEn: string;
  readonly descriptionJa: string;
  readonly descriptionEn: string;
  readonly timeSignature: "3/4" | "4/4";
  readonly beatsPerBar: 3 | 4;
  readonly bpmRange: readonly [number, number];
  readonly defaultBpm: number;
  readonly swingPercent: number;
  readonly preferredCamelotKeys: readonly string[];
  readonly defaultKey: string;
  readonly chordProgressionDegrees: readonly ChordVoicingDegree[];
  readonly drumPattern: DrumPattern;
  readonly sectionPlan: Readonly<Record<SectionId, SectionConfig>>;
  readonly instrumentRoles: InstrumentRoles;
  readonly generationPromptTemplate: string;
  readonly rightsStatus: RightsStatus;
  readonly usesCopyrightedSamplesOrMelodies: false;
  readonly officialEndorsement: false;
}

export const FORBIDDEN_COPYRIGHT_PROMPT_PATTERNS: readonly RegExp[] = [
  /\bchoro\b/i,
  /\bfree\s*tempo\b/i,
  /\bfreetempo\b/i,
  /\bbirds\b/i,
  /\baniplex\b/i,
  /\bsony\b/i,
  /\bin\s+the\s+style\s+of\b/i,
  /\bsounds?\s+like\b/i,
  /\bimpersonat(?:e|ed|ing|ion)\b/i,
  /\bvoice\s+of\b/i,
  /\bstyle\s+of\s+[A-Za-z0-9]/i,
];

export function hasForbiddenCopyrightTerm(text: string): boolean {
  return FORBIDDEN_COPYRIGHT_PROMPT_PATTERNS.some((pattern) => pattern.test(text));
}

export function validateStylePresetRights(
  preset: StructuralStylePreset,
): { readonly ok: true } | { readonly ok: false; readonly reason: string } {
  if (preset.rightsStatus !== RIGHTS_STATUS_ORIGINAL) {
    return { ok: false, reason: `Invalid rightsStatus on ${preset.presetId}` };
  }
  if (preset.usesCopyrightedSamplesOrMelodies !== false) {
    return { ok: false, reason: `usesCopyrightedSamplesOrMelodies must be false on ${preset.presetId}` };
  }
  if (preset.officialEndorsement !== false) {
    return { ok: false, reason: `officialEndorsement must be false on ${preset.presetId}` };
  }
  if (hasForbiddenCopyrightTerm(preset.generationPromptTemplate)) {
    return {
      ok: false,
      reason: `Forbidden copyright/impersonation term detected in generationPromptTemplate of ${preset.presetId}`,
    };
  }
  const expectedSteps = preset.timeSignature === "3/4" ? 12 : 16;
  if (preset.drumPattern.stepsPerBar !== expectedSteps) {
    return {
      ok: false,
      reason: `Expected ${expectedSteps} stepsPerBar for ${preset.timeSignature} on ${preset.presetId}`,
    };
  }
  return { ok: true };
}

export const STYLE_PRESETS: readonly StructuralStylePreset[] = [
  {
    presetId: "chamber-acoustic-waltz",
    labelJa: "アコースティック室内楽ワルツ",
    labelEn: "Chamber Acoustic Waltz",
    family: "acoustic-chamber",
    familyLabelJa: "室内楽・アコースティック",
    familyLabelEn: "Acoustic Chamber",
    descriptionJa:
      "3拍子の柔らかなブラシ脈動、ナイロン弦アルペジオ、ピッツィカートと温かい弦パッド、アップライトベースによる室内楽構造。",
    descriptionEn:
      "3/4 brushed pulse, plucked nylon/pizzicato arpeggio, warm string pad, and upright bass over maj7/add9/sus4/m7 chamber harmony.",
    timeSignature: "3/4",
    beatsPerBar: 3,
    bpmRange: [96, 116],
    defaultBpm: 106,
    swingPercent: 52,
    preferredCamelotKeys: ["9B", "8B", "7B", "6A"],
    defaultKey: "G major",
    chordProgressionDegrees: [
      { roman: "Imaj7", rootSemitones: 0, intervals: [0, 4, 7, 11] },
      { roman: "VIm7", rootSemitones: 9, intervals: [0, 3, 7, 10] },
      { roman: "IVadd9", rootSemitones: 5, intervals: [0, 4, 7, 14] },
      { roman: "V7sus4", rootSemitones: 7, intervals: [0, 5, 7, 10] },
    ],
    drumPattern: {
      stepsPerBar: 12,
      kick: [1, 0, 0, 0, 0, 0, 0.35, 0, 0, 0, 0, 0],
      snareRim: [0, 0, 0, 0, 0.6, 0, 0, 0, 0.55, 0, 0, 0],
      hatShaker: [0.45, 0, 0.3, 0, 0.65, 0, 0.4, 0, 0.6, 0, 0.32, 0],
      accentPerc: [0, 0, 0, 0.25, 0, 0, 0.45, 0, 0, 0, 0.3, 0],
    },
    sectionPlan: {
      intro: {
        labelJa: "イントロ",
        labelEn: "Intro",
        barWeight: 1,
        filterCutoffStartHz: 950,
        filterCutoffEndHz: 2300,
        hpfCutoffHz: 190,
        energyGain: 0.54,
        kickEnabled: false,
        sidechainDepth: 0,
        padGain: 0.65,
        leadDensity: 0.25,
      },
      groove: {
        labelJa: "グルーヴ",
        labelEn: "Groove",
        barWeight: 2,
        filterCutoffStartHz: 3800,
        filterCutoffEndHz: 5600,
        hpfCutoffHz: 40,
        energyGain: 0.84,
        kickEnabled: true,
        sidechainDepth: 0,
        padGain: 0.8,
        leadDensity: 0.55,
      },
      break: {
        labelJa: "ブレイク",
        labelEn: "Break",
        barWeight: 1,
        filterCutoffStartHz: 1150,
        filterCutoffEndHz: 2050,
        hpfCutoffHz: 260,
        energyGain: 0.5,
        kickEnabled: false,
        sidechainDepth: 0,
        padGain: 0.9,
        leadDensity: 0.45,
      },
      build: {
        labelJa: "ビルド",
        labelEn: "Build",
        barWeight: 1,
        filterCutoffStartHz: 1300,
        filterCutoffEndHz: 7800,
        hpfCutoffHz: 120,
        energyGain: 0.8,
        kickEnabled: true,
        sidechainDepth: 0,
        padGain: 0.85,
        leadDensity: 0.72,
      },
      drop: {
        labelJa: "ドロップ",
        labelEn: "Drop",
        barWeight: 2,
        filterCutoffStartHz: 6800,
        filterCutoffEndHz: 12500,
        hpfCutoffHz: 30,
        energyGain: 1.0,
        kickEnabled: true,
        sidechainDepth: 0,
        padGain: 0.95,
        leadDensity: 0.88,
      },
      outro: {
        labelJa: "アウトロ",
        labelEn: "Outro",
        barWeight: 1,
        filterCutoffStartHz: 3200,
        filterCutoffEndHz: 920,
        hpfCutoffHz: 165,
        energyGain: 0.52,
        kickEnabled: false,
        sidechainDepth: 0,
        padGain: 0.62,
        leadDensity: 0.2,
      },
    },
    instrumentRoles: {
      lowPulse: "brushed-pulse",
      percAccent: "chamber-brush",
      topPerc: "brush-shimmer",
      bassStyle: "upright",
      compStyle: "nylon-arpeggio",
      melodicRole: "warm-strings",
      summaryJa: "ナイロン弦・ピッツィカート / 温弦パッド / ブラシ / ウッドベース",
      summaryEn: "Nylon pluck & pizzicato / warm strings / brushes / upright bass",
    },
    generationPromptTemplate:
      "intimate chamber acoustic waltz in 3/4 meter, plucked nylon guitar arpeggio, soft brushed percussion, warm upright bass, lush string pad with maj7 and add9 voicings, gentle organic dynamics, instrumental mixable loop",
    rightsStatus: RIGHTS_STATUS_ORIGINAL,
    usesCopyrightedSamplesOrMelodies: false,
    officialEndorsement: false,
  },
  {
    presetId: "acoustic-choro-groove",
    labelJa: "ショーロ風アコースティック・グルーヴ",
    labelEn: "Acoustic Choro Groove",
    family: "acoustic-chamber",
    familyLabelJa: "室内楽・アコースティック",
    familyLabelEn: "Acoustic Chamber",
    descriptionJa:
      "シンコペーションしたプラック伴奏、パンデイロ風シェイカー／リム／低音打楽器、ウォーキングベース、木管モチーフによる2/4感の室内楽グルーヴ。",
    descriptionEn:
      "Syncopated plucked comping, frame-drum shaker/rim/thumb pattern, chromatic walking bass, and warm woodwind motif over II-V-I harmony.",
    timeSignature: "4/4",
    beatsPerBar: 4,
    bpmRange: [98, 112],
    defaultBpm: 104,
    swingPercent: 54,
    preferredCamelotKeys: ["8B", "7A", "8A", "9B"],
    defaultKey: "C major",
    chordProgressionDegrees: [
      { roman: "Imaj7", rootSemitones: 0, intervals: [0, 4, 7, 11], passingSemitone: 1 },
      { roman: "IIm7", rootSemitones: 2, intervals: [0, 3, 7, 10], passingSemitone: 6 },
      { roman: "V9", rootSemitones: 7, intervals: [0, 4, 7, 10, 14], passingSemitone: 11 },
      { roman: "Iadd9", rootSemitones: 0, intervals: [0, 4, 7, 14], passingSemitone: 7 },
    ],
    drumPattern: {
      stepsPerBar: 16,
      kick: [1, 0, 0, 0.45, 0, 0, 0.3, 0, 0.9, 0, 0, 0.45, 0, 0, 0.35, 0],
      snareRim: [0, 0, 0, 0.55, 0.8, 0, 0, 0.45, 0, 0, 0.5, 0, 0.78, 0, 0, 0.4],
      hatShaker: [0.55, 0.38, 0.72, 0.42, 0.62, 0.35, 0.74, 0.44, 0.58, 0.36, 0.72, 0.42, 0.64, 0.38, 0.76, 0.48],
      accentPerc: [0, 0.35, 0, 0.6, 0, 0.3, 0.55, 0, 0, 0.35, 0, 0.62, 0, 0.3, 0.6, 0],
    },
    sectionPlan: {
      intro: {
        labelJa: "イントロ",
        labelEn: "Intro",
        barWeight: 1,
        filterCutoffStartHz: 1100,
        filterCutoffEndHz: 2600,
        hpfCutoffHz: 200,
        energyGain: 0.56,
        kickEnabled: false,
        sidechainDepth: 0,
        padGain: 0.55,
        leadDensity: 0.32,
      },
      groove: {
        labelJa: "グルーヴ",
        labelEn: "Groove",
        barWeight: 2,
        filterCutoffStartHz: 4600,
        filterCutoffEndHz: 6800,
        hpfCutoffHz: 35,
        energyGain: 0.86,
        kickEnabled: true,
        sidechainDepth: 0,
        padGain: 0.65,
        leadDensity: 0.68,
      },
      break: {
        labelJa: "ブレイク",
        labelEn: "Break",
        barWeight: 1,
        filterCutoffStartHz: 1250,
        filterCutoffEndHz: 2200,
        hpfCutoffHz: 280,
        energyGain: 0.52,
        kickEnabled: false,
        sidechainDepth: 0,
        padGain: 0.78,
        leadDensity: 0.5,
      },
      build: {
        labelJa: "ビルド",
        labelEn: "Build",
        barWeight: 1,
        filterCutoffStartHz: 1400,
        filterCutoffEndHz: 8600,
        hpfCutoffHz: 130,
        energyGain: 0.82,
        kickEnabled: true,
        sidechainDepth: 0,
        padGain: 0.72,
        leadDensity: 0.82,
      },
      drop: {
        labelJa: "ドロップ",
        labelEn: "Drop",
        barWeight: 2,
        filterCutoffStartHz: 7800,
        filterCutoffEndHz: 14200,
        hpfCutoffHz: 30,
        energyGain: 1.0,
        kickEnabled: true,
        sidechainDepth: 0,
        padGain: 0.82,
        leadDensity: 0.94,
      },
      outro: {
        labelJa: "アウトロ",
        labelEn: "Outro",
        barWeight: 1,
        filterCutoffStartHz: 3600,
        filterCutoffEndHz: 1050,
        hpfCutoffHz: 165,
        energyGain: 0.54,
        kickEnabled: false,
        sidechainDepth: 0,
        padGain: 0.52,
        leadDensity: 0.28,
      },
    },
    instrumentRoles: {
      lowPulse: "pandeiro-thumb",
      percAccent: "pandeiro-rim-jingle",
      topPerc: "shaker-swing",
      bassStyle: "walking-chromatic",
      compStyle: "plucked-syncopated",
      melodicRole: "woodwind-motif",
      summaryJa: "シンコペ・プラック / パンデイロ風 / ウォーキングベース / 木管",
      summaryEn: "Syncopated plucks / frame drum & shaker / walking bass / woodwind",
    },
    generationPromptTemplate:
      "syncopated acoustic chamber groove with two-four feel, plucked nylon string comping, light frame drum shaker and rim percussion, walking upright bass with chromatic passing notes, warm woodwind reed motif, bright intimate instrumental loop",
    rightsStatus: RIGHTS_STATUS_ORIGINAL,
    usesCopyrightedSamplesOrMelodies: false,
    officialEndorsement: false,
  },
  {
    presetId: "bossa-house-sparkle",
    labelJa: "ボッサ・ハウス",
    labelEn: "Bossa House Sparkle",
    family: "club-house",
    familyLabelJa: "クラブハウス・ラウンジ",
    familyLabelEn: "Club House & Lounge",
    descriptionJa:
      "4つ打ちキックにボッサクラーベのリムとシェイカーを重ね、Rhodes の maj9/min11 スタブ、弾むオクターブベース、軽やかなフルート＆弦パッドを展開。",
    descriptionEn:
      "4-on-the-floor kick layered with bossa clave rim and shaker, Rhodes maj9/min11 stabs, bouncy octave bass, airy flute-string pad, and resonant sweeps.",
    timeSignature: "4/4",
    beatsPerBar: 4,
    bpmRange: [122, 126],
    defaultBpm: 124,
    swingPercent: 55,
    preferredCamelotKeys: ["7B", "8B", "10B", "9A"],
    defaultKey: "F major",
    chordProgressionDegrees: [
      { roman: "Imaj9", rootSemitones: 0, intervals: [0, 4, 7, 11, 14] },
      { roman: "VImin11", rootSemitones: 9, intervals: [0, 3, 7, 10, 17] },
      { roman: "IImin11", rootSemitones: 2, intervals: [0, 3, 7, 10, 17] },
      { roman: "V9sus4", rootSemitones: 7, intervals: [0, 5, 7, 10, 14] },
    ],
    drumPattern: {
      stepsPerBar: 16,
      kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
      snareRim: [0.65, 0, 0, 0.72, 0, 0, 0.68, 0, 0, 0, 0.75, 0, 0.62, 0, 0, 0],
      hatShaker: [0.42, 0.3, 0.85, 0.34, 0.44, 0.32, 0.88, 0.36, 0.42, 0.3, 0.85, 0.34, 0.46, 0.32, 0.9, 0.4],
      accentPerc: [0, 0, 0.35, 0, 0, 0.4, 0, 0.52, 0, 0, 0.35, 0, 0, 0.42, 0, 0.48],
    },
    sectionPlan: {
      intro: {
        labelJa: "イントロ",
        labelEn: "Intro",
        barWeight: 1,
        filterCutoffStartHz: 900,
        filterCutoffEndHz: 2500,
        hpfCutoffHz: 220,
        energyGain: 0.55,
        kickEnabled: false,
        sidechainDepth: 0.2,
        padGain: 0.72,
        leadDensity: 0.2,
      },
      groove: {
        labelJa: "グルーヴ",
        labelEn: "Groove",
        barWeight: 2,
        filterCutoffStartHz: 4500,
        filterCutoffEndHz: 6900,
        hpfCutoffHz: 35,
        energyGain: 0.86,
        kickEnabled: true,
        sidechainDepth: 0.55,
        padGain: 0.78,
        leadDensity: 0.52,
      },
      break: {
        labelJa: "ブレイク",
        labelEn: "Break",
        barWeight: 1,
        filterCutoffStartHz: 1100,
        filterCutoffEndHz: 2150,
        hpfCutoffHz: 300,
        energyGain: 0.5,
        kickEnabled: false,
        sidechainDepth: 0.1,
        padGain: 0.95,
        leadDensity: 0.62,
      },
      build: {
        labelJa: "ビルド",
        labelEn: "Build",
        barWeight: 1,
        filterCutoffStartHz: 1050,
        filterCutoffEndHz: 9800,
        hpfCutoffHz: 150,
        energyGain: 0.84,
        kickEnabled: true,
        sidechainDepth: 0.65,
        padGain: 0.86,
        leadDensity: 0.76,
      },
      drop: {
        labelJa: "ドロップ",
        labelEn: "Drop",
        barWeight: 2,
        filterCutoffStartHz: 8800,
        filterCutoffEndHz: 15200,
        hpfCutoffHz: 30,
        energyGain: 1.0,
        kickEnabled: true,
        sidechainDepth: 0.72,
        padGain: 0.9,
        leadDensity: 0.9,
      },
      outro: {
        labelJa: "アウトロ",
        labelEn: "Outro",
        barWeight: 1,
        filterCutoffStartHz: 3500,
        filterCutoffEndHz: 900,
        hpfCutoffHz: 175,
        energyGain: 0.53,
        kickEnabled: false,
        sidechainDepth: 0.15,
        padGain: 0.66,
        leadDensity: 0.22,
      },
    },
    instrumentRoles: {
      lowPulse: "bossa-club-kick",
      percAccent: "bossa-clave",
      topPerc: "bossa-shaker-hat",
      bassStyle: "octave-bossa",
      compStyle: "rhodes-stabs",
      melodicRole: "airy-flute-pad",
      summaryJa: "4つ打ち / ボッサクラーベ / Rhodes maj9 / オクターブベース / フルート弦",
      summaryEn: "4-on-floor / bossa clave / Rhodes maj9 / octave bass / airy flute pad",
    },
    generationPromptTemplate:
      "uplifting bossa-inspired house instrumental groove, four-on-the-floor kick, syncopated rim clave and shaker, sparkling electric piano maj9 and min11 stabs, bouncy octave bassline, airy flute and string pad with smooth filter sweeps, clean DJ-ready loop",
    rightsStatus: RIGHTS_STATUS_ORIGINAL,
    usesCopyrightedSamplesOrMelodies: false,
    officialEndorsement: false,
  },
  {
    presetId: "jazz-nu-disco-glide",
    labelJa: "ジャズ・ニューディスコ",
    labelEn: "Jazz Nu-Disco Glide",
    family: "club-house",
    familyLabelJa: "クラブハウス・ラウンジ",
    familyLabelEn: "Club House & Lounge",
    descriptionJa:
      "スウィングした16分ハイハット、ディスコベースライン、サイドチェイン感のあるエレピ和音、フィルタードストリングスとブレイクのピアノ感。",
    descriptionEn:
      "Swung 16th hi-hats, groovy disco octave bassline, sidechain-shaped electric piano chords, filtered string swell, and breakdown piano voicings.",
    timeSignature: "4/4",
    beatsPerBar: 4,
    bpmRange: [120, 125],
    defaultBpm: 122,
    swingPercent: 57,
    preferredCamelotKeys: ["8A", "9A", "7A", "10B"],
    defaultKey: "A minor",
    chordProgressionDegrees: [
      { roman: "Im9", rootSemitones: 0, intervals: [0, 3, 7, 10, 14] },
      { roman: "IV9", rootSemitones: 5, intervals: [0, 4, 7, 10, 14] },
      { roman: "bVIImaj7", rootSemitones: 10, intervals: [0, 4, 7, 11] },
      { roman: "V9", rootSemitones: 7, intervals: [0, 4, 7, 10, 14] },
    ],
    drumPattern: {
      stepsPerBar: 16,
      kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0.35, 0],
      snareRim: [0, 0, 0, 0, 0.9, 0, 0, 0, 0, 0, 0, 0, 0.92, 0, 0, 0],
      hatShaker: [0.35, 0.45, 0.92, 0.38, 0.38, 0.48, 0.94, 0.4, 0.35, 0.45, 0.92, 0.38, 0.4, 0.5, 0.96, 0.46],
      accentPerc: [0, 0, 0, 0.3, 0, 0, 0.45, 0, 0, 0.32, 0, 0, 0, 0, 0.55, 0.35],
    },
    sectionPlan: {
      intro: {
        labelJa: "イントロ",
        labelEn: "Intro",
        barWeight: 1,
        filterCutoffStartHz: 920,
        filterCutoffEndHz: 2400,
        hpfCutoffHz: 210,
        energyGain: 0.56,
        kickEnabled: false,
        sidechainDepth: 0.25,
        padGain: 0.74,
        leadDensity: 0.25,
      },
      groove: {
        labelJa: "グルーヴ",
        labelEn: "Groove",
        barWeight: 2,
        filterCutoffStartHz: 4200,
        filterCutoffEndHz: 6600,
        hpfCutoffHz: 35,
        energyGain: 0.87,
        kickEnabled: true,
        sidechainDepth: 0.65,
        padGain: 0.8,
        leadDensity: 0.58,
      },
      break: {
        labelJa: "ブレイク",
        labelEn: "Break",
        barWeight: 1,
        filterCutoffStartHz: 1200,
        filterCutoffEndHz: 2250,
        hpfCutoffHz: 280,
        energyGain: 0.52,
        kickEnabled: false,
        sidechainDepth: 0.05,
        padGain: 0.92,
        leadDensity: 0.72,
      },
      build: {
        labelJa: "ビルド",
        labelEn: "Build",
        barWeight: 1,
        filterCutoffStartHz: 1100,
        filterCutoffEndHz: 9200,
        hpfCutoffHz: 145,
        energyGain: 0.82,
        kickEnabled: true,
        sidechainDepth: 0.72,
        padGain: 0.88,
        leadDensity: 0.78,
      },
      drop: {
        labelJa: "ドロップ",
        labelEn: "Drop",
        barWeight: 2,
        filterCutoffStartHz: 8500,
        filterCutoffEndHz: 14800,
        hpfCutoffHz: 30,
        energyGain: 1.0,
        kickEnabled: true,
        sidechainDepth: 0.78,
        padGain: 0.94,
        leadDensity: 0.9,
      },
      outro: {
        labelJa: "アウトロ",
        labelEn: "Outro",
        barWeight: 1,
        filterCutoffStartHz: 3400,
        filterCutoffEndHz: 950,
        hpfCutoffHz: 160,
        energyGain: 0.54,
        kickEnabled: false,
        sidechainDepth: 0.2,
        padGain: 0.68,
        leadDensity: 0.25,
      },
    },
    instrumentRoles: {
      lowPulse: "disco-kick",
      percAccent: "layered-clap",
      topPerc: "disco-open-hat",
      bassStyle: "disco-octave",
      compStyle: "epiano-sidechain",
      melodicRole: "string-swell-piano",
      summaryJa: "スウィング16分ハット / ディスコベース / サイドチェインE-Piano / 弦スウェル",
      summaryEn: "Swung 16th hats / disco bassline / sidechain e-piano / string swell",
    },
    generationPromptTemplate:
      "warm jazz nu-disco instrumental loop, swung sixteenth hi-hats, groovy octave bassline, sidechain-shaped electric piano extended chords, filtered string swell, crisp clap on two and four, breakdown piano feel, seamless mixable club groove",
    rightsStatus: RIGHTS_STATUS_ORIGINAL,
    usesCopyrightedSamplesOrMelodies: false,
    officialEndorsement: false,
  },
  {
    presetId: "filtered-french-touch",
    labelJa: "フィルタード・フレンチタッチ",
    labelEn: "Filtered French-Touch",
    family: "club-house",
    familyLabelJa: "クラブハウス・ラウンジ",
    familyLabelEn: "Club House & Lounge",
    descriptionJa:
      "パンチのあるキック／クラップに、共鳴ローパスフィルターのスウィープ、刻み和音リズム、緊張感のあるブレイクから開放的なドロップへ。",
    descriptionEn:
      "Punchy kick and tight clap, resonant low-pass sweep build, choppy chord rhythm, tension break, and euphoric open-filter drop.",
    timeSignature: "4/4",
    beatsPerBar: 4,
    bpmRange: [123, 128],
    defaultBpm: 125,
    swingPercent: 55,
    preferredCamelotKeys: ["7A", "8A", "5A", "6A"],
    defaultKey: "D minor",
    chordProgressionDegrees: [
      { roman: "Im7", rootSemitones: 0, intervals: [0, 3, 7, 10] },
      { roman: "bVImaj7", rootSemitones: 8, intervals: [0, 4, 7, 11] },
      { roman: "bVIImaj9", rootSemitones: 10, intervals: [0, 4, 7, 11, 14] },
      { roman: "IVm7", rootSemitones: 5, intervals: [0, 3, 7, 10] },
    ],
    drumPattern: {
      stepsPerBar: 16,
      kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
      snareRim: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      hatShaker: [0.3, 0.25, 0.95, 0.3, 0.32, 0.28, 0.96, 0.32, 0.3, 0.25, 0.95, 0.3, 0.34, 0.3, 1, 0.42],
      accentPerc: [0, 0, 0.45, 0, 0, 0, 0.52, 0, 0, 0, 0.48, 0, 0, 0, 0.65, 0.38],
    },
    sectionPlan: {
      intro: {
        labelJa: "イントロ",
        labelEn: "Intro",
        barWeight: 1,
        filterCutoffStartHz: 850,
        filterCutoffEndHz: 2200,
        hpfCutoffHz: 240,
        energyGain: 0.58,
        kickEnabled: false,
        sidechainDepth: 0.35,
        padGain: 0.72,
        leadDensity: 0.22,
      },
      groove: {
        labelJa: "グルーヴ",
        labelEn: "Groove",
        barWeight: 2,
        filterCutoffStartHz: 4200,
        filterCutoffEndHz: 6500,
        hpfCutoffHz: 35,
        energyGain: 0.88,
        kickEnabled: true,
        sidechainDepth: 0.82,
        padGain: 0.82,
        leadDensity: 0.64,
      },
      break: {
        labelJa: "ブレイク",
        labelEn: "Break",
        barWeight: 1,
        filterCutoffStartHz: 980,
        filterCutoffEndHz: 1950,
        hpfCutoffHz: 340,
        energyGain: 0.48,
        kickEnabled: false,
        sidechainDepth: 0.1,
        padGain: 0.96,
        leadDensity: 0.46,
      },
      build: {
        labelJa: "ビルド",
        labelEn: "Build",
        barWeight: 1,
        filterCutoffStartHz: 950,
        filterCutoffEndHz: 10200,
        hpfCutoffHz: 155,
        energyGain: 0.84,
        kickEnabled: true,
        sidechainDepth: 0.85,
        padGain: 0.88,
        leadDensity: 0.8,
      },
      drop: {
        labelJa: "ドロップ",
        labelEn: "Drop",
        barWeight: 2,
        filterCutoffStartHz: 9200,
        filterCutoffEndHz: 15600,
        hpfCutoffHz: 30,
        energyGain: 1.0,
        kickEnabled: true,
        sidechainDepth: 0.9,
        padGain: 0.96,
        leadDensity: 0.96,
      },
      outro: {
        labelJa: "アウトロ",
        labelEn: "Outro",
        barWeight: 1,
        filterCutoffStartHz: 3300,
        filterCutoffEndHz: 880,
        hpfCutoffHz: 185,
        energyGain: 0.52,
        kickEnabled: false,
        sidechainDepth: 0.3,
        padGain: 0.64,
        leadDensity: 0.2,
      },
    },
    instrumentRoles: {
      lowPulse: "punchy-kick",
      percAccent: "tight-clap",
      topPerc: "pumping-hat",
      bassStyle: "choppy-pump",
      compStyle: "choppy-filtered-chords",
      melodicRole: "euphoric-filter-lead",
      summaryJa: "パンチキック / 共鳴LPFスウィープ / チョッピー和音 / 強いサイドチェイン",
      summaryEn: "Punchy kick / resonant LPF sweep / choppy chords / pumping sidechain",
    },
    generationPromptTemplate:
      "filtered club house instrumental loop, punchy kick and tight clap, heavy pumping sidechain rhythm, choppy analog chord stabs, dramatic resonant low-pass filter sweep build into bright euphoric drop, crisp mixable dance groove",
    rightsStatus: RIGHTS_STATUS_ORIGINAL,
    usesCopyrightedSamplesOrMelodies: false,
    officialEndorsement: false,
  },
  {
    presetId: "deep-lounge-minimal",
    labelJa: "ディープ・ラウンジ",
    labelEn: "Deep Lounge Minimal",
    family: "club-house",
    familyLabelJa: "クラブハウス・ラウンジ",
    familyLabelEn: "Club House & Lounge",
    descriptionJa:
      "丸みのあるサブベース、余白を活かしたオーガニック打楽器、ダブディレイをかけた min9 スタブ、長いトランジションに適した滑らかなエンベロープ。",
    descriptionEn:
      "Muted sub bass, sparse organic percussion, dub-delayed min9 stabs, and smooth long-transition filter envelopes.",
    timeSignature: "4/4",
    beatsPerBar: 4,
    bpmRange: [118, 122],
    defaultBpm: 120,
    swingPercent: 54,
    preferredCamelotKeys: ["9A", "8A", "6A", "10A"],
    defaultKey: "E minor",
    chordProgressionDegrees: [
      { roman: "Im9", rootSemitones: 0, intervals: [0, 3, 7, 10, 14] },
      { roman: "IVm9", rootSemitones: 5, intervals: [0, 3, 7, 10, 14] },
      { roman: "bVImaj7", rootSemitones: 8, intervals: [0, 4, 7, 11] },
      { roman: "Vm7", rootSemitones: 7, intervals: [0, 3, 7, 10] },
    ],
    drumPattern: {
      stepsPerBar: 16,
      kick: [0.92, 0, 0, 0, 0.85, 0, 0, 0, 0.9, 0, 0, 0, 0.84, 0, 0, 0],
      snareRim: [0, 0, 0, 0.38, 0, 0, 0, 0, 0, 0, 0.42, 0, 0, 0, 0.35, 0],
      hatShaker: [0.22, 0, 0.52, 0.18, 0.25, 0, 0.56, 0.18, 0.22, 0, 0.52, 0.2, 0.26, 0, 0.58, 0.24],
      accentPerc: [0, 0, 0, 0, 0, 0.32, 0, 0, 0, 0, 0, 0.36, 0, 0, 0, 0],
    },
    sectionPlan: {
      intro: {
        labelJa: "イントロ",
        labelEn: "Intro",
        barWeight: 1,
        filterCutoffStartHz: 780,
        filterCutoffEndHz: 1850,
        hpfCutoffHz: 180,
        energyGain: 0.52,
        kickEnabled: false,
        sidechainDepth: 0.15,
        padGain: 0.78,
        leadDensity: 0.18,
      },
      groove: {
        labelJa: "グルーヴ",
        labelEn: "Groove",
        barWeight: 2,
        filterCutoffStartHz: 3400,
        filterCutoffEndHz: 5100,
        hpfCutoffHz: 35,
        energyGain: 0.84,
        kickEnabled: true,
        sidechainDepth: 0.38,
        padGain: 0.84,
        leadDensity: 0.36,
      },
      break: {
        labelJa: "ブレイク",
        labelEn: "Break",
        barWeight: 1,
        filterCutoffStartHz: 950,
        filterCutoffEndHz: 1650,
        hpfCutoffHz: 260,
        energyGain: 0.48,
        kickEnabled: false,
        sidechainDepth: 0.05,
        padGain: 0.94,
        leadDensity: 0.32,
      },
      build: {
        labelJa: "ビルド",
        labelEn: "Build",
        barWeight: 1,
        filterCutoffStartHz: 1000,
        filterCutoffEndHz: 6800,
        hpfCutoffHz: 140,
        energyGain: 0.78,
        kickEnabled: true,
        sidechainDepth: 0.42,
        padGain: 0.86,
        leadDensity: 0.52,
      },
      drop: {
        labelJa: "ドロップ",
        labelEn: "Drop",
        barWeight: 2,
        filterCutoffStartHz: 6400,
        filterCutoffEndHz: 10800,
        hpfCutoffHz: 30,
        energyGain: 0.98,
        kickEnabled: true,
        sidechainDepth: 0.48,
        padGain: 0.92,
        leadDensity: 0.64,
      },
      outro: {
        labelJa: "アウトロ",
        labelEn: "Outro",
        barWeight: 1,
        filterCutoffStartHz: 2800,
        filterCutoffEndHz: 820,
        hpfCutoffHz: 160,
        energyGain: 0.5,
        kickEnabled: false,
        sidechainDepth: 0.1,
        padGain: 0.7,
        leadDensity: 0.15,
      },
    },
    instrumentRoles: {
      lowPulse: "muted-sub-kick",
      percAccent: "organic-rim",
      topPerc: "minimal-shaker",
      bassStyle: "muted-sub",
      compStyle: "dub-min9-stabs",
      melodicRole: "ambient-dub-pad",
      summaryJa: "ミュートサブ / オーガニックリム / ダブディレイmin9 / 滑らかトランジション",
      summaryEn: "Muted sub bass / sparse organic perc / dub min9 stabs / smooth pad",
    },
    generationPromptTemplate:
      "deep minimal lounge instrumental texture, muted sub bass foundation, sparse organic rim and soft shaker percussion, dub-delayed minor ninth chord stabs, smooth atmospheric pad, long seamless DJ transition loop",
    rightsStatus: RIGHTS_STATUS_ORIGINAL,
    usesCopyrightedSamplesOrMelodies: false,
    officialEndorsement: false,
  },
] as const;

export const STYLE_PRESET_BY_ID: Readonly<Record<StylePresetId, StructuralStylePreset>> = {
  "chamber-acoustic-waltz": STYLE_PRESETS[0],
  "acoustic-choro-groove": STYLE_PRESETS[1],
  "bossa-house-sparkle": STYLE_PRESETS[2],
  "jazz-nu-disco-glide": STYLE_PRESETS[3],
  "filtered-french-touch": STYLE_PRESETS[4],
  "deep-lounge-minimal": STYLE_PRESETS[5],
};

export function isStylePresetId(value: unknown): value is StylePresetId {
  return typeof value === "string" && (STYLE_PRESET_IDS as readonly string[]).includes(value);
}

export function isSectionId(value: unknown): value is SectionId {
  return typeof value === "string" && (SECTION_IDS as readonly string[]).includes(value);
}

export function getStylePreset(id: StylePresetId): StructuralStylePreset {
  return STYLE_PRESET_BY_ID[id];
}
