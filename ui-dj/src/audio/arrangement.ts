/**
 * Pure, deterministic Full-Song Arranger, 5-Stem Renderer, Step-Pattern Override,
 * and Euclidean Fill helpers for KAMI DJ v2 (AWAI-5129).
 *
 * Delegates voice synthesis to proceduralSynth.ts so the signature timbre of all
 * 6 original structural presets is preserved verbatim (JUN-1837 compliant).
 * Zero DOM globals, zero Node builtins, zero network egress.
 */

import {
  getStylePreset,
  hasForbiddenCopyrightTerm,
  RIGHTS_STATUS_ORIGINAL,
  type RightsStatus,
  type SectionId,
  type StylePresetId,
} from "@kami-daw/osdk-presets";
import {
  applySvfSweep,
  clamp,
  extractStereoPeaks,
  midiToHz,
  mulberry32,
  panGains,
  parseKeyToMidi,
  renderBassNote,
  renderChordVoice,
  renderKick,
  renderPadOrMotif,
  renderPercAccent,
  renderTopPerc,
} from "./proceduralSynth";

export const STEM_IDS = ["kick", "perc", "bass", "chords", "lead"] as const;
export type StemId = (typeof STEM_IDS)[number];

export const STEM_META: Readonly<
  Record<StemId, { readonly label: string; readonly labelJa: string; readonly color: string }>
> = {
  kick: { label: "KICK", labelJa: "キック", color: "#38bdf8" },
  perc: { label: "PERC", labelJa: "打楽器", color: "#f59e0b" },
  bass: { label: "BASS", labelJa: "ベース", color: "#34d399" },
  chords: { label: "CHORDS", labelJa: "和音", color: "#a78bfa" },
  lead: { label: "PAD/LEAD", labelJa: "弦/リード", color: "#fb7185" },
};

export interface StemChannelState {
  readonly gain: number; // 0..1.25
  readonly muted: boolean;
  readonly solo: boolean;
}

export type StemMixStateMap = Readonly<Record<StemId, StemChannelState>>;

export const DEFAULT_STEM_MIX: StemMixStateMap = {
  kick: { gain: 1.0, muted: false, solo: false },
  perc: { gain: 0.92, muted: false, solo: false },
  bass: { gain: 0.95, muted: false, solo: false },
  chords: { gain: 0.9, muted: false, solo: false },
  lead: { gain: 0.88, muted: false, solo: false },
};

export type StepRowId = "kick" | "snareRim" | "hatShaker" | "accentPerc";

export const STEP_ROW_META: readonly {
  readonly id: StepRowId;
  readonly label: string;
  readonly color: string;
}[] = [
  { id: "kick", label: "KICK", color: "#38bdf8" },
  { id: "snareRim", label: "RIM", color: "#f59e0b" },
  { id: "hatShaker", label: "HAT", color: "#34d399" },
  { id: "accentPerc", label: "PERC", color: "#a78bfa" },
];

export interface StepPatternOverride {
  readonly stepsPerBar: 12 | 16;
  readonly kick: readonly number[];
  readonly snareRim: readonly number[];
  readonly hatShaker: readonly number[];
  readonly accentPerc: readonly number[];
}

export type SceneBars = 2 | 4 | 8;

export interface ArrangementScene {
  readonly id: string;
  readonly section: SectionId;
  readonly bars: SceneBars;
  readonly presetId: StylePresetId;
  readonly energy: number;
  readonly label?: string;
}

export type ArrangementTemplateId = "quick-24" | "full-40" | "chamber-arc-32" | "club-set-48";

export interface SongArrangement {
  readonly id: string;
  readonly name: string;
  readonly templateId?: ArrangementTemplateId;
  readonly bpm: number;
  readonly key: string;
  readonly swingPercent: number;
  readonly seed: number;
  readonly scenes: readonly ArrangementScene[];
  readonly stepOverride?: StepPatternOverride | null;
}

export interface SceneTimelineEntry {
  readonly sceneId: string;
  readonly index: number;
  readonly section: SectionId;
  readonly labelJa: string;
  readonly labelEn: string;
  readonly presetId: StylePresetId;
  readonly bars: SceneBars;
  readonly energy: number;
  readonly startBar: number; // 0-indexed
  readonly endBar: number; // exclusive
  readonly startSec: number;
  readonly endSec: number;
  readonly durationSec: number;
  readonly startFrame: number;
  readonly endFrame: number;
  readonly timeSignature: "3/4" | "4/4";
  readonly transitionHint: string;
  readonly isPresetSwitch: boolean;
}

export interface HotCuePoint {
  readonly slot: 1 | 2 | 3 | 4;
  readonly label: string;
  readonly section: SectionId;
  readonly sceneIndex: number;
  readonly timeSec: number;
  readonly startBar: number;
  readonly color: string;
}

export interface StemStereoBuffers {
  readonly left: Float32Array;
  readonly right: Float32Array;
  readonly rmsLinear: number;
}

export interface RenderedArrangement {
  readonly arrangementId: string;
  readonly name: string;
  readonly bpm: number;
  readonly key: string;
  readonly swingPercent: number;
  readonly seed: number;
  readonly totalBars: number;
  readonly sampleRate: number;
  readonly frameCount: number;
  readonly durationSec: number;
  readonly stems: Readonly<Record<StemId, StemStereoBuffers>>;
  readonly mixLeft: Float32Array;
  readonly mixRight: Float32Array;
  readonly peaks: readonly number[];
  readonly timeline: readonly SceneTimelineEntry[];
  readonly hotCues: readonly HotCuePoint[];
  readonly rmsByScene: readonly number[];
  readonly rmsLinear: number;
  readonly peakAbs: number;
  readonly renderMs: number;
  readonly generationPrompt: string;
  readonly rightsStatus: RightsStatus;
  readonly usesCopyrightedSamplesOrMelodies: false;
  readonly officialEndorsement: false;
}

const COMP_STEPS_BY_STYLE: Readonly<Record<string, readonly number[]>> = {
  "nylon-arpeggio": [0, 6],
  "plucked-syncopated": [0, 3, 6, 10, 13],
  "rhodes-stabs": [0, 6, 12],
  "epiano-sidechain": [0, 8],
  "choppy-filtered-chords": [0, 2, 4, 6, 8, 10, 12, 14],
  "dub-min9-stabs": [3, 11],
};

function makeSceneId(prefix: string, idx: number): string {
  return `${prefix}-${idx + 1}`;
}

export function createBlendPresetPartner(primaryPresetId: StylePresetId): StylePresetId {
  switch (primaryPresetId) {
    case "acoustic-choro-groove":
      return "bossa-house-sparkle";
    case "chamber-acoustic-waltz":
      return "deep-lounge-minimal";
    case "bossa-house-sparkle":
      return "jazz-nu-disco-glide";
    case "jazz-nu-disco-glide":
      return "filtered-french-touch";
    case "filtered-french-touch":
      return "deep-lounge-minimal";
    case "deep-lounge-minimal":
      return "bossa-house-sparkle";
  }
}

export function createArrangementTemplate(
  templateId: ArrangementTemplateId,
  primaryPresetId: StylePresetId,
  opts: {
    readonly bpm?: number;
    readonly key?: string;
    readonly swingPercent?: number;
    readonly seed?: number;
    readonly blendPresetId?: StylePresetId;
  } = {},
): SongArrangement {
  const primary = getStylePreset(primaryPresetId);
  const blend = opts.blendPresetId ?? createBlendPresetPartner(primaryPresetId);
  const bpm = Math.round(clamp(opts.bpm ?? primary.defaultBpm, 60, 190) * 10) / 10;
  const key = opts.key ?? primary.defaultKey;
  const swingPercent = Math.round(clamp(opts.swingPercent ?? primary.swingPercent, 50, 68) * 10) / 10;
  const seed = opts.seed ?? 5129;

  if (templateId === "quick-24") {
    const scenes: ArrangementScene[] = [
      { id: makeSceneId("q", 0), section: "intro", bars: 2, presetId: primaryPresetId, energy: 0.56 },
      { id: makeSceneId("q", 1), section: "groove", bars: 4, presetId: primaryPresetId, energy: 0.78 },
      { id: makeSceneId("q", 2), section: "break", bars: 2, presetId: primaryPresetId, energy: 0.52 },
      { id: makeSceneId("q", 3), section: "build", bars: 2, presetId: primaryPresetId, energy: 0.84 },
      { id: makeSceneId("q", 4), section: "drop", bars: 8, presetId: primaryPresetId, energy: 0.96 },
      { id: makeSceneId("q", 5), section: "groove", bars: 4, presetId: primaryPresetId, energy: 0.82 },
      { id: makeSceneId("q", 6), section: "outro", bars: 2, presetId: primaryPresetId, energy: 0.5 },
    ];
    return {
      id: `arr-quick-24-${primaryPresetId}-s${seed}`,
      name: `Quick 24-bar · ${primary.labelEn}`,
      templateId,
      bpm,
      key,
      swingPercent,
      seed,
      scenes,
      stepOverride: null,
    };
  }

  if (templateId === "full-40") {
    const scenes: ArrangementScene[] = [
      { id: makeSceneId("f", 0), section: "intro", bars: 4, presetId: primaryPresetId, energy: 0.54 },
      { id: makeSceneId("f", 1), section: "groove", bars: 8, presetId: primaryPresetId, energy: 0.78 },
      { id: makeSceneId("f", 2), section: "break", bars: 4, presetId: primaryPresetId, energy: 0.5 },
      { id: makeSceneId("f", 3), section: "build", bars: 4, presetId: blend, energy: 0.82 },
      { id: makeSceneId("f", 4), section: "drop", bars: 8, presetId: blend, energy: 0.98 },
      { id: makeSceneId("f", 5), section: "groove", bars: 8, presetId: blend, energy: 0.84 },
      { id: makeSceneId("f", 6), section: "outro", bars: 4, presetId: primaryPresetId, energy: 0.5 },
    ];
    return {
      id: `arr-full-40-${primaryPresetId}-x-${blend}-s${seed}`,
      name: `Full 40-bar · ${primary.labelEn} → ${getStylePreset(blend).labelEn}`,
      templateId,
      bpm,
      key,
      swingPercent,
      seed,
      scenes,
      stepOverride: null,
    };
  }

  if (templateId === "chamber-arc-32") {
    const chamberA: StylePresetId =
      primary.family === "acoustic-chamber" ? primaryPresetId : "acoustic-choro-groove";
    const clubB: StylePresetId =
      primary.family === "club-house" ? primaryPresetId : "bossa-house-sparkle";
    const scenes: ArrangementScene[] = [
      { id: makeSceneId("c", 0), section: "intro", bars: 4, presetId: chamberA, energy: 0.52 },
      { id: makeSceneId("c", 1), section: "groove", bars: 8, presetId: chamberA, energy: 0.78 },
      { id: makeSceneId("c", 2), section: "break", bars: 4, presetId: chamberA, energy: 0.5 },
      { id: makeSceneId("c", 3), section: "build", bars: 4, presetId: clubB, energy: 0.84 },
      { id: makeSceneId("c", 4), section: "drop", bars: 8, presetId: clubB, energy: 0.96 },
      { id: makeSceneId("c", 5), section: "outro", bars: 4, presetId: chamberA, energy: 0.5 },
    ];
    return {
      id: `arr-chamber-32-${chamberA}-x-${clubB}-s${seed}`,
      name: "Chamber → House Arc (32-bar)",
      templateId,
      bpm: opts.bpm ?? 114,
      key,
      swingPercent,
      seed,
      scenes,
      stepOverride: null,
    };
  }

  // club-set-48
  const scenes: ArrangementScene[] = [
    { id: makeSceneId("s", 0), section: "intro", bars: 4, presetId: "bossa-house-sparkle", energy: 0.56 },
    { id: makeSceneId("s", 1), section: "groove", bars: 8, presetId: "bossa-house-sparkle", energy: 0.8 },
    { id: makeSceneId("s", 2), section: "break", bars: 4, presetId: "jazz-nu-disco-glide", energy: 0.52 },
    { id: makeSceneId("s", 3), section: "build", bars: 4, presetId: "filtered-french-touch", energy: 0.86 },
    { id: makeSceneId("s", 4), section: "drop", bars: 8, presetId: "filtered-french-touch", energy: 0.98 },
    { id: makeSceneId("s", 5), section: "break", bars: 4, presetId: "deep-lounge-minimal", energy: 0.5 },
    { id: makeSceneId("s", 6), section: "drop", bars: 8, presetId: "jazz-nu-disco-glide", energy: 0.94 },
    { id: makeSceneId("s", 7), section: "groove", bars: 4, presetId: "bossa-house-sparkle", energy: 0.78 },
    { id: makeSceneId("s", 8), section: "outro", bars: 4, presetId: "deep-lounge-minimal", energy: 0.48 },
  ];
  return {
    id: `arr-club-48-s${seed}`,
    name: "Club Journey Set (48-bar)",
    templateId: "club-set-48",
    bpm: opts.bpm ?? 123,
    key: opts.key ?? "A minor",
    swingPercent: opts.swingPercent ?? 55,
    seed,
    scenes,
    stepOverride: null,
  };
}

export function totalArrangementBars(scenes: readonly ArrangementScene[]): number {
  return scenes.reduce((sum, sc) => sum + sc.bars, 0);
}

export function addScene(
  scenes: readonly ArrangementScene[],
  scene: Omit<ArrangementScene, "id">,
  insertAt?: number,
): ArrangementScene[] {
  const newScene: ArrangementScene = {
    ...scene,
    id: `sc-${Date.now().toString(36)}-${Math.floor(Math.random() * 9999)}`,
  };
  const next = scenes.slice();
  if (insertAt !== undefined && insertAt >= 0 && insertAt <= next.length) {
    next.splice(insertAt, 0, newScene);
  } else {
    next.push(newScene);
  }
  return next;
}

export function duplicateScene(
  scenes: readonly ArrangementScene[],
  sceneId: string,
): ArrangementScene[] {
  const idx = scenes.findIndex((s) => s.id === sceneId);
  if (idx === -1) return scenes.slice();
  const src = scenes[idx];
  const copy: ArrangementScene = {
    ...src,
    id: `sc-${Date.now().toString(36)}-${idx}-${Math.floor(Math.random() * 9999)}`,
  };
  const next = scenes.slice();
  next.splice(idx + 1, 0, copy);
  return next;
}

export function removeScene(
  scenes: readonly ArrangementScene[],
  sceneId: string,
): ArrangementScene[] {
  if (scenes.length <= 1) return scenes.slice();
  return scenes.filter((s) => s.id !== sceneId);
}

export function moveScene(
  scenes: readonly ArrangementScene[],
  sceneId: string,
  direction: -1 | 1,
): ArrangementScene[] {
  const idx = scenes.findIndex((s) => s.id === sceneId);
  if (idx === -1) return scenes.slice();
  const target = idx + direction;
  if (target < 0 || target >= scenes.length) return scenes.slice();
  const next = scenes.slice();
  const [item] = next.splice(idx, 1);
  next.splice(target, 0, item);
  return next;
}

export function updateScene(
  scenes: readonly ArrangementScene[],
  sceneId: string,
  patch: Partial<Omit<ArrangementScene, "id">>,
): ArrangementScene[] {
  return scenes.map((s) =>
    s.id === sceneId
      ? {
          ...s,
          ...patch,
          energy: patch.energy !== undefined ? clamp(patch.energy, 0.2, 1.0) : s.energy,
        }
      : s,
  );
}

export function camelotTransitionHint(
  prevPresetId: StylePresetId | null,
  nextPresetId: StylePresetId,
): string {
  if (!prevPresetId) return "Start scene";
  if (prevPresetId === nextPresetId) return "Same groove";
  const a = getStylePreset(prevPresetId);
  const b = getStylePreset(nextPresetId);
  if (a.timeSignature !== b.timeSignature) {
    return `Meter shift ${a.timeSignature} → ${b.timeSignature}`;
  }
  const shared = a.preferredCamelotKeys.filter((k) => b.preferredCamelotKeys.includes(k));
  if (shared.length > 0) {
    return `Smooth blend (${shared[0]} shared)`;
  }
  return a.family !== b.family ? "Acoustic ↔ Club lift" : "Texture cross-blend";
}

export function computeSceneTimeline(
  scenes: readonly ArrangementScene[],
  bpm: number,
  sampleRate = 44100,
): {
  readonly timeline: SceneTimelineEntry[];
  readonly totalFrames: number;
  readonly totalDurationSec: number;
  readonly totalBars: number;
  readonly hotCues: HotCuePoint[];
} {
  const safeBpm = clamp(bpm, 60, 190);
  const stepDurSec = 60 / safeBpm / 4;
  const timeline: SceneTimelineEntry[] = [];
  let cursorSec = 0;
  let cursorFrame = 0;
  let cursorBar = 0;

  scenes.forEach((sc, idx) => {
    const preset = getStylePreset(sc.presetId);
    const barDurSec = preset.drumPattern.stepsPerBar * stepDurSec;
    const durationSec = sc.bars * barDurSec;
    const frames = Math.max(1, Math.round(durationSec * sampleRate));
    const prevPresetId = idx > 0 ? scenes[idx - 1].presetId : null;
    const secCfg = preset.sectionPlan[sc.section];

    timeline.push({
      sceneId: sc.id,
      index: idx,
      section: sc.section,
      labelJa: secCfg.labelJa,
      labelEn: secCfg.labelEn,
      presetId: sc.presetId,
      bars: sc.bars,
      energy: sc.energy,
      startBar: cursorBar,
      endBar: cursorBar + sc.bars,
      startSec: cursorSec,
      endSec: cursorSec + frames / sampleRate,
      durationSec: frames / sampleRate,
      startFrame: cursorFrame,
      endFrame: cursorFrame + frames,
      timeSignature: preset.timeSignature,
      transitionHint: camelotTransitionHint(prevPresetId, sc.presetId),
      isPresetSwitch: prevPresetId !== null && prevPresetId !== sc.presetId,
    });

    cursorSec += frames / sampleRate;
    cursorFrame += frames;
    cursorBar += sc.bars;
  });

  // Map 4 Hot Cues intelligently to key structural moments
  const pickIdx = (predicate: (t: SceneTimelineEntry) => boolean, fallbackIdx: number) => {
    const found = timeline.findIndex(predicate);
    return found >= 0 ? found : Math.min(timeline.length - 1, Math.max(0, fallbackIdx));
  };
  const cueIndices = [
    0,
    pickIdx((t) => t.section === "groove" && t.index > 0, Math.floor(timeline.length * 0.25)),
    pickIdx((t) => t.section === "break" || t.section === "build", Math.floor(timeline.length * 0.5)),
    pickIdx((t) => t.section === "drop", Math.floor(timeline.length * 0.72)),
  ];
  const cueColors = ["#38bdf8", "#34d399", "#f59e0b", "#fb7185"] as const;
  const hotCues: HotCuePoint[] = cueIndices.map((scIdx, i) => {
    const entry = timeline[scIdx] ?? timeline[0];
    return {
      slot: (i + 1) as 1 | 2 | 3 | 4,
      label: entry.labelEn.toUpperCase(),
      section: entry.section,
      sceneIndex: entry.index,
      timeSec: entry.startSec,
      startBar: entry.startBar,
      color: cueColors[i],
    };
  });

  return {
    timeline,
    totalFrames: Math.max(1, cursorFrame),
    totalDurationSec: cursorSec,
    totalBars: cursorBar,
    hotCues,
  };
}

export function stepPatternFromPreset(presetId: StylePresetId): StepPatternOverride {
  const dp = getStylePreset(presetId).drumPattern;
  return {
    stepsPerBar: dp.stepsPerBar,
    kick: dp.kick.slice(),
    snareRim: dp.snareRim.slice(),
    hatShaker: dp.hatShaker.slice(),
    accentPerc: dp.accentPerc.slice(),
  };
}

export function euclideanPattern(
  steps: number,
  pulses: number,
  velocity = 0.85,
  rotate = 0,
): number[] {
  const n = Math.max(1, Math.round(steps));
  const k = Math.max(0, Math.min(n, Math.round(pulses)));
  const out = new Array<number>(n).fill(0);
  if (k === 0) return out;
  for (let i = 0; i < n; i++) {
    if (((i * k) % n) < k) {
      const idx = (i + rotate + n) % n;
      out[idx] = i % 2 === 0 ? velocity : Math.max(0.45, velocity * 0.78);
    }
  }
  return out;
}

export function toggleStep(
  pattern: StepPatternOverride,
  row: StepRowId,
  stepIdx: number,
): StepPatternOverride {
  if (stepIdx < 0 || stepIdx >= pattern.stepsPerBar) return pattern;
  const arr = pattern[row].slice();
  const cur = arr[stepIdx] ?? 0;
  // Cycle off -> strong -> ghost -> off? Simple binary toggle with strong accent on downbeats feels snappiest on mobile.
  arr[stepIdx] = cur > 0 ? 0 : stepIdx % 4 === 0 ? 0.96 : 0.78;
  return { ...pattern, [row]: arr };
}

export function applyEuclideanFill(
  pattern: StepPatternOverride,
  row: StepRowId,
  pulses: number,
  rotate = 0,
): StepPatternOverride {
  return {
    ...pattern,
    [row]: euclideanPattern(pattern.stepsPerBar, pulses, row === "hatShaker" ? 0.72 : 0.88, rotate),
  };
}

export function randomizeGroove(
  pattern: StepPatternOverride,
  seed: number,
): StepPatternOverride {
  const rng = mulberry32(seed);
  const n = pattern.stepsPerBar;
  const beatStep = n === 12 ? 3 : 4;
  const kick = new Array<number>(n).fill(0).map((_, i) =>
    i === 0 ? 1 : i % beatStep === 0 && rng() > 0.25 ? 0.92 : rng() > 0.86 ? 0.5 : 0,
  );
  const snareRim = new Array<number>(n).fill(0).map((_, i) =>
    i % (beatStep * 2) === beatStep ? 0.82 : rng() > 0.8 ? 0.55 : 0,
  );
  const hatShaker = new Array<number>(n).fill(0).map((_, i) =>
    i % 2 === 0 ? 0.55 + rng() * 0.4 : rng() > 0.5 ? 0.35 + rng() * 0.25 : 0,
  );
  const accentPerc = new Array<number>(n).fill(0).map(() => (rng() > 0.74 ? 0.45 + rng() * 0.35 : 0));
  return { stepsPerBar: n, kick, snareRim, hatShaker, accentPerc };
}

export function countActiveSteps(pattern: StepPatternOverride): number {
  let c = 0;
  for (const row of ["kick", "snareRim", "hatShaker", "accentPerc"] as const) {
    for (const v of pattern[row]) {
      if (v > 0) c += 1;
    }
  }
  return c;
}

export function effectiveStemGains(mix: StemMixStateMap): Readonly<Record<StemId, number>> {
  const anySolo = STEM_IDS.some((id) => mix[id].solo);
  const gains = {} as Record<StemId, number>;
  for (const id of STEM_IDS) {
    const ch = mix[id];
    if (anySolo) {
      gains[id] = ch.solo && !ch.muted ? clamp(ch.gain, 0, 1.25) : 0;
    } else {
      gains[id] = ch.muted ? 0 : clamp(ch.gain, 0, 1.25);
    }
  }
  return gains;
}

export function mixStemsToStereo(
  stems: Readonly<Record<StemId, StemStereoBuffers>>,
  mix: StemMixStateMap,
): { left: Float32Array; right: Float32Array } {
  const n = stems.kick.left.length;
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  const gains = effectiveStemGains(mix);

  for (const id of STEM_IDS) {
    const g = gains[id];
    if (g <= 0) continue;
    const sL = stems[id].left;
    const sR = stems[id].right;
    for (let i = 0; i < n; i++) {
      left[i] += sL[i] * g;
      right[i] += sR[i] * g;
    }
  }
  // Safety soft-limit only if boost pushes > 0.98
  let peak = 0;
  for (let i = 0; i < n; i++) {
    const a = Math.max(Math.abs(left[i]), Math.abs(right[i]));
    if (a > peak) peak = a;
  }
  if (peak > 0.98) {
    const s = 0.95 / peak;
    for (let i = 0; i < n; i++) {
      left[i] *= s;
      right[i] *= s;
    }
  }
  return { left, right };
}

function renderRiserSweep(
  left: Float32Array,
  right: Float32Array,
  startFrame: number,
  lengthFrames: number,
  sampleRate: number,
  rng: () => number,
): void {
  const end = Math.min(left.length, startFrame + lengthFrames);
  const n = end - startFrame;
  if (n <= 0) return;
  let lp = 0;
  let bp = 0;
  const [gL, gR] = panGains(0.08);
  for (let i = 0; i < n; i++) {
    const frac = i / Math.max(1, n - 1);
    const white = rng() * 2 - 1;
    // Rising bandpass shimmer leading cleanly into drop
    const cutoffHz = 360 + Math.pow(frac, 2.2) * 5200;
    const f = Math.min(0.62, 2 * Math.sin((Math.PI * cutoffHz) / sampleRate));
    lp += f * bp;
    const hp = white - lp - 0.35 * bp;
    bp += f * hp;
    const env = Math.pow(frac, 2.4) * (1 - Math.max(0, (frac - 0.96) / 0.04));
    const s = bp * env * 0.14;
    left[startFrame + i] += s * gL;
    right[startFrame + i] += s * gR;
  }
}

function buildArrangementPrompt(arrangement: SongArrangement, presetIds: readonly StylePresetId[]): string {
  const unique = Array.from(new Set(presetIds));
  const labels = unique.map((id) => getStylePreset(id).generationPromptTemplate.split(",")[0].trim());
  const raw = `multi-section original arrangement (${arrangement.scenes.length} scenes, ${totalArrangementBars(arrangement.scenes)} bars), ${labels.join(" into ")}, ${Math.round(arrangement.bpm)} BPM, ${arrangement.key}, ${Math.round(arrangement.swingPercent)}% swing, 5 stems`;
  const trimmed = raw.length > 280 ? raw.slice(0, 280).trim() : raw;
  if (hasForbiddenCopyrightTerm(trimmed)) {
    throw new Error("Rights violation (JUN-1837): forbidden term in arrangement prompt");
  }
  return trimmed;
}

function computeBufferRms(left: Float32Array, right: Float32Array): number {
  const n = Math.min(left.length, right.length);
  if (n === 0) return 0;
  let sumSq = 0;
  for (let i = 0; i < n; i++) {
    sumSq += (left[i] * left[i] + right[i] * right[i]) * 0.5;
  }
  return Math.round(Math.sqrt(sumSq / n) * 10000) / 10000;
}

function renderSceneSegment(
  sceneEntry: SceneTimelineEntry,
  arrangement: SongArrangement,
  nextEntry: SceneTimelineEntry | null,
  sampleRate: number,
  stemsL: Readonly<Record<StemId, Float32Array>>,
  stemsR: Readonly<Record<StemId, Float32Array>>,
): void {
  const preset = getStylePreset(sceneEntry.presetId);
  const secCfg = preset.sectionPlan[sceneEntry.section];
  const bpm = clamp(arrangement.bpm, 60, 190);
  const swingPercent = clamp(arrangement.swingPercent, 50, 68);
  const energy = clamp(sceneEntry.energy, 0.2, 1.0);
  const { rootMidi, minor } = parseKeyToMidi(arrangement.key, preset.defaultKey);

  const stepsPerBar = preset.drumPattern.stepsPerBar;
  const stepDurSec = 60 / bpm / 4;
  const barDurSec = stepsPerBar * stepDurSec;
  const segFrames = sceneEntry.endFrame - sceneEntry.startFrame;
  const segStart = sceneEntry.startFrame;

  const activePattern =
    arrangement.stepOverride && arrangement.stepOverride.stepsPerBar === stepsPerBar
      ? arrangement.stepOverride
      : preset.drumPattern;

  const rng = mulberry32((arrangement.seed + sceneEntry.index * 9973) >>> 0);
  const swingRatio = ((swingPercent - 50) / 50) * 0.72;
  const stepStartSec = (barIdx: number, stepIdx: number) => {
    const base = (barIdx * stepsPerBar + stepIdx) * stepDurSec;
    const offset = stepIdx % 2 === 1 ? swingRatio * stepDurSec : 0;
    return Math.max(0, base + offset);
  };

  // Local scratch buffers for per-scene filter sweeps, sidechain & delay
  const kickL = new Float32Array(segFrames);
  const kickR = new Float32Array(segFrames);
  const percL = new Float32Array(segFrames);
  const percR = new Float32Array(segFrames);
  const bassL = new Float32Array(segFrames);
  const bassR = new Float32Array(segFrames);
  const chordsL = new Float32Array(segFrames);
  const chordsR = new Float32Array(segFrames);
  const leadL = new Float32Array(segFrames);
  const leadR = new Float32Array(segFrames);
  const delayBufL = new Float32Array(segFrames);
  const delayBufR = new Float32Array(segFrames);
  const delayFramesL = Math.round(stepDurSec * 3 * sampleRate);
  const delayFramesR = Math.round(stepDurSec * 2 * sampleRate);

  const scaleIntervals = minor ? [0, 2, 3, 5, 7, 8, 10, 12] : [0, 2, 4, 5, 7, 9, 11, 12];
  const compSteps = COMP_STEPS_BY_STYLE[preset.instrumentRoles.compStyle] ?? [3, 11];
  const isTransitionToDrop =
    nextEntry !== null &&
    (nextEntry.section === "drop" || nextEntry.presetId !== sceneEntry.presetId) &&
    (sceneEntry.section === "build" || sceneEntry.section === "break" || sceneEntry.section === "groove");

  for (let bar = 0; bar < sceneEntry.bars; bar++) {
    const globalBar = sceneEntry.startBar + bar;
    const chord = preset.chordProgressionDegrees[globalBar % preset.chordProgressionDegrees.length];
    const barStart = bar * barDurSec;
    const chordMidi = chord.intervals.map((iv) => rootMidi + 12 + chord.rootSemitones + iv);
    const padMidi = chord.intervals.slice(0, 4).map((iv) => rootMidi + 12 + chord.rootSemitones + iv);
    const isLastBar = bar === sceneEntry.bars - 1;

    renderPadOrMotif(
      leadL,
      leadR,
      Math.round(barStart * sampleRate),
      barDurSec,
      sampleRate,
      padMidi,
      secCfg.padGain * (0.62 + energy * 0.45),
      preset.instrumentRoles.melodicRole,
      false,
    );

    for (let s = 0; s < stepsPerBar; s++) {
      const tSec = stepStartSec(bar, s);
      const frame = Math.round(tSec * sampleRate);
      if (frame >= segFrames) continue;

      const kVel = activePattern.kick[s] ?? 0;
      if (secCfg.kickEnabled && kVel > 0) {
        renderKick(
          kickL,
          kickR,
          frame,
          sampleRate,
          kVel * (0.72 + energy * 0.35),
          preset.instrumentRoles.lowPulse,
        );
      }

      // Snare/rim pickup fill right before a drop or preset change
      const inTransitionFill = isTransitionToDrop && isLastBar && s >= stepsPerBar - 4;
      const rVel = activePattern.snareRim[s] ?? 0;
      if (inTransitionFill) {
        const fillVel = 0.45 + 0.5 * ((s - (stepsPerBar - 4)) / 3);
        renderPercAccent(
          percL,
          percR,
          frame,
          sampleRate,
          fillVel * (0.7 + energy * 0.3),
          preset.instrumentRoles.percAccent,
          rng,
        );
      } else if (rVel > 0 && (secCfg.kickEnabled || sceneEntry.section === "build" || s % 4 !== 0)) {
        renderPercAccent(
          percL,
          percR,
          frame,
          sampleRate,
          rVel * (secCfg.kickEnabled ? 0.95 : 0.48) * (0.7 + energy * 0.35),
          preset.instrumentRoles.percAccent,
          rng,
        );
      }

      const hVel = activePattern.hatShaker[s] ?? 0;
      if (hVel > 0) {
        const isOpen = hVel >= 0.85;
        renderTopPerc(
          percL,
          percR,
          frame,
          sampleRate,
          hVel * (secCfg.kickEnabled ? 0.9 : 0.55) * (0.65 + energy * 0.38),
          preset.instrumentRoles.topPerc,
          isOpen,
          rng,
        );
      }

      const aVel = activePattern.accentPerc[s] ?? 0;
      if (aVel > 0 && secCfg.kickEnabled) {
        renderTopPerc(
          percL,
          percR,
          frame,
          sampleRate,
          aVel * 0.6 * (0.65 + energy * 0.35),
          "shaker-swing",
          false,
          rng,
        );
      }

      if (secCfg.kickEnabled || sceneEntry.section === "build" || sceneEntry.section === "intro") {
        const bassGain = secCfg.kickEnabled ? 0.95 : 0.36;
        const bassMidiBase = rootMidi - 12 + chord.rootSemitones;
        let bassMidi: number | null = null;
        let bassDur = stepDurSec * 2.2;

        if (preset.instrumentRoles.bassStyle === "upright") {
          if (s === 0) {
            bassMidi = bassMidiBase;
            bassDur = stepDurSec * 5.2;
          } else if (s === 6) {
            bassMidi = bassMidiBase + 7;
            bassDur = stepDurSec * 4.5;
          }
        } else if (preset.instrumentRoles.bassStyle === "walking-chromatic") {
          if (s === 0) bassMidi = bassMidiBase;
          else if (s === 4) bassMidi = bassMidiBase + (chord.intervals[1] ?? 3);
          else if (s === 8) bassMidi = bassMidiBase + 7;
          else if (s === 12) bassMidi = bassMidiBase + (chord.passingSemitone ?? 11);
          bassDur = stepDurSec * 3.4;
        } else if (
          preset.instrumentRoles.bassStyle === "octave-bossa" ||
          preset.instrumentRoles.bassStyle === "disco-octave"
        ) {
          if (s === 0 || s === 8) bassMidi = bassMidiBase;
          else if (s === 3 || s === 6 || s === 10 || s === 14) bassMidi = bassMidiBase + 12;
          else if (s === 12) bassMidi = bassMidiBase + 7;
          bassDur = stepDurSec * 1.9;
        } else if (preset.instrumentRoles.bassStyle === "choppy-pump") {
          if (s === 0 || s === 2 || s === 6 || s === 8 || s === 10 || s === 14) {
            bassMidi = s % 4 === 2 ? bassMidiBase + 12 : bassMidiBase;
            bassDur = stepDurSec * 1.5;
          }
        } else if (s === 0 || s === 8) {
          bassMidi = bassMidiBase;
          bassDur = stepDurSec * 6.5;
        }

        if (bassMidi !== null) {
          renderBassNote(
            bassL,
            bassR,
            frame,
            bassDur,
            sampleRate,
            midiToHz(bassMidi),
            bassGain * (0.68 + energy * 0.35),
            preset.instrumentRoles.bassStyle,
          );
        }
      }

      if (compSteps.includes(s)) {
        const compDur =
          preset.instrumentRoles.compStyle === "nylon-arpeggio"
            ? stepDurSec * 5.2
            : preset.instrumentRoles.compStyle === "epiano-sidechain"
              ? stepDurSec * 7.2
              : preset.instrumentRoles.compStyle === "rhodes-stabs"
                ? stepDurSec * 4.2
                : preset.instrumentRoles.compStyle === "dub-min9-stabs"
                  ? stepDurSec * 2.4
                  : stepDurSec * 1.8;
        renderChordVoice(
          chordsL,
          chordsR,
          frame,
          compDur,
          sampleRate,
          chordMidi,
          (0.66 + energy * 0.38) * secCfg.energyGain,
          preset.instrumentRoles.compStyle,
          delayBufL,
          delayBufR,
          delayFramesL,
          delayFramesR,
        );
      }

      if (s % 2 === 0 && rng() < secCfg.leadDensity * 0.48) {
        const scaleDeg = scaleIntervals[Math.floor(rng() * scaleIntervals.length)];
        const noteMidi = rootMidi + 24 + scaleDeg;
        const noteDur = stepDurSec * (rng() > 0.5 ? 3.2 : 1.8);
        renderPadOrMotif(
          leadL,
          leadR,
          frame,
          noteDur,
          sampleRate,
          [noteMidi],
          0.72 * secCfg.energyGain * (0.65 + energy * 0.35),
          preset.instrumentRoles.melodicRole,
          true,
        );
      }
    }
  }

  // Subtle noise riser across build scene or last bar before drop / preset transition
  if (sceneEntry.section === "build" || (isTransitionToDrop && sceneEntry.bars >= 2)) {
    const riserBars = sceneEntry.section === "build" ? Math.min(sceneEntry.bars, 2) : 1;
    const riserFrames = Math.min(segFrames, Math.round(riserBars * barDurSec * sampleRate));
    renderRiserSweep(percL, percR, segFrames - riserFrames, riserFrames, sampleRate, rng);
  }

  // Feedback delay for dub-min9-stabs (only on chords stem!)
  let dLpL = 0;
  let dLpR = 0;
  for (let i = 0; i < segFrames; i++) {
    const inL = delayBufL[i];
    const inR = delayBufR[i];
    dLpL += 0.24 * (inL - dLpL);
    dLpR += 0.24 * (inR - dLpR);
    chordsL[i] += dLpL;
    chordsR[i] += dLpR;
    if (i + delayFramesL < segFrames) delayBufR[i + delayFramesL] += dLpL * 0.32;
    if (i + delayFramesR < segFrames) delayBufL[i + delayFramesR] += dLpR * 0.32;
  }

  // Sidechain pump on harmonic stems (keeps kick & perc crisp)
  if (secCfg.sidechainDepth > 0 && secCfg.kickEnabled) {
    const beatFrames = Math.max(1, Math.round((60 / bpm) * sampleRate));
    const depth = secCfg.sidechainDepth;
    for (let i = 0; i < segFrames; i++) {
      const phase = (i % beatFrames) / beatFrames;
      const duck = 1 - depth * Math.exp(-phase * 5.2);
      bassL[i] *= duck;
      bassR[i] *= duck;
      chordsL[i] *= duck;
      chordsR[i] *= duck;
      leadL[i] *= duck;
      leadR[i] *= duck;
    }
  }

  // Section filter sweeps on musical stems (bass keeps low-end weight via gentler HPF)
  applySvfSweep(
    bassL,
    sampleRate,
    Math.min(secCfg.hpfCutoffHz, 65),
    Math.max(420, secCfg.filterCutoffStartHz),
    Math.max(620, secCfg.filterCutoffEndHz),
    energy,
  );
  applySvfSweep(
    bassR,
    sampleRate,
    Math.min(secCfg.hpfCutoffHz, 65),
    Math.max(420, secCfg.filterCutoffStartHz),
    Math.max(620, secCfg.filterCutoffEndHz),
    energy,
  );
  applySvfSweep(chordsL, sampleRate, secCfg.hpfCutoffHz, secCfg.filterCutoffStartHz, secCfg.filterCutoffEndHz, energy);
  applySvfSweep(chordsR, sampleRate, secCfg.hpfCutoffHz, secCfg.filterCutoffStartHz, secCfg.filterCutoffEndHz, energy);
  applySvfSweep(leadL, sampleRate, secCfg.hpfCutoffHz, secCfg.filterCutoffStartHz, secCfg.filterCutoffEndHz, energy);
  applySvfSweep(leadR, sampleRate, secCfg.hpfCutoffHz, secCfg.filterCutoffStartHz, secCfg.filterCutoffEndHz, energy);

  const busScale = secCfg.energyGain;
  const microFade = Math.min(Math.floor(segFrames / 8), Math.round(0.004 * sampleRate));

  const localL: Readonly<Record<StemId, Float32Array>> = {
    kick: kickL,
    perc: percL,
    bass: bassL,
    chords: chordsL,
    lead: leadL,
  };
  const localR: Readonly<Record<StemId, Float32Array>> = {
    kick: kickR,
    perc: percR,
    bass: bassR,
    chords: chordsR,
    lead: leadR,
  };

  for (const id of STEM_IDS) {
    const srcL = localL[id];
    const srcR = localR[id];
    const dstL = stemsL[id];
    const dstR = stemsR[id];
    for (let i = 0; i < segFrames; i++) {
      let edge = 1;
      if (i < microFade) edge = i / Math.max(1, microFade);
      else if (i >= segFrames - microFade) edge = (segFrames - 1 - i) / Math.max(1, microFade);
      dstL[segStart + i] = srcL[i] * busScale * edge;
      dstR[segStart + i] = srcR[i] * busScale * edge;
    }
  }
}

function finalizeRenderedArrangement(
  arrangement: SongArrangement,
  sampleRate: number,
  timeline: readonly SceneTimelineEntry[],
  totalFrames: number,
  totalBars: number,
  stemsL: Readonly<Record<StemId, Float32Array>>,
  stemsR: Readonly<Record<StemId, Float32Array>>,
  t0Ms: number,
): RenderedArrangement {
  const mixLeft = new Float32Array(totalFrames);
  const mixRight = new Float32Array(totalFrames);
  let peakRaw = 0;

  for (let i = 0; i < totalFrames; i++) {
    const l =
      stemsL.kick[i] + stemsL.perc[i] + stemsL.bass[i] + stemsL.chords[i] + stemsL.lead[i];
    const r =
      stemsR.kick[i] + stemsR.perc[i] + stemsR.bass[i] + stemsR.chords[i] + stemsR.lead[i];
    mixLeft[i] = l;
    mixRight[i] = r;
    const ap = Math.max(Math.abs(l), Math.abs(r));
    if (ap > peakRaw) peakRaw = ap;
  }

  // Single shared linear normScale so sum(stems) === mix mathematically!
  const normScale =
    peakRaw > 0.88 ? 0.88 / peakRaw : peakRaw > 0 && peakRaw < 0.25 ? 0.25 / peakRaw : 1.0;

  const fadeIn = Math.min(Math.floor(totalFrames / 8), Math.round(0.006 * sampleRate));
  const fadeOut = Math.min(Math.floor(totalFrames / 8), Math.round(0.012 * sampleRate));

  let sumSq = 0;
  let peakAbs = 0;
  for (let i = 0; i < totalFrames; i++) {
    let env = 1;
    if (i < fadeIn) env = 0.5 - 0.5 * Math.cos((Math.PI * i) / Math.max(1, fadeIn));
    else if (i >= totalFrames - fadeOut) {
      const rem = totalFrames - 1 - i;
      env = 0.5 - 0.5 * Math.cos((Math.PI * rem) / Math.max(1, fadeOut));
    }
    const g = normScale * env;
    for (const id of STEM_IDS) {
      stemsL[id][i] *= g;
      stemsR[id][i] *= g;
    }
    const ml = mixLeft[i] * g;
    const mr = mixRight[i] * g;
    mixLeft[i] = ml;
    mixRight[i] = mr;
    sumSq += (ml * ml + mr * mr) * 0.5;
    const ap = Math.max(Math.abs(ml), Math.abs(mr));
    if (ap > peakAbs) peakAbs = ap;
  }

  const rmsByScene = timeline.map((sc) => {
    const n = Math.max(1, sc.endFrame - sc.startFrame);
    let sq = 0;
    for (let i = sc.startFrame; i < sc.endFrame; i++) {
      sq += (mixLeft[i] * mixLeft[i] + mixRight[i] * mixRight[i]) * 0.5;
    }
    return Math.round(Math.sqrt(sq / n) * 10000) / 10000;
  });

  const stems = {} as Record<StemId, StemStereoBuffers>;
  for (const id of STEM_IDS) {
    stems[id] = {
      left: stemsL[id],
      right: stemsR[id],
      rmsLinear: computeBufferRms(stemsL[id], stemsR[id]),
    };
  }

  const meta = computeSceneTimeline(arrangement.scenes, arrangement.bpm, sampleRate);
  const nowMs = typeof performance !== "undefined" ? performance.now() : Date.now();

  return {
    arrangementId: arrangement.id,
    name: arrangement.name,
    bpm: arrangement.bpm,
    key: arrangement.key,
    swingPercent: arrangement.swingPercent,
    seed: arrangement.seed,
    totalBars,
    sampleRate,
    frameCount: totalFrames,
    durationSec: Math.round((totalFrames / sampleRate) * 1000) / 1000,
    stems,
    mixLeft,
    mixRight,
    peaks: extractStereoPeaks(mixLeft, mixRight, 144),
    timeline,
    hotCues: meta.hotCues,
    rmsByScene,
    rmsLinear: Math.round(Math.sqrt(sumSq / totalFrames) * 10000) / 10000,
    peakAbs: Math.round(peakAbs * 10000) / 10000,
    renderMs: Math.round((nowMs - t0Ms) * 10) / 10,
    generationPrompt: buildArrangementPrompt(
      arrangement,
      arrangement.scenes.map((s) => s.presetId),
    ),
    rightsStatus: RIGHTS_STATUS_ORIGINAL,
    usesCopyrightedSamplesOrMelodies: false,
    officialEndorsement: false,
  };
}

export function renderArrangementStems(
  arrangement: SongArrangement,
  opts: { readonly sampleRate?: number } = {},
): RenderedArrangement {
  const t0 = typeof performance !== "undefined" ? performance.now() : Date.now();
  const sampleRate = Math.round(clamp(opts.sampleRate ?? 44100, 16000, 96000));
  const { timeline, totalFrames, totalBars } = computeSceneTimeline(
    arrangement.scenes,
    arrangement.bpm,
    sampleRate,
  );
  const stemsL: Record<StemId, Float32Array> = {
    kick: new Float32Array(totalFrames),
    perc: new Float32Array(totalFrames),
    bass: new Float32Array(totalFrames),
    chords: new Float32Array(totalFrames),
    lead: new Float32Array(totalFrames),
  };
  const stemsR: Record<StemId, Float32Array> = {
    kick: new Float32Array(totalFrames),
    perc: new Float32Array(totalFrames),
    bass: new Float32Array(totalFrames),
    chords: new Float32Array(totalFrames),
    lead: new Float32Array(totalFrames),
  };

  for (let i = 0; i < timeline.length; i++) {
    renderSceneSegment(
      timeline[i],
      arrangement,
      i + 1 < timeline.length ? timeline[i + 1] : null,
      sampleRate,
      stemsL,
      stemsR,
    );
  }

  return finalizeRenderedArrangement(
    arrangement,
    sampleRate,
    timeline,
    totalFrames,
    totalBars,
    stemsL,
    stemsR,
    t0,
  );
}

/**
 * Chunked async wrapper yielding to the browser event loop between scenes so UI
 * progress updates smoothly and main thread never freezes during 40–48 bar renders.
 */
export async function renderArrangementStemsAsync(
  arrangement: SongArrangement,
  opts: {
    readonly sampleRate?: number;
    readonly onProgress?: (progress01: number, label: string) => void;
  } = {},
): Promise<RenderedArrangement> {
  const t0 = typeof performance !== "undefined" ? performance.now() : Date.now();
  const sampleRate = Math.round(clamp(opts.sampleRate ?? 44100, 16000, 96000));
  const { timeline, totalFrames, totalBars } = computeSceneTimeline(
    arrangement.scenes,
    arrangement.bpm,
    sampleRate,
  );
  const stemsL: Record<StemId, Float32Array> = {
    kick: new Float32Array(totalFrames),
    perc: new Float32Array(totalFrames),
    bass: new Float32Array(totalFrames),
    chords: new Float32Array(totalFrames),
    lead: new Float32Array(totalFrames),
  };
  const stemsR: Record<StemId, Float32Array> = {
    kick: new Float32Array(totalFrames),
    perc: new Float32Array(totalFrames),
    bass: new Float32Array(totalFrames),
    chords: new Float32Array(totalFrames),
    lead: new Float32Array(totalFrames),
  };

  for (let i = 0; i < timeline.length; i++) {
    const sc = timeline[i];
    opts.onProgress?.(i / Math.max(1, timeline.length), `${sc.labelEn} (${sc.bars} bars)`);
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    renderSceneSegment(
      sc,
      arrangement,
      i + 1 < timeline.length ? timeline[i + 1] : null,
      sampleRate,
      stemsL,
      stemsR,
    );
  }

  opts.onProgress?.(0.96, "Mastering 5 stems…");
  await new Promise<void>((resolve) => setTimeout(resolve, 0));
  const res = finalizeRenderedArrangement(
    arrangement,
    sampleRate,
    timeline,
    totalFrames,
    totalBars,
    stemsL,
    stemsR,
    t0,
  );
  opts.onProgress?.(1, "Ready");
  return res;
}
