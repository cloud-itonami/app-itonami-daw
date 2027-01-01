/**
 * Pure, deterministic multi-layer procedural synthesizer for KAMI DJ (AWAI-5114).
 *
 * Zero browser DOM globals, zero Node builtins, zero network egress: testable
 * directly in Node/Vitest and runnable 100% offline in any modern browser.
 * Implements original structural synthesis (JUN-1837): zero copyrighted audio,
 * stems, lyrics, or melodies.
 */

import {
  getStylePreset,
  hasForbiddenCopyrightTerm,
  RIGHTS_STATUS_ORIGINAL,
  type RightsStatus,
  type SectionId,
  type StructuralStylePreset,
  type StylePresetId,
} from "@kami-daw/osdk-presets";

export interface ProceduralRenderParams {
  readonly presetId: StylePresetId;
  readonly section: SectionId;
  readonly bpm?: number;
  readonly key?: string | null;
  readonly swingPercent?: number;
  readonly bars?: 4 | 8 | 16;
  readonly energy?: number;
  readonly seed?: number;
  readonly sampleRate?: number;
}

export interface ProceduralRenderResult {
  readonly presetId: StylePresetId;
  readonly section: SectionId;
  readonly timeSignature: "3/4" | "4/4";
  readonly beatsPerBar: 3 | 4;
  readonly bpm: number;
  readonly key: string;
  readonly swingPercent: number;
  readonly bars: 4 | 8 | 16;
  readonly energy: number;
  readonly seed: number;
  readonly sampleRate: number;
  readonly durationSec: number;
  readonly frameCount: number;
  readonly left: Float32Array;
  readonly right: Float32Array;
  readonly rmsLinear: number;
  readonly peakAbs: number;
  readonly spectralBrightnessRatio: number;
  readonly rightsStatus: RightsStatus;
  readonly usesCopyrightedSamplesOrMelodies: false;
  readonly officialEndorsement: false;
  readonly generationPrompt: string;
}

const NOTE_SEMITONES: Readonly<Record<string, number>> = {
  C: 0,
  "C#": 1,
  DB: 1,
  D: 2,
  "D#": 3,
  EB: 3,
  E: 4,
  F: 5,
  "F#": 6,
  GB: 6,
  G: 7,
  "G#": 8,
  AB: 8,
  A: 9,
  "A#": 10,
  BB: 10,
  B: 11,
};

export function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function parseKeyToMidi(keyLabel: string | null | undefined, fallback: string): {
  readonly rootMidi: number;
  readonly keyLabel: string;
  readonly minor: boolean;
} {
  const source = (keyLabel && keyLabel.trim() ? keyLabel : fallback).trim();
  const match = /^([A-Ga-g][#bB]?)\s*(major|minor|maj|min)?$/i.exec(source);
  if (!match) {
    return parseKeyToMidi(fallback, "C major");
  }
  const pitch = match[1].toUpperCase();
  const semitone = NOTE_SEMITONES[pitch] ?? 0;
  const modeRaw = (match[2] ?? "major").toLowerCase();
  const minor = modeRaw.startsWith("min");
  const normPitch = pitch.length === 2 ? `${pitch[0]}${pitch[1] === "B" ? "b" : "#"}` : pitch;
  return {
    rootMidi: 48 + semitone, // C3..B3 base octave
    keyLabel: `${normPitch} ${minor ? "minor" : "major"}`,
    minor,
  };
}

const TWO_PI = Math.PI * 2;
const INV_TWO_PI = 1 / TWO_PI;

export function fastTriangle(phase: number): number {
  const frac = phase * INV_TWO_PI;
  return 4 * Math.abs(frac - Math.floor(frac + 0.5)) - 1;
}

export function panGains(pan: number): readonly [number, number] {
  const p = clamp(pan, -1, 1);
  const angle = ((p + 1) * Math.PI) / 4;
  return [Math.cos(angle), Math.sin(angle)];
}

export function renderKick(
  left: Float32Array,
  right: Float32Array,
  startFrame: number,
  sampleRate: number,
  velocity: number,
  role: StructuralStylePreset["instrumentRoles"]["lowPulse"],
): void {
  const duration =
    role === "muted-sub-kick"
      ? 0.34
      : role === "brushed-pulse"
        ? 0.28
        : role === "pandeiro-thumb"
          ? 0.22
          : 0.26;
  const frames = Math.min(left.length - startFrame, Math.ceil(duration * sampleRate));
  if (frames <= 0) return;

  const startHz =
    role === "punchy-kick"
      ? 182
      : role === "disco-kick"
        ? 162
        : role === "pandeiro-thumb"
          ? 152
          : role === "bossa-club-kick"
            ? 148
            : role === "brushed-pulse"
              ? 112
              : 96;
  const endHz =
    role === "pandeiro-thumb"
      ? 68
      : role === "brushed-pulse"
        ? 52
        : role === "muted-sub-kick"
          ? 42
          : 46;
  const pitchTau = role === "punchy-kick" ? 0.036 : role === "muted-sub-kick" ? 0.065 : 0.048;
  const ampTau = role === "muted-sub-kick" ? 0.12 : role === "brushed-pulse" ? 0.095 : 0.075;
  const gain =
    role === "brushed-pulse"
      ? 0.38
      : role === "pandeiro-thumb"
        ? 0.44
        : role === "muted-sub-kick"
          ? 0.56
          : 0.62;

  let phase = 0;
  const pitchMul = Math.exp(-1 / (pitchTau * sampleRate));
  const ampMul = Math.exp(-1 / (ampTau * sampleRate));
  const clickMul = Math.exp(-1 / (0.004 * sampleRate));
  const overtoneMul = Math.exp(-1 / (0.025 * sampleRate));
  let pitchEnv = 1;
  let ampEnv = 1;
  let clickEnv = 1;
  let overtoneEnv = 1;
  const attackFrames = Math.max(1, Math.round(0.0025 * sampleRate));
  const outGain = 0.70710678 * gain * velocity;
  const isPunchy = role === "punchy-kick" || role === "disco-kick";
  const isPandeiro = role === "pandeiro-thumb";

  for (let i = 0; i < frames; i++) {
    const freq = endHz + (startHz - endHz) * pitchEnv;
    phase += (TWO_PI * freq) / sampleRate;
    const attack = i < attackFrames ? i / attackFrames : 1;
    let body = Math.sin(phase) * ampEnv * attack;
    if (isPunchy) {
      const click = clickEnv * Math.sin(TWO_PI * 1250 * (i / sampleRate)) * 0.22;
      body = Math.tanh((body + click) * 1.25);
      clickEnv *= clickMul;
    } else if (isPandeiro) {
      body += Math.sin(phase * 1.98) * overtoneEnv * 0.14;
      overtoneEnv *= overtoneMul;
    }
    const v = body * outGain;
    left[startFrame + i] += v;
    right[startFrame + i] += v;
    pitchEnv *= pitchMul;
    ampEnv *= ampMul;
  }
}

export function renderPercAccent(
  left: Float32Array,
  right: Float32Array,
  startFrame: number,
  sampleRate: number,
  velocity: number,
  role: StructuralStylePreset["instrumentRoles"]["percAccent"],
  rng: () => number,
): void {
  const duration =
    role === "bossa-clave" || role === "organic-rim"
      ? 0.09
      : role === "chamber-brush"
        ? 0.16
        : 0.18;
  const frames = Math.min(left.length - startFrame, Math.ceil(duration * sampleRate));
  if (frames <= 0) return;

  const pan = role === "bossa-clave" ? 0.22 : role === "organic-rim" ? -0.25 : 0.08;
  const [gL, gR] = panGains(pan);
  let hpPrevX = 0;
  let hpPrevY = 0;

  for (let i = 0; i < frames; i++) {
    const t = i / sampleRate;
    const white = rng() * 2 - 1;
    const hp = white - hpPrevX + 0.72 * hpPrevY;
    hpPrevX = white;
    hpPrevY = hp;
    let s = 0;

    if (role === "bossa-clave") {
      s =
        (Math.sin(TWO_PI * 1760 * t) * 0.65 + Math.sin(TWO_PI * 2640 * t) * 0.35) *
        Math.exp(-t / 0.018) *
        0.34;
    } else if (role === "organic-rim") {
      s =
        (Math.sin(TWO_PI * 920 * t) * 0.55 + Math.sin(TWO_PI * 1490 * t) * 0.25 + hp * 0.2) *
        Math.exp(-t / 0.015) *
        0.28;
    } else if (role === "pandeiro-rim-jingle") {
      const rim = Math.sin(TWO_PI * 1240 * t) * Math.exp(-t / 0.011) * 0.35;
      const jingle =
        (Math.sin(TWO_PI * 6200 * t) * 0.25 + Math.sin(TWO_PI * 8450 * t) * 0.2 + hp * 0.45) *
        Math.exp(-t / 0.042) *
        0.26;
      s = rim + jingle;
    } else if (role === "chamber-brush") {
      const env = Math.sin(Math.min(1, t / 0.025) * (Math.PI / 2)) * Math.exp(-t / 0.065);
      s = hp * env * 0.14;
    } else {
      const b1 = t >= 0 && t < 0.022 ? Math.exp(-t / 0.006) : 0;
      const b2 = t >= 0.009 && t < 0.032 ? Math.exp(-(t - 0.009) / 0.006) : 0;
      const b3 = t >= 0.018 ? Math.exp(-(t - 0.018) / (role === "layered-clap" ? 0.055 : 0.038)) : 0;
      s = hp * (b1 * 0.55 + b2 * 0.65 + b3 * 0.9) * 0.26;
    }
    const v = s * velocity;
    left[startFrame + i] += v * gL;
    right[startFrame + i] += v * gR;
  }
}

export function renderTopPerc(
  left: Float32Array,
  right: Float32Array,
  startFrame: number,
  sampleRate: number,
  velocity: number,
  role: StructuralStylePreset["instrumentRoles"]["topPerc"],
  isOpen: boolean,
  rng: () => number,
): void {
  const duration = isOpen && (role === "disco-open-hat" || role === "pumping-hat" || role === "bossa-shaker-hat") ? 0.16 : 0.06;
  const frames = Math.min(left.length - startFrame, Math.ceil(duration * sampleRate));
  if (frames <= 0) return;

  const pan = (rng() - 0.5) * 0.36;
  const [gL, gR] = panGains(pan);
  let prev = 0;
  let lp = 0;
  const tau = isOpen ? (role === "disco-open-hat" ? 0.065 : 0.05) : role === "brush-shimmer" ? 0.032 : 0.016;
  const amp =
    role === "minimal-shaker"
      ? 0.09
      : role === "brush-shimmer"
        ? 0.11
        : role === "shaker-swing"
          ? 0.14
          : isOpen
            ? 0.18
            : 0.12;
  const envMul = Math.exp(-1 / (tau * sampleRate));
  const useLp = role === "shaker-swing" || role === "minimal-shaker";
  const attackFrames = Math.max(1, Math.round(0.002 * sampleRate));
  const scale = amp * velocity;
  let env = 1;

  for (let i = 0; i < frames; i++) {
    const white = rng() * 2 - 1;
    const hp = white - prev;
    prev = white;
    lp += 0.42 * (hp - lp);
    const attack = i < attackFrames ? i / attackFrames : 1;
    const v = (useLp ? lp : hp) * attack * env * scale;
    left[startFrame + i] += v * gL;
    right[startFrame + i] += v * gR;
    env *= envMul;
  }
}

export function renderBassNote(
  left: Float32Array,
  right: Float32Array,
  startFrame: number,
  durationSec: number,
  sampleRate: number,
  freq: number,
  velocity: number,
  role: StructuralStylePreset["instrumentRoles"]["bassStyle"],
): void {
  const frames = Math.min(left.length - startFrame, Math.ceil(durationSec * sampleRate));
  if (frames <= 0) return;

  const decayTau =
    role === "upright"
      ? 0.34
      : role === "walking-chromatic"
        ? 0.38
        : role === "muted-sub"
          ? 0.55
          : role === "choppy-pump"
            ? 0.18
            : 0.24;
  const attackFrames = Math.max(1, Math.round((role === "muted-sub" ? 0.012 : 0.004) * sampleRate));
  const phaseInc = (TWO_PI * freq) / sampleRate;
  const envMul = Math.exp(-1 / (decayTau * sampleRate));
  const filtMul = Math.exp(-1 / (0.055 * sampleRate));
  const outBase =
    0.70710678 *
    (role === "upright" || role === "walking-chromatic"
      ? 0.38
      : role === "muted-sub"
        ? 0.4
        : role === "disco-octave" || role === "octave-bossa"
          ? 0.3
          : 0.28) *
    velocity;
  let phase = 0;
  let lp = 0;
  let env = 1;
  let filtEnv = 1;

  for (let i = 0; i < frames; i++) {
    phase += phaseInc;
    if (phase >= TWO_PI) phase -= TWO_PI;
    const attack = i < attackFrames ? i / attackFrames : 1;
    const tailFade = frames - i < 120 ? (frames - i) / 120 : 1;

    let raw = 0;
    let alpha = 0.08;
    if (role === "upright" || role === "walking-chromatic") {
      raw = Math.sin(phase) * 0.72 + Math.sin(phase * 2) * 0.22 + fastTriangle(phase) * 0.18;
      alpha = 0.06 + 0.14 * filtEnv;
    } else if (role === "muted-sub") {
      raw = Math.sin(phase) * 0.86 + Math.sin(phase * 2) * 0.14;
      alpha = 0.045;
    } else if (role === "disco-octave" || role === "octave-bossa") {
      const saw = phase * INV_TWO_PI * 2 - 1;
      raw = saw * 0.42 + fastTriangle(phase) * 0.38 + Math.sin(phase) * 0.32;
      alpha = 0.08 + 0.28 * filtEnv;
    } else {
      const saw = phase * INV_TWO_PI * 2 - 1;
      raw = saw * 0.6 + Math.sin(phase) * 0.4;
      alpha = 0.1 + 0.34 * filtEnv;
    }
    lp += alpha * (raw - lp);
    const v = lp * env * attack * tailFade * outBase;
    left[startFrame + i] += v;
    right[startFrame + i] += v;
    env *= envMul;
    filtEnv *= filtMul;
  }
}

export function renderChordVoice(
  left: Float32Array,
  right: Float32Array,
  startFrame: number,
  durationSec: number,
  sampleRate: number,
  midiNotes: readonly number[],
  velocity: number,
  role: StructuralStylePreset["instrumentRoles"]["compStyle"],
  delayBufL: Float32Array,
  delayBufR: Float32Array,
  delayFramesL: number,
  delayFramesR: number,
): void {
  const voiceCount = Math.max(1, midiNotes.length);
  const perNoteGain = 1 / Math.sqrt(voiceCount);

  for (let n = 0; n < midiNotes.length; n++) {
    const freq = midiToHz(midiNotes[n]);
    const arpeggioOffset =
      role === "nylon-arpeggio" ? Math.floor(n * 0.11 * sampleRate) : 0;
    const noteStart = startFrame + arpeggioOffset;
    const frames = Math.min(left.length - noteStart, Math.ceil(durationSec * sampleRate));
    if (frames <= 0) continue;

    const pan = midiNotes.length > 1 ? ((n / (midiNotes.length - 1)) - 0.5) * 0.72 : 0;
    const [gL, gR] = panGains(pan);
    const phaseInc = (TWO_PI * freq) / sampleRate;
    const scaleGain = velocity * perNoteGain;
    let phase = 0;
    let lp = 0;

    if (role === "nylon-arpeggio" || role === "plucked-syncopated") {
      const attackFrames = Math.max(1, Math.round(0.003 * sampleRate));
      const envMul = Math.exp(-1 / ((role === "nylon-arpeggio" ? 0.55 : 0.28) * sampleRate));
      const h2Mul = Math.exp(-1 / (0.18 * sampleRate));
      const h3Mul = Math.exp(-1 / (0.09 * sampleRate));
      let env = 1;
      let h2 = 1;
      let h3 = 1;
      for (let i = 0; i < frames; i++) {
        phase += phaseInc;
        const attack = i < attackFrames ? i / attackFrames : 1;
        const tailFade = frames - i < 200 ? (frames - i) / 200 : 1;
        const body =
          Math.sin(phase) * 0.65 +
          Math.sin(phase * 2) * 0.26 * h2 +
          Math.sin(phase * 3) * 0.12 * h3;
        const sample = body * env * attack * tailFade * 0.26 * scaleGain;
        left[noteStart + i] += sample * gL;
        right[noteStart + i] += sample * gR;
        env *= envMul;
        h2 *= h2Mul;
        h3 *= h3Mul;
      }
    } else if (role === "rhodes-stabs" || role === "epiano-sidechain") {
      const attackFrames = Math.max(1, Math.round(0.004 * sampleRate));
      const envMul = Math.exp(-1 / ((role === "epiano-sidechain" ? 0.68 : 0.42) * sampleRate));
      const fmMul = Math.exp(-1 / (0.08 * sampleRate));
      const bellMul = Math.exp(-1 / (0.045 * sampleRate));
      const tremInc = (TWO_PI * 4.2) / sampleRate;
      let env = 1;
      let fmEnv = 1;
      let bellEnv = 1;
      let tremPhase = 0;
      for (let i = 0; i < frames; i++) {
        phase += phaseInc;
        tremPhase += tremInc;
        const attack = i < attackFrames ? i / attackFrames : 1;
        const tailFade = frames - i < 200 ? (frames - i) / 200 : 1;
        const trem = 1 + 0.08 * Math.sin(tremPhase);
        const tine = Math.sin(phase + 1.6 * fmEnv * Math.sin(phase * 2));
        const bell = Math.sin(phase * 7) * 0.08 * bellEnv;
        const sample = (tine * 0.8 + bell) * trem * env * attack * tailFade * 0.22 * scaleGain;
        left[noteStart + i] += sample * gL;
        right[noteStart + i] += sample * gR;
        env *= envMul;
        fmEnv *= fmMul;
        bellEnv *= bellMul;
      }
    } else if (role === "choppy-filtered-chords") {
      const attackFrames = Math.max(1, Math.round(0.005 * sampleRate));
      const envMul = Math.exp(-1 / (0.2 * sampleRate));
      const filtMul = Math.exp(-1 / (0.08 * sampleRate));
      let phase2 = 0;
      const phaseInc2 = phaseInc * 1.004;
      let env = 1;
      let filtEnv = 1;
      for (let i = 0; i < frames; i++) {
        phase += phaseInc;
        if (phase >= TWO_PI) phase -= TWO_PI;
        phase2 += phaseInc2;
        if (phase2 >= TWO_PI) phase2 -= TWO_PI;
        const attack = i < attackFrames ? i / attackFrames : 1;
        const tailFade = frames - i < 200 ? (frames - i) / 200 : 1;
        const raw = (phase + phase2) * INV_TWO_PI - 1;
        lp += (0.09 + 0.26 * filtEnv) * (raw - lp);
        const sample = lp * env * attack * tailFade * 0.24 * scaleGain;
        left[noteStart + i] += sample * gL;
        right[noteStart + i] += sample * gR;
        env *= envMul;
        filtEnv *= filtMul;
      }
    } else {
      // dub-min9-stabs -> feed stereo ping-pong delay buffers
      const attackFrames = Math.max(1, Math.round(0.004 * sampleRate));
      const envMul = Math.exp(-1 / (0.16 * sampleRate));
      let env = 1;
      for (let i = 0; i < frames; i++) {
        phase += phaseInc;
        if (phase >= TWO_PI) phase -= TWO_PI;
        const attack = i < attackFrames ? i / attackFrames : 1;
        const tailFade = frames - i < 200 ? (frames - i) / 200 : 1;
        const saw = phase * INV_TWO_PI * 2 - 1;
        const raw = Math.sin(phase) * 0.55 + saw * 0.45;
        lp += 0.18 * (raw - lp);
        const sample = lp * env * attack * tailFade * 0.22 * scaleGain;
        const idx = noteStart + i;
        left[idx] += sample * gL;
        right[idx] += sample * gR;
        if (idx + delayFramesL < delayBufL.length) delayBufL[idx + delayFramesL] += sample * 0.52;
        if (idx + delayFramesR < delayBufR.length) delayBufR[idx + delayFramesR] += sample * 0.36;
        env *= envMul;
      }
    }
  }
}

export function renderPadOrMotif(
  left: Float32Array,
  right: Float32Array,
  startFrame: number,
  durationSec: number,
  sampleRate: number,
  midiNotes: readonly number[],
  velocity: number,
  role: StructuralStylePreset["instrumentRoles"]["melodicRole"],
  isMotifNote: boolean,
): void {
  const frames = Math.min(left.length - startFrame, Math.ceil(durationSec * sampleRate));
  if (frames <= 0) return;

  if (isMotifNote) {
    const freq = midiToHz(midiNotes[0]);
    const [gL, gR] = panGains(0.12);
    const phaseInc = (TWO_PI * freq) / sampleRate;
    const vibInc = (TWO_PI * 5.1) / sampleRate;
    const attackFrames = Math.max(1, Math.round((role === "airy-flute-pad" ? 0.045 : 0.025) * sampleRate));
    const envMul = Math.exp(-1 / (Math.max(0.25, durationSec * 0.9) * sampleRate));
    const pianoMul = Math.exp(-1 / (0.45 * sampleRate));
    const scale = 0.16 * velocity;
    let phase = 0;
    let vibPhase = 0;
    let env = 1;
    let pianoEnv = 1;
    for (let i = 0; i < frames; i++) {
      vibPhase += vibInc;
      const vib = 1 + 0.003 * Math.sin(vibPhase);
      phase += phaseInc * vib;
      const attack = i < attackFrames ? i / attackFrames : 1;
      const release = frames - i < 800 ? (frames - i) / 800 : 1;
      let s = 0;
      if (role === "woodwind-motif") {
        s = Math.sin(phase) * 0.7 + Math.sin(phase * 3) * 0.22 + Math.sin(phase * 5) * 0.07;
      } else if (role === "airy-flute-pad") {
        s = Math.sin(phase) * 0.8 + Math.sin(phase * 2) * 0.14;
      } else if (role === "string-swell-piano") {
        s = (Math.sin(phase) * 0.65 + Math.sin(phase * 2) * 0.24 + Math.sin(phase * 3) * 0.1) * pianoEnv;
        pianoEnv *= pianoMul;
      } else {
        s = Math.sin(phase) * 0.58 + Math.sin(phase * 2) * 0.28 + Math.sin(phase * 3) * 0.1;
      }
      const v = s * env * attack * release * scale;
      left[startFrame + i] += v * gL;
      right[startFrame + i] += v * gR;
      env *= envMul;
    }
    return;
  }

  // Lush sustained ensemble pad across chord voicings (trig-free fastTriangle!)
  const gainPerNote = (0.075 / Math.sqrt(Math.max(1, midiNotes.length))) * velocity;
  const alpha = role === "ambient-dub-pad" ? 0.055 : 0.11;
  const attackFrames = Math.max(1, Math.round(Math.min(0.45, durationSec * 0.22) * sampleRate));
  const releaseFrames = Math.max(1, Math.round(Math.min(0.55, durationSec * 0.26) * sampleRate));
  const isSwell = role === "string-swell-piano";

  for (let n = 0; n < midiNotes.length; n++) {
    const baseFreq = midiToHz(midiNotes[n]);
    const detune = (n % 2 === 0 ? 1 : -1) * 0.0032;
    const pan = midiNotes.length > 1 ? ((n / (midiNotes.length - 1)) - 0.5) * 0.85 : 0;
    const [gL, gR] = panGains(pan);
    const inc1 = (TWO_PI * baseFreq * (1 - detune)) / sampleRate;
    const inc2 = (TWO_PI * baseFreq * (1 + detune)) / sampleRate;
    let p1 = 0;
    let p2 = 0;
    let lp = 0;

    for (let i = 0; i < frames; i++) {
      const swell = isSwell ? 0.55 + 0.45 * (i / frames) : 1.0;
      const attack = i < attackFrames ? i / attackFrames : 1;
      const rem = frames - i;
      const release = rem < releaseFrames ? rem / releaseFrames : 1;
      p1 += inc1;
      if (p1 >= TWO_PI) p1 -= TWO_PI;
      p2 += inc2;
      if (p2 >= TWO_PI) p2 -= TWO_PI;
      const raw = (fastTriangle(p1) + fastTriangle(p2)) * 0.5;
      lp += alpha * (raw - lp);
      const v = lp * attack * release * swell * gainPerNote;
      left[startFrame + i] += v * gL;
      right[startFrame + i] += v * gR;
    }
  }
}

export function applySvfSweep(
  buf: Float32Array,
  sampleRate: number,
  hpfHz: number,
  lpfStartHz: number,
  lpfEndHz: number,
  energy: number,
): void {
  const n = buf.length;
  if (n === 0) return;

  // Gentle 1-pole HPF
  const safeHpf = clamp(hpfHz, 15, 1800);
  const rcH = 1 / (2 * Math.PI * safeHpf);
  const dt = 1 / sampleRate;
  const alphaH = rcH / (rcH + dt);
  let hPrevIn = 0;
  let hPrevOut = 0;

  // Chamberlin 2-pole resonant LPF
  let low = 0;
  let band = 0;
  const qDamp = 0.72; // moderate musical resonance (never self-oscillates)

  const energyScale = 0.55 + energy * 0.55;
  const maxCutoff = Math.min(18000, sampleRate * 0.42);
  const startSafe = Math.max(120, lpfStartHz);
  const ratio = Math.max(120, lpfEndHz) / startSafe;
  let f = 0.2;

  for (let i = 0; i < n; i++) {
    if ((i & 31) === 0) {
      const frac = i / Math.max(1, n - 1);
      const cutoffHz = clamp(startSafe * Math.pow(ratio, frac) * energyScale, 180, maxCutoff);
      f = Math.min(0.68, 2 * Math.sin((Math.PI * cutoffHz) / sampleRate));
    }
    const x = buf[i];
    const hp = alphaH * (hPrevOut + x - hPrevIn);
    hPrevIn = x;
    hPrevOut = hp;

    low += f * band;
    const high = hp - low - qDamp * band;
    band += f * high;
    buf[i] = Number.isFinite(low) ? low : 0;
  }
}

export function extractStereoPeaks(
  left: Float32Array,
  right: Float32Array,
  bars = 96,
): number[] {
  const total = Math.min(left.length, right.length);
  if (total === 0 || bars <= 0) return new Array<number>(Math.max(0, bars)).fill(0);
  const blockSize = Math.max(1, Math.floor(total / bars));
  const peaks = new Array<number>(bars).fill(0);
  let maxPeak = 0;
  for (let i = 0; i < bars; i++) {
    const start = i * blockSize;
    const end = i === bars - 1 ? total : Math.min(total, start + blockSize);
    let p = 0;
    for (let j = start; j < end; j++) {
      const a = Math.max(Math.abs(left[j]), Math.abs(right[j]));
      if (a > p) p = a;
    }
    peaks[i] = p;
    if (p > maxPeak) maxPeak = p;
  }
  const scale = maxPeak > 0.01 ? maxPeak : 1;
  return peaks.map((p) => Math.min(1, p / scale));
}

export function pcmToWavBytes(
  left: Float32Array,
  right: Float32Array,
  sampleRate: number,
): Uint8Array {
  const numFrames = Math.min(left.length, right.length);
  const numChannels = 2;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = numFrames * blockAlign;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeAscii = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };
  writeAscii(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(8, "WAVE");
  writeAscii(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeAscii(36, "data");
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    const l = clamp(Number.isFinite(left[i]) ? left[i] : 0, -1, 1);
    const r = clamp(Number.isFinite(right[i]) ? right[i] : 0, -1, 1);
    view.setInt16(offset, l < 0 ? l * 0x8000 : l * 0x7fff, true);
    view.setInt16(offset + 2, r < 0 ? r * 0x8000 : r * 0x7fff, true);
    offset += 4;
  }
  return new Uint8Array(buffer);
}

export function buildPresetPrompt(
  preset: StructuralStylePreset,
  params: {
    readonly section: SectionId;
    readonly bpm: number;
    readonly key: string;
    readonly swingPercent: number;
  },
): string {
  const sectionLabel = preset.sectionPlan[params.section].labelEn.toLowerCase();
  const base = `${preset.generationPromptTemplate}, ${sectionLabel} section, ${Math.round(params.bpm)} BPM, ${params.key}, ${Math.round(params.swingPercent)}% swing`;
  const trimmed = base.length > 280 ? base.slice(0, 280).trim() : base;
  if (hasForbiddenCopyrightTerm(trimmed)) {
    throw new Error(`Rights violation (JUN-1837): forbidden term in generated prompt for ${preset.presetId}`);
  }
  return trimmed;
}

export function renderProceduralPreset(params: ProceduralRenderParams): ProceduralRenderResult {
  const preset = getStylePreset(params.presetId);
  const sectionCfg = preset.sectionPlan[params.section];
  const sampleRate = Math.round(clamp(params.sampleRate ?? 44100, 16000, 96000));
  const bpm = Math.round(clamp(params.bpm ?? preset.defaultBpm, 60, 190) * 10) / 10;
  const swingPercent = Math.round(clamp(params.swingPercent ?? preset.swingPercent, 50, 68) * 10) / 10;
  const bars: 4 | 8 | 16 = params.bars === 8 || params.bars === 16 ? params.bars : 4;
  const energy = Math.round(clamp(params.energy ?? 0.72, 0.1, 1.0) * 1000) / 1000;
  const seed =
    typeof params.seed === "number" && Number.isInteger(params.seed) && params.seed >= 0
      ? params.seed % 2_147_483_647
      : 5114;
  const { rootMidi, keyLabel, minor } = parseKeyToMidi(params.key, preset.defaultKey);

  const stepsPerBar = preset.drumPattern.stepsPerBar; // 12 for 3/4, 16 for 4/4
  const stepDurSec = 60 / bpm / 4; // 16th-note grid
  const barDurSec = stepsPerBar * stepDurSec;
  const durationSec = bars * barDurSec;
  const frameCount = Math.max(1, Math.round(durationSec * sampleRate));

  const drumL = new Float32Array(frameCount);
  const drumR = new Float32Array(frameCount);
  const musicL = new Float32Array(frameCount);
  const musicR = new Float32Array(frameCount);
  const delayBufL = new Float32Array(frameCount);
  const delayBufR = new Float32Array(frameCount);
  const delayFramesL = Math.round(stepDurSec * 3 * sampleRate);
  const delayFramesR = Math.round(stepDurSec * 2 * sampleRate);

  const rng = mulberry32(seed);
  const swingRatio = ((swingPercent - 50) / 50) * 0.72;
  const stepStartSec = (barIdx: number, stepIdx: number) => {
    const base = (barIdx * stepsPerBar + stepIdx) * stepDurSec;
    const offset = stepIdx % 2 === 1 ? swingRatio * stepDurSec : 0;
    return Math.max(0, base + offset);
  };

  // Derive original scale intervals for procedural motif generation (zero copyrighted melodies).
  const scaleIntervals = minor ? [0, 2, 3, 5, 7, 8, 10, 12] : [0, 2, 4, 5, 7, 9, 11, 12];

  // Comping step schedules per preset role
  const compSteps =
    preset.instrumentRoles.compStyle === "nylon-arpeggio"
      ? [0, 6]
      : preset.instrumentRoles.compStyle === "plucked-syncopated"
        ? [0, 3, 6, 10, 13]
        : preset.instrumentRoles.compStyle === "rhodes-stabs"
          ? [0, 6, 12]
          : preset.instrumentRoles.compStyle === "epiano-sidechain"
            ? [0, 8]
            : preset.instrumentRoles.compStyle === "choppy-filtered-chords"
              ? [0, 2, 4, 6, 8, 10, 12, 14]
              : [3, 11]; // dub-min9-stabs

  for (let bar = 0; bar < bars; bar++) {
    const chord = preset.chordProgressionDegrees[bar % preset.chordProgressionDegrees.length];
    const barStart = bar * barDurSec;
    const chordMidi = chord.intervals.map((iv) => rootMidi + 12 + chord.rootSemitones + iv);
    const padMidi = chord.intervals.slice(0, 4).map((iv) => rootMidi + 12 + chord.rootSemitones + iv);

    // Layer 6a: Pad bed
    renderPadOrMotif(
      musicL,
      musicR,
      Math.round(barStart * sampleRate),
      barDurSec,
      sampleRate,
      padMidi,
      sectionCfg.padGain * (0.62 + energy * 0.45),
      preset.instrumentRoles.melodicRole,
      false,
    );

    // Step sequencer loop (12 steps for 3/4, 16 steps for 4/4)
    for (let s = 0; s < stepsPerBar; s++) {
      const tSec = stepStartSec(bar, s);
      const frame = Math.round(tSec * sampleRate);

      // Layer 1: Kick / low pulse (gated by sectionCfg.kickEnabled!)
      const kVel = preset.drumPattern.kick[s] ?? 0;
      if (sectionCfg.kickEnabled && kVel > 0) {
        renderKick(
          drumL,
          drumR,
          frame,
          sampleRate,
          kVel * (0.72 + energy * 0.35),
          preset.instrumentRoles.lowPulse,
        );
      }

      // Layer 2: Rim / clap / clave / pandeiro accent
      const rVel = preset.drumPattern.snareRim[s] ?? 0;
      if (rVel > 0 && (sectionCfg.kickEnabled || params.section === "build" || s % 4 !== 0)) {
        renderPercAccent(
          drumL,
          drumR,
          frame,
          sampleRate,
          rVel * (sectionCfg.kickEnabled ? 0.95 : 0.48) * (0.7 + energy * 0.35),
          preset.instrumentRoles.percAccent,
          rng,
        );
      }

      // Layer 3: Swung shaker / hi-hat
      const hVel = preset.drumPattern.hatShaker[s] ?? 0;
      if (hVel > 0) {
        const isOpen = hVel >= 0.85;
        renderTopPerc(
          drumL,
          drumR,
          frame,
          sampleRate,
          hVel * (sectionCfg.kickEnabled ? 0.9 : 0.55) * (0.65 + energy * 0.38),
          preset.instrumentRoles.topPerc,
          isOpen,
          rng,
        );
      }

      // Subtle accent percussion hit
      const aVel = preset.drumPattern.accentPerc[s] ?? 0;
      if (aVel > 0 && sectionCfg.kickEnabled) {
        renderTopPerc(
          drumL,
          drumR,
          frame,
          sampleRate,
          aVel * 0.6 * (0.65 + energy * 0.35),
          "shaker-swing",
          false,
          rng,
        );
      }

      // Layer 4: Bassline
      if (sectionCfg.kickEnabled || params.section === "build" || params.section === "intro") {
        const bassGain = sectionCfg.kickEnabled ? 0.95 : 0.36;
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
        } else if (preset.instrumentRoles.bassStyle === "octave-bossa" || preset.instrumentRoles.bassStyle === "disco-octave") {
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
            musicL,
            musicR,
            frame,
            bassDur,
            sampleRate,
            midiToHz(bassMidi),
            bassGain * (0.68 + energy * 0.35),
            preset.instrumentRoles.bassStyle,
          );
        }
      }

      // Layer 5: Comping / chord stabs / arpeggios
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
          musicL,
          musicR,
          frame,
          compDur,
          sampleRate,
          chordMidi,
          (0.66 + energy * 0.38) * sectionCfg.energyGain,
          preset.instrumentRoles.compStyle,
          delayBufL,
          delayBufR,
          delayFramesL,
          delayFramesR,
        );
      }

      // Layer 6b: Original seed-driven melodic motif / break piano notes
      if (s % 2 === 0 && rng() < sectionCfg.leadDensity * 0.48) {
        const scaleDeg = scaleIntervals[Math.floor(rng() * scaleIntervals.length)];
        const noteMidi = rootMidi + 24 + scaleDeg;
        const noteDur = stepDurSec * (rng() > 0.5 ? 3.2 : 1.8);
        renderPadOrMotif(
          musicL,
          musicR,
          frame,
          noteDur,
          sampleRate,
          [noteMidi],
          0.72 * sectionCfg.energyGain * (0.65 + energy * 0.35),
          preset.instrumentRoles.melodicRole,
          true,
        );
      }
    }
  }

  // Mix damped feedback delay for dub-min9-stabs
  let dLpL = 0;
  let dLpR = 0;
  for (let i = 0; i < frameCount; i++) {
    const inL = delayBufL[i];
    const inR = delayBufR[i];
    dLpL += 0.24 * (inL - dLpL);
    dLpR += 0.24 * (inR - dLpR);
    musicL[i] += dLpL;
    musicR[i] += dLpR;
    if (i + delayFramesL < frameCount) delayBufR[i + delayFramesL] += dLpL * 0.32;
    if (i + delayFramesR < frameCount) delayBufL[i + delayFramesR] += dLpR * 0.32;
  }

  // Apply quarter-note sidechain pump on music bus when configured
  if (sectionCfg.sidechainDepth > 0 && sectionCfg.kickEnabled) {
    const beatFrames = Math.max(1, Math.round((60 / bpm) * sampleRate));
    const depth = sectionCfg.sidechainDepth;
    for (let i = 0; i < frameCount; i++) {
      const phase = (i % beatFrames) / beatFrames;
      const duck = 1 - depth * Math.exp(-phase * 5.2);
      musicL[i] *= duck;
      musicR[i] *= duck;
    }
  }

  // Apply section HPF + resonant LPF sweep to the musical bus (keeping kick punch clean)
  applySvfSweep(
    musicL,
    sampleRate,
    sectionCfg.hpfCutoffHz,
    sectionCfg.filterCutoffStartHz,
    sectionCfg.filterCutoffEndHz,
    energy,
  );
  applySvfSweep(
    musicR,
    sampleRate,
    sectionCfg.hpfCutoffHz,
    sectionCfg.filterCutoffStartHz,
    sectionCfg.filterCutoffEndHz,
    energy,
  );

  // Sum buses with section energy scaling + soft saturation
  const left = new Float32Array(frameCount);
  const right = new Float32Array(frameCount);
  const busScale = sectionCfg.energyGain;
  let peakRaw = 0;
  for (let i = 0; i < frameCount; i++) {
    const l = Math.tanh((musicL[i] + drumL[i]) * busScale * 1.15);
    const r = Math.tanh((musicR[i] + drumR[i]) * busScale * 1.15);
    left[i] = l;
    right[i] = r;
    const absMax = Math.max(Math.abs(l), Math.abs(r));
    if (absMax > peakRaw) peakRaw = absMax;
  }

  // Peak normalize safely without erasing section dynamics (only boost if too loud or tiny)
  const normScale = peakRaw > 0.86 ? 0.86 / peakRaw : peakRaw > 0 && peakRaw < 0.25 ? 0.25 / peakRaw : 1.0;

  // Apply click-free 5ms fade-in + 8ms fade-out raised-cosine edges
  const fadeIn = Math.min(Math.floor(frameCount / 4), Math.round(0.005 * sampleRate));
  const fadeOut = Math.min(Math.floor(frameCount / 4), Math.round(0.008 * sampleRate));

  let sumSq = 0;
  let peakAbs = 0;
  let hpEnergy = 0;
  let prevMono = 0;
  let hpState = 0;
  for (let i = 0; i < frameCount; i++) {
    let env = 1;
    if (i < fadeIn) env = 0.5 - 0.5 * Math.cos((Math.PI * i) / Math.max(1, fadeIn));
    else if (i >= frameCount - fadeOut) {
      const rem = frameCount - 1 - i;
      env = 0.5 - 0.5 * Math.cos((Math.PI * rem) / Math.max(1, fadeOut));
    }
    const l = left[i] * normScale * env;
    const r = right[i] * normScale * env;
    left[i] = l;
    right[i] = r;
    const mono = (l + r) * 0.5;
    sumSq += (l * l + r * r) * 0.5;
    const ap = Math.max(Math.abs(l), Math.abs(r));
    if (ap > peakAbs) peakAbs = ap;
    hpState = 0.82 * (hpState + mono - prevMono);
    prevMono = mono;
    hpEnergy += hpState * hpState;
  }

  const rmsLinear = Math.sqrt(sumSq / frameCount);
  const totalEnergy = Math.max(sumSq, 1e-12);
  const spectralBrightnessRatio = clamp(hpEnergy / totalEnergy, 0, 1);

  return {
    presetId: preset.presetId,
    section: params.section,
    timeSignature: preset.timeSignature,
    beatsPerBar: preset.beatsPerBar,
    bpm,
    key: keyLabel,
    swingPercent,
    bars,
    energy,
    seed,
    sampleRate,
    durationSec: Math.round((frameCount / sampleRate) * 1000) / 1000,
    frameCount,
    left,
    right,
    rmsLinear: Math.round(rmsLinear * 10000) / 10000,
    peakAbs: Math.round(peakAbs * 10000) / 10000,
    spectralBrightnessRatio: Math.round(spectralBrightnessRatio * 10000) / 10000,
    rightsStatus: RIGHTS_STATUS_ORIGINAL,
    usesCopyrightedSamplesOrMelodies: false,
    officialEndorsement: false,
    generationPrompt: buildPresetPrompt(preset, {
      section: params.section,
      bpm,
      key: keyLabel,
      swingPercent,
    }),
  };
}
