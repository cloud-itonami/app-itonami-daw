/**
 * Pure, portable acoustic feature aggregation, Camelot harmonic compatibility,
 * transition detection, Green-Cross-safe generation proposal planning, and
 * 2-deck DJ crossfade math for KAMI DJ (AWAI-5008 / AWAI-5012).
 *
 * Parity mirror of src/main/kami/app_daw/listen.cljk. Zero I/O, zero browser
 * globals; raw audio never leaves the host (rawAudioBytesSent === 0).
 */

import {
  hasForbiddenCopyrightTerm,
  RIGHTS_STATUS_ORIGINAL,
  type RightsStatus,
  type SectionId,
  type StylePresetId,
} from "@kami-daw/osdk-presets";

export type EgressMode = "egress-off" | "loopback-bridge";
export type EpistemicStatus = "hypothesis" | "unmeasured";
export type SourceMode = "room-loop" | "microphone" | "audio-file";
export type TransitionSeverity = "none" | "moderate" | "major";
export type TransitionReason =
  | "energy-rise"
  | "energy-drop"
  | "brightness-rise"
  | "brightness-drop";

export const DEFAULT_MODEL = "musicgen-small";
export const MIN_DURATION_SEC = 4;
export const MAX_DURATION_SEC = 30;
export const DEFAULT_DURATION_SEC = 8;
export const MAX_PROMPT_LENGTH = 280;
export const MIN_PLAYBACK_RATE = 0.75;
export const MAX_PLAYBACK_RATE = 1.35;
export const MIN_BPM = 60.0;
export const MAX_BPM = 190.0;
export const BPM_CONFIDENCE_THRESHOLD = 0.45;
export const KEY_CONFIDENCE_THRESHOLD = 0.25;
export const RESERVED_YATAVERSE_PORT = 8788;
export const DBFS_FLOOR = -96.0;
export const SILENCE_DBFS = -60.0;

export const PITCH_CLASSES = [
  "C",
  "C#",
  "D",
  "D#",
  "E",
  "F",
  "F#",
  "G",
  "G#",
  "A",
  "A#",
  "B",
] as const;

export const MAJOR_PROFILE = [
  6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88,
] as const;

export const MINOR_PROFILE = [
  6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17,
] as const;

export const DEFAULT_NEUTRAL_PROMPT =
  "warm atmospheric instrumental texture, seamless complementary DJ transition stem, clean mixable loop";

export const STYLE_CHIPS = [
  { label: "+ Ambient", phrase: "warm ambient atmospheric pad" },
  { label: "+ Deep Sub", phrase: "deep rounded sub-bass foundation" },
  { label: "+ Minimal Perc", phrase: "minimal crisp percussion pocket" },
  { label: "+ Warm Pad", phrase: "lush warm analog chord pad" },
] as const;

export interface CamelotEntry {
  readonly code: string;
  readonly number: number; // 1..12
  readonly letter: "A" | "B";
  readonly keyLabel: string; // e.g. "D minor"
  readonly shortLabel: string; // e.g. "D min"
  readonly root: string;
  readonly mode: "major" | "minor";
}

export const CAMELOT_WHEEL: readonly CamelotEntry[] = [
  { code: "1A", number: 1, letter: "A", keyLabel: "G# minor", shortLabel: "G# min", root: "G#", mode: "minor" },
  { code: "2A", number: 2, letter: "A", keyLabel: "D# minor", shortLabel: "D# min", root: "D#", mode: "minor" },
  { code: "3A", number: 3, letter: "A", keyLabel: "A# minor", shortLabel: "A# min", root: "A#", mode: "minor" },
  { code: "4A", number: 4, letter: "A", keyLabel: "F minor", shortLabel: "F min", root: "F", mode: "minor" },
  { code: "5A", number: 5, letter: "A", keyLabel: "C minor", shortLabel: "C min", root: "C", mode: "minor" },
  { code: "6A", number: 6, letter: "A", keyLabel: "G minor", shortLabel: "G min", root: "G", mode: "minor" },
  { code: "7A", number: 7, letter: "A", keyLabel: "D minor", shortLabel: "D min", root: "D", mode: "minor" },
  { code: "8A", number: 8, letter: "A", keyLabel: "A minor", shortLabel: "A min", root: "A", mode: "minor" },
  { code: "9A", number: 9, letter: "A", keyLabel: "E minor", shortLabel: "E min", root: "E", mode: "minor" },
  { code: "10A", number: 10, letter: "A", keyLabel: "B minor", shortLabel: "B min", root: "B", mode: "minor" },
  { code: "11A", number: 11, letter: "A", keyLabel: "F# minor", shortLabel: "F# min", root: "F#", mode: "minor" },
  { code: "12A", number: 12, letter: "A", keyLabel: "C# minor", shortLabel: "C# min", root: "C#", mode: "minor" },
  { code: "1B", number: 1, letter: "B", keyLabel: "B major", shortLabel: "B maj", root: "B", mode: "major" },
  { code: "2B", number: 2, letter: "B", keyLabel: "F# major", shortLabel: "F# maj", root: "F#", mode: "major" },
  { code: "3B", number: 3, letter: "B", keyLabel: "C# major", shortLabel: "C# maj", root: "C#", mode: "major" },
  { code: "4B", number: 4, letter: "B", keyLabel: "G# major", shortLabel: "G# maj", root: "G#", mode: "major" },
  { code: "5B", number: 5, letter: "B", keyLabel: "D# major", shortLabel: "D# maj", root: "D#", mode: "major" },
  { code: "6B", number: 6, letter: "B", keyLabel: "A# major", shortLabel: "A# maj", root: "A#", mode: "major" },
  { code: "7B", number: 7, letter: "B", keyLabel: "F major", shortLabel: "F maj", root: "F", mode: "major" },
  { code: "8B", number: 8, letter: "B", keyLabel: "C major", shortLabel: "C maj", root: "C", mode: "major" },
  { code: "9B", number: 9, letter: "B", keyLabel: "G major", shortLabel: "G maj", root: "G", mode: "major" },
  { code: "10B", number: 10, letter: "B", keyLabel: "D major", shortLabel: "D maj", root: "D", mode: "major" },
  { code: "11B", number: 11, letter: "B", keyLabel: "A major", shortLabel: "A maj", root: "A", mode: "major" },
  { code: "12B", number: 12, letter: "B", keyLabel: "E major", shortLabel: "E maj", root: "E", mode: "major" },
];

const KEY_TO_CAMELOT = new Map<string, CamelotEntry>(
  CAMELOT_WHEEL.map((entry) => [entry.keyLabel.toLowerCase(), entry]),
);

const CODE_TO_CAMELOT = new Map<string, CamelotEntry>(
  CAMELOT_WHEEL.map((entry) => [entry.code, entry]),
);

export function keyToCamelot(keyLabel: string | null | undefined): CamelotEntry | null {
  if (!keyLabel) return null;
  return KEY_TO_CAMELOT.get(keyLabel.trim().toLowerCase()) ?? null;
}

export function camelotByCode(code: string | null | undefined): CamelotEntry | null {
  if (!code) return null;
  return CODE_TO_CAMELOT.get(code.trim().toUpperCase()) ?? null;
}

export function compatibleCamelotCodes(code: string | null | undefined): string[] {
  const entry = camelotByCode(code);
  if (!entry) return [];
  const prev = entry.number === 1 ? 12 : entry.number - 1;
  const next = entry.number === 12 ? 1 : entry.number + 1;
  const rel = entry.letter === "A" ? "B" : "A";
  return [entry.code, `${prev}${entry.letter}`, `${next}${entry.letter}`, `${entry.number}${rel}`];
}

export type HarmonicRelation = "same" | "adjacent" | "relative" | "energy-jump" | "unknown";

export function camelotCompatibility(
  a: string | null | undefined,
  b: string | null | undefined,
): HarmonicRelation {
  const ea = keyToCamelot(a) ?? camelotByCode(a);
  const eb = keyToCamelot(b) ?? camelotByCode(b);
  if (!ea || !eb) return "unknown";
  if (ea.code === eb.code) return "same";
  if (ea.number === eb.number && ea.letter !== eb.letter) return "relative";
  const diff = Math.abs(ea.number - eb.number);
  const circular = Math.min(diff, 12 - diff);
  if (ea.letter === eb.letter && circular === 1) return "adjacent";
  return "energy-jump";
}

function clamp(x: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, x));
}

function round1(x: number): number {
  return Math.round(x * 10) / 10;
}

function round3(x: number): number {
  return Math.round(x * 1000) / 1000;
}

export interface SpectralFeatures {
  readonly spectralCentroidHz: number;
  readonly bandLow: number;
  readonly bandMid: number;
  readonly bandHigh: number;
  readonly chroma: readonly number[];
  readonly spectrum32: readonly number[];
}

export interface KeyEstimate {
  readonly label: string | null;
  readonly root: string | null;
  readonly mode: "major" | "minor" | null;
  readonly confidence: number;
  readonly epistemicStatus: EpistemicStatus;
}

export interface BpmEstimate {
  readonly value: number | null;
  readonly confidence: number;
  readonly epistemicStatus: EpistemicStatus;
}

export interface FeatureSnapshot {
  readonly rmsLinear: number;
  readonly rmsDbfs: number;
  readonly spectralCentroidHz: number;
  readonly bands: {
    readonly low: number;
    readonly mid: number;
    readonly high: number;
  };
  readonly onsetDensity: number;
  readonly bpm: number | null;
  readonly bpmConfidence: number;
  readonly bpmStatus: EpistemicStatus;
  readonly key: string | null;
  readonly keyConfidence: number;
  readonly keyStatus: EpistemicStatus;
  readonly chroma: readonly number[];
  readonly spectrum32: readonly number[];
  readonly sourceMode: SourceMode;
  readonly observedAt: string;
  readonly rawAudioBytesSent: 0;
}

export interface TransitionAlert {
  readonly detected: boolean;
  readonly reasons: readonly TransitionReason[];
  readonly rmsDeltaDb: number;
  readonly centroidDeltaHz: number;
  readonly severity: TransitionSeverity;
}

export interface GenerationProposalModel {
  readonly id: string;
  readonly bpm: number | null;
  readonly bpmStatus: EpistemicStatus;
  readonly key: string | null;
  readonly keyStatus: EpistemicStatus;
  readonly energy: number;
  readonly stylePrompt: string;
  readonly durationSec: number;
  readonly seed: number;
  readonly model: string;
  readonly epistemicStatus: "hypothesis";
  readonly egressMode: EgressMode;
  readonly rawAudioBytesSent: 0;
  readonly stylePresetId?: StylePresetId;
  readonly section?: SectionId;
  readonly timeSignature?: "3/4" | "4/4";
  readonly swingPercent?: number;
  readonly bars?: 4 | 8 | 16;
  readonly targetDeck?: "A" | "B";
  readonly rightsStatus: RightsStatus;
  readonly usesCopyrightedSamplesOrMelodies: false;
  readonly officialEndorsement: false;
}

export interface DeckTransitionPlanModel {
  readonly playbackRate: number;
  readonly crossfadeSec: number;
  readonly crossfadeCurve: "equal-power";
  readonly filterCutoffHz: number;
  readonly loopBars: number;
  readonly epistemicStatus: "hypothesis";
  readonly rawAudioBytesSent: 0;
}

export function rmsLinear(samples: ArrayLike<number>): number {
  const n = samples.length;
  if (n === 0) return 0;
  let sumSq = 0;
  for (let i = 0; i < n; i++) {
    const v = Number(samples[i]);
    if (Number.isFinite(v)) sumSq += v * v;
  }
  return Math.sqrt(sumSq / n);
}

export function rmsToDbfs(rms: number): number {
  if (Number.isFinite(rms) && rms > 0) {
    return Math.max(DBFS_FLOOR, 20.0 * Math.log10(rms));
  }
  return DBFS_FLOOR;
}

function rotateProfile(profile: readonly number[], shift: number): number[] {
  const n = profile.length;
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    out[i] = profile[(i - shift + n) % n];
  }
  return out;
}

function pearsonCorrelation(xs: readonly number[], ys: readonly number[]): number {
  const n = xs.length;
  if (n === 0 || n !== ys.length) return 0;
  let sx = 0;
  let sy = 0;
  for (let i = 0; i < n; i++) {
    sx += xs[i];
    sy += ys[i];
  }
  const mx = sx / n;
  const my = sy / n;
  let num = 0;
  let dx = 0;
  let dy = 0;
  for (let i = 0; i < n; i++) {
    const ex = xs[i] - mx;
    const ey = ys[i] - my;
    num += ex * ey;
    dx += ex * ex;
    dy += ey * ey;
  }
  const den = Math.sqrt(dx * dy);
  return den > 0 ? num / den : 0;
}

export function spectralFeatures(
  magnitudes: ArrayLike<number>,
  sampleRate: number,
  fftSize: number,
): SpectralFeatures {
  const bins = magnitudes.length;
  const sr = Number.isFinite(sampleRate) && sampleRate > 0 ? sampleRate : 44100;
  const nfft = Number.isFinite(fftSize) && fftSize > 0 ? fftSize : 2 * Math.max(1, bins);
  const binHz = sr / nfft;
  const zeroChroma = new Array<number>(12).fill(0);
  const zeroSpec = new Array<number>(32).fill(0);

  if (bins === 0) {
    return {
      spectralCentroidHz: 0,
      bandLow: 0,
      bandMid: 0,
      bandHigh: 0,
      chroma: zeroChroma,
      spectrum32: zeroSpec,
    };
  }

  let magSum = 0;
  let weightedSum = 0;
  let low = 0;
  let mid = 0;
  let high = 0;
  const chroma = new Array<number>(12).fill(0);
  const specSums = new Array<number>(32).fill(0);
  const specCounts = new Array<number>(32).fill(0);
  const minLogF = Math.log2(35);
  const maxLogF = Math.log2(Math.min(18000, sr * 0.48));
  const spanLogF = Math.max(1, maxLogF - minLogF);

  for (let i = 0; i < bins; i++) {
    const raw = Number(magnitudes[i]);
    const mag = Number.isFinite(raw) && raw > 0 ? raw : 0;
    const freq = i * binHz;
    const energy = mag * mag;

    magSum += mag;
    weightedSum += freq * mag;
    if (freq >= 20 && freq < 250) low += energy;
    else if (freq >= 250 && freq < 2000) mid += energy;
    else if (freq >= 2000) high += energy;

    if (mag > 0 && freq >= 65 && freq <= 2093) {
      const midi = Math.round(69 + 12 * Math.log2(freq / 440));
      const pc = ((midi % 12) + 12) % 12;
      chroma[pc] += energy;
    }

    if (freq >= 35 && freq <= sr * 0.48) {
      const norm = (Math.log2(freq) - minLogF) / spanLogF;
      const bucket = Math.min(31, Math.max(0, Math.floor(norm * 32)));
      specSums[bucket] += mag;
      specCounts[bucket] += 1;
    }
  }

  const bandTotal = low + mid + high;
  const chromaTotal = chroma.reduce((a, b) => a + b, 0);
  const centroid = magSum > 0 ? weightedSum / magSum : 0;

  let specPeak = 0;
  const specRaw = specSums.map((s, idx) => {
    const v = specCounts[idx] > 0 ? s / specCounts[idx] : 0;
    if (v > specPeak) specPeak = v;
    return v;
  });
  const specNormScale = Math.max(specPeak, 0.015);
  const spectrum32 = specRaw.map((v) => round3(clamp(v / specNormScale, 0, 1)));

  return {
    spectralCentroidHz: round1(centroid),
    bandLow: bandTotal > 0 ? round3(low / bandTotal) : 0,
    bandMid: bandTotal > 0 ? round3(mid / bandTotal) : 0,
    bandHigh: bandTotal > 0 ? round3(high / bandTotal) : 0,
    chroma: chromaTotal > 0 ? chroma.map((c) => round3(c / chromaTotal)) : zeroChroma,
    spectrum32,
  };
}

export function estimateKey(chroma: readonly number[]): KeyEstimate {
  const vec12 = new Array<number>(12).fill(0);
  for (let i = 0; i < 12; i++) {
    const v = Number(chroma[i] ?? 0);
    vec12[i] = Number.isFinite(v) && v > 0 ? v : 0;
  }
  const total = vec12.reduce((a, b) => a + b, 0);
  if (total <= 0) {
    return {
      label: null,
      root: null,
      mode: null,
      confidence: 0,
      epistemicStatus: "unmeasured",
    };
  }

  let bestScore = -Infinity;
  let bestRoot: string = PITCH_CLASSES[0];
  let bestMode: "major" | "minor" = "major";

  for (let shift = 0; shift < 12; shift++) {
    const majScore = pearsonCorrelation(vec12, rotateProfile(MAJOR_PROFILE, shift));
    if (majScore > bestScore) {
      bestScore = majScore;
      bestRoot = PITCH_CLASSES[shift];
      bestMode = "major";
    }
    const minScore = pearsonCorrelation(vec12, rotateProfile(MINOR_PROFILE, shift));
    if (minScore > bestScore) {
      bestScore = minScore;
      bestRoot = PITCH_CLASSES[shift];
      bestMode = "minor";
    }
  }

  const conf = round3(clamp(bestScore, 0, 1));
  if (conf < KEY_CONFIDENCE_THRESHOLD) {
    return {
      label: null,
      root: null,
      mode: null,
      confidence: conf,
      epistemicStatus: "unmeasured",
    };
  }
  return {
    label: `${bestRoot} ${bestMode}`,
    root: bestRoot,
    mode: bestMode,
    confidence: conf,
    epistemicStatus: "hypothesis",
  };
}

function foldBpm(bpm: number): number | null {
  let b = bpm;
  let steps = 0;
  while (steps < 8) {
    if (!Number.isFinite(b) || b <= 0) return null;
    if (b < 70) {
      b *= 2;
      steps++;
    } else if (b > 175) {
      b /= 2;
      steps++;
    } else {
      return b;
    }
  }
  return null;
}

export function estimateBpm(onsetTimesSec: readonly number[]): BpmEstimate {
  const times = onsetTimesSec
    .filter((t) => Number.isFinite(t) && t >= 0)
    .slice()
    .sort((a, b) => a - b);

  if (times.length < 4) {
    return { value: null, confidence: 0, epistemicStatus: "unmeasured" };
  }

  const bpms: number[] = [];
  for (let i = 0; i < times.length; i++) {
    for (const hop of [1, 2]) {
      const j = i + hop;
      if (j < times.length) {
        const dt = times[j] - times[i];
        if (dt >= 0.18 && dt <= 2.5) {
          const folded = foldBpm(60 / dt);
          if (folded !== null) bpms.push(folded);
        }
      }
    }
  }

  if (bpms.length < 3) {
    return { value: null, confidence: 0, epistemicStatus: "unmeasured" };
  }

  let bestMembers: number[] = [];
  for (const center of bpms) {
    const members = bpms.filter((b) => Math.abs(b - center) <= 2.5);
    if (members.length > bestMembers.length) {
      bestMembers = members;
    }
  }

  const support = bestMembers.length / bpms.length;
  const mean = bestMembers.reduce((a, b) => a + b, 0) / bestMembers.length;
  const avgDev =
    bestMembers.reduce((acc, b) => acc + Math.abs(b - mean), 0) / bestMembers.length;
  const tightness = clamp(1 - avgDev / 5, 0, 1);
  const conf = round3(clamp(support * tightness, 0, 1));
  const rounded = round1(mean);

  if (conf < BPM_CONFIDENCE_THRESHOLD || rounded < MIN_BPM || rounded > MAX_BPM) {
    return { value: null, confidence: conf, epistemicStatus: "unmeasured" };
  }
  return { value: rounded, confidence: conf, epistemicStatus: "hypothesis" };
}

export function onsetDensity(onsetTimesSec: readonly number[], windowSec: number): number {
  if (!Number.isFinite(windowSec) || windowSec <= 0) return 0;
  return round3(onsetTimesSec.length / windowSec);
}

export interface BuildFeatureSnapshotInput {
  readonly rmsLinear?: number;
  readonly spectralCentroidHz?: number;
  readonly bandLow?: number;
  readonly bandMid?: number;
  readonly bandHigh?: number;
  readonly chroma?: readonly number[];
  readonly spectrum32?: readonly number[];
  readonly onsetTimesSec?: readonly number[];
  readonly windowSec?: number;
  readonly sourceMode?: SourceMode;
  readonly observedAt?: string;
}

export function buildFeatureSnapshot(input: BuildFeatureSnapshotInput): FeatureSnapshot {
  const lin = round3(clamp(Number(input.rmsLinear ?? 0), 0, 1));
  const dbfs = round1(rmsToDbfs(lin));
  const chroma = new Array<number>(12).fill(0);
  if (input.chroma) {
    for (let i = 0; i < Math.min(12, input.chroma.length); i++) {
      chroma[i] = Number(input.chroma[i] ?? 0);
    }
  }
  const spectrum32 = new Array<number>(32).fill(0);
  if (input.spectrum32) {
    for (let i = 0; i < Math.min(32, input.spectrum32.length); i++) {
      spectrum32[i] = round3(clamp(Number(input.spectrum32[i] ?? 0), 0, 1));
    }
  }
  const onsets = input.onsetTimesSec ?? [];
  const bpmEst = estimateBpm(onsets);
  const keyEst = estimateKey(chroma);
  const density = onsetDensity(onsets, input.windowSec ?? 8.0);

  return {
    rmsLinear: lin,
    rmsDbfs: dbfs,
    spectralCentroidHz: round1(Math.max(0, Number(input.spectralCentroidHz ?? 0))),
    bands: {
      low: round3(clamp(Number(input.bandLow ?? 0), 0, 1)),
      mid: round3(clamp(Number(input.bandMid ?? 0), 0, 1)),
      high: round3(clamp(Number(input.bandHigh ?? 0), 0, 1)),
    },
    onsetDensity: density,
    bpm: bpmEst.value,
    bpmConfidence: bpmEst.confidence,
    bpmStatus: bpmEst.epistemicStatus,
    key: keyEst.label,
    keyConfidence: keyEst.confidence,
    keyStatus: keyEst.epistemicStatus,
    chroma,
    spectrum32,
    sourceMode: input.sourceMode ?? "room-loop",
    observedAt: input.observedAt ?? new Date().toISOString(),
    rawAudioBytesSent: 0,
  };
}

export function detectTransition(
  prev: FeatureSnapshot | null,
  curr: FeatureSnapshot | null,
  opts: {
    readonly rmsDbThreshold?: number;
    readonly centroidRatioThreshold?: number;
    readonly centroidMinHz?: number;
  } = {},
): TransitionAlert {
  if (!prev || !curr) {
    return {
      detected: false,
      reasons: [],
      rmsDeltaDb: 0,
      centroidDeltaHz: 0,
      severity: "none",
    };
  }
  const rmsDbThreshold = opts.rmsDbThreshold ?? 6.0;
  const centroidRatioThreshold = opts.centroidRatioThreshold ?? 0.35;
  const centroidMinHz = opts.centroidMinHz ?? 250.0;

  const bothSilent = prev.rmsDbfs <= SILENCE_DBFS && curr.rmsDbfs <= SILENCE_DBFS;
  const rmsDelta = round1(curr.rmsDbfs - prev.rmsDbfs);
  const centroidDelta = round1(curr.spectralCentroidHz - prev.spectralCentroidHz);
  const centroidRatio = Math.abs(centroidDelta) / Math.max(prev.spectralCentroidHz, 1);

  const reasons: TransitionReason[] = [];
  if (!bothSilent && Math.abs(rmsDelta) >= rmsDbThreshold) {
    reasons.push(rmsDelta > 0 ? "energy-rise" : "energy-drop");
  }
  if (
    !bothSilent &&
    Math.abs(centroidDelta) >= centroidMinHz &&
    centroidRatio >= centroidRatioThreshold
  ) {
    reasons.push(centroidDelta > 0 ? "brightness-rise" : "brightness-drop");
  }

  const detected = reasons.length > 0;
  let severity: TransitionSeverity = "none";
  if (detected) {
    if (
      reasons.length >= 2 ||
      Math.abs(rmsDelta) >= rmsDbThreshold * 2 ||
      centroidRatio >= centroidRatioThreshold * 2
    ) {
      severity = "major";
    } else {
      severity = "moderate";
    }
  }

  return {
    detected,
    reasons,
    rmsDeltaDb: rmsDelta,
    centroidDeltaHz: centroidDelta,
    severity,
  };
}

export function clampDurationSec(sec: number): number {
  const v = Number.isFinite(sec) ? sec : DEFAULT_DURATION_SEC;
  return Math.round(clamp(v, MIN_DURATION_SEC, MAX_DURATION_SEC));
}

export function deterministicSeed(snapshot: FeatureSnapshot): number {
  const rmsQ = Math.round(20 * snapshot.rmsLinear);
  const centroidQ = Math.round(snapshot.spectralCentroidHz / 100);
  const onsetQ = Math.round(4 * snapshot.onsetDensity);
  const bpmQ = snapshot.bpm !== null ? String(Math.round(snapshot.bpm)) : "unmeasured";
  const keyQ = snapshot.key ?? "unmeasured";
  const sig = `${bpmQ}|${keyQ}|${rmsQ}|${centroidQ}|${onsetQ}`;
  let h = 5381;
  for (const ch of sig) {
    const cp = ch.codePointAt(0) ?? 0;
    h = (h * 33 + cp) % 2147483646;
  }
  return h + 1;
}

const SECRET_PATTERNS: readonly RegExp[] = [
  /\bsk-[A-Za-z0-9_-]{16,}\b/,
  /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9_]{20,}\b/,
  /\bgithub_pat_[A-Za-z0-9_]{20,}\b/,
  /\blin_api_[A-Za-z0-9_]{16,}\b/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /-----BEGIN (?:RSA |EC |ED25519 |OPENSSH )?PRIVATE KEY-----/,
];

export function containsSecret(text: string): boolean {
  return SECRET_PATTERNS.some((re) => re.test(text));
}

export function containsImpersonationCue(text: string): boolean {
  const s = text.toLowerCase();
  return (
    s.includes("in the style of") ||
    s.includes("sounds like") ||
    s.includes("sound like") ||
    s.includes("impersonat") ||
    s.includes("voice of") ||
    /\bstyle of [a-z0-9]/.test(s)
  );
}

export function sanitizeStylePrompt(text: string): string {
  let cleaned = "";
  for (const ch of text) {
    const cp = ch.codePointAt(0) ?? 32;
    cleaned += cp < 32 || cp === 127 ? " " : ch;
  }
  const collapsed = cleaned.replace(/\s+/g, " ").trim();
  if (!collapsed) return DEFAULT_NEUTRAL_PROMPT;
  if (containsImpersonationCue(collapsed)) return DEFAULT_NEUTRAL_PROMPT;
  if (hasForbiddenCopyrightTerm(collapsed)) return DEFAULT_NEUTRAL_PROMPT;
  if (containsSecret(collapsed)) return DEFAULT_NEUTRAL_PROMPT;
  if (collapsed.length > MAX_PROMPT_LENGTH) {
    return collapsed.slice(0, MAX_PROMPT_LENGTH).trim();
  }
  return collapsed;
}

export function buildStylePrompt(snapshot: FeatureSnapshot): string {
  const energyDesc =
    snapshot.rmsLinear < 0.08
      ? "gentle ambient"
      : snapshot.rmsLinear < 0.22
        ? "steady mid-energy"
        : "driving high-energy";
  const toneDesc =
    snapshot.spectralCentroidHz <= 0
      ? "balanced"
      : snapshot.spectralCentroidHz < 900
        ? "warm deep"
        : snapshot.spectralCentroidHz < 2400
          ? "clear atmospheric"
          : "crisp airy";
  const bandDesc =
    snapshot.bands.low >= 0.55
      ? "sub-bass foundation"
      : snapshot.bands.high >= 0.4
        ? "shimmering upper harmonics"
        : "rich midrange pad and pulse";
  const grooveDesc =
    snapshot.onsetDensity < 1.0
      ? "minimal percussion"
      : snapshot.onsetDensity < 3.0
        ? "relaxed rhythmic pocket"
        : "syncopated percussive groove";
  const tempoDesc =
    snapshot.bpm !== null ? `${round1(snapshot.bpm)} BPM` : "free-flowing unmeasured tempo";
  const keyDesc = snapshot.key ?? "harmonically open modal texture";

  return sanitizeStylePrompt(
    `${energyDesc}, ${toneDesc} ${bandDesc}, ${grooveDesc}, ${tempoDesc}, ${keyDesc}, seamless complementary DJ transition stem, instrumental, clean mixable loop`,
  );
}

export interface ProposeGenerationOptions {
  readonly durationSec?: number;
  readonly egressMode?: EgressMode;
  readonly model?: string;
  readonly seed?: number;
  readonly stylePrompt?: string;
  readonly proposalId?: string;
  readonly stylePresetId?: StylePresetId;
  readonly section?: SectionId;
  readonly timeSignature?: "3/4" | "4/4";
  readonly swingPercent?: number;
  readonly bars?: 4 | 8 | 16;
  readonly targetDeck?: "A" | "B";
}

export function proposeGeneration(
  snapshot: FeatureSnapshot,
  opts: ProposeGenerationOptions = {},
): GenerationProposalModel {
  const safeDuration = clampDurationSec(opts.durationSec ?? DEFAULT_DURATION_SEC);
  const safeEgress: EgressMode =
    opts.egressMode === "loopback-bridge" ? "loopback-bridge" : "egress-off";
  const safeModel =
    opts.model && opts.model.trim().length > 0 ? opts.model.trim() : DEFAULT_MODEL;
  const safeSeed =
    typeof opts.seed === "number" &&
    Number.isInteger(opts.seed) &&
    opts.seed >= 0 &&
    opts.seed <= 2147483647
      ? opts.seed
      : deterministicSeed(snapshot);
  const prompt = opts.stylePrompt
    ? sanitizeStylePrompt(opts.stylePrompt)
    : buildStylePrompt(snapshot);
  const energy = round3(clamp(2.5 * snapshot.rmsLinear, 0, 1));
  const id = opts.proposalId ?? `prop-${safeSeed}-${safeDuration}`;

  return {
    id,
    bpm: snapshot.bpm,
    bpmStatus: snapshot.bpm !== null ? "hypothesis" : "unmeasured",
    key: snapshot.key,
    keyStatus: snapshot.key !== null ? "hypothesis" : "unmeasured",
    energy,
    stylePrompt: prompt,
    durationSec: safeDuration,
    seed: safeSeed,
    model: safeModel,
    epistemicStatus: "hypothesis",
    egressMode: safeEgress,
    rawAudioBytesSent: 0,
    ...(opts.stylePresetId ? { stylePresetId: opts.stylePresetId } : {}),
    ...(opts.section ? { section: opts.section } : {}),
    ...(opts.timeSignature ? { timeSignature: opts.timeSignature } : {}),
    ...(opts.swingPercent !== undefined ? { swingPercent: opts.swingPercent } : {}),
    ...(opts.bars ? { bars: opts.bars } : {}),
    ...(opts.targetDeck ? { targetDeck: opts.targetDeck } : {}),
    rightsStatus: RIGHTS_STATUS_ORIGINAL,
    usesCopyrightedSamplesOrMelodies: false,
    officialEndorsement: false,
  };
}

export function equalPowerGains(position: number): { deckA: number; deckB: number } {
  const pos = clamp(Number.isFinite(position) ? position : 0, 0, 1);
  if (pos <= 0) return { deckA: 1.0, deckB: 0.0 };
  if (pos >= 1) return { deckA: 0.0, deckB: 1.0 };
  const angle = pos * (Math.PI / 2);
  return {
    deckA: Math.cos(angle),
    deckB: Math.sin(angle),
  };
}

export function bpmSyncRate(
  sourceBpm: number | null | undefined,
  targetBpm: number | null | undefined,
): number {
  if (
    typeof sourceBpm === "number" &&
    Number.isFinite(sourceBpm) &&
    sourceBpm > 0 &&
    typeof targetBpm === "number" &&
    Number.isFinite(targetBpm) &&
    targetBpm > 0
  ) {
    return round3(clamp(targetBpm / sourceBpm, MIN_PLAYBACK_RATE, MAX_PLAYBACK_RATE));
  }
  return 1.0;
}

export function filterNormToHz(norm: number): number {
  const n = clamp(norm, 0, 1);
  return Math.round(200 * Math.pow(18000 / 200, n));
}

export function planDeckTransition(
  snapshot: FeatureSnapshot,
  proposal: GenerationProposalModel,
  opts: {
    readonly crossfadeSec?: number;
    readonly filterCutoffHz?: number;
    readonly loopBars?: number;
  } = {},
): DeckTransitionPlanModel {
  return {
    playbackRate: bpmSyncRate(proposal.bpm, snapshot.bpm),
    crossfadeSec: round1(clamp(opts.crossfadeSec ?? 8.0, 2.0, 16.0)),
    crossfadeCurve: "equal-power",
    filterCutoffHz: round1(clamp(opts.filterCutoffHz ?? 18000, 120, 18000)),
    loopBars: Math.round(clamp(opts.loopBars ?? 4, 1, 16)),
    epistemicStatus: "hypothesis",
    rawAudioBytesSent: 0,
  };
}

export function validLoopbackBridgeUrl(url: string): boolean {
  const trimmed = url.trim();
  const match = /^http:\/\/(?:127\.0\.0\.1|localhost):([0-9]{1,5})(?:\/[^\s@#]*)?$/.exec(
    trimmed,
  );
  if (!match) return false;
  const port = Number.parseInt(match[1], 10);
  return port >= 1 && port <= 65535 && port !== RESERVED_YATAVERSE_PORT;
}
