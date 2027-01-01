/**
 * Local WebAudio 2-deck DJ engine for KAMI DJ (AWAI-5012).
 *
 * - Deck A (Room Input): synthetic room-loop, local microphone (isolated from
 *   destination to avoid feedback), or user-selected local audio file.
 * - Deck B (Generated Audio): loopback MusicGen WAV or explicitly labeled
 *   Offline Synth Preview (never pretends to be MusicGen).
 * - Equal-power crossfader, exponential lowpass filter (200 Hz - 18 kHz),
 *   BPM sync playbackRate clamped [0.75, 1.35], loop toggle, master gain.
 * - Strict teardown on stop, error, and beforeunload. Zero raw audio upload.
 */

import {
  buildFeatureSnapshot,
  detectTransition,
  equalPowerGains,
  rmsLinear,
  spectralFeatures,
  type FeatureSnapshot,
  type GenerationProposalModel,
  type SourceMode,
  type TransitionAlert,
} from "./dsp";
import {
  RIGHTS_STATUS_ORIGINAL,
  type RightsStatus,
  type SectionId,
  type StylePresetId,
} from "@kami-daw/osdk-presets";
import {
  extractStereoPeaks,
  pcmToWavBytes,
  renderProceduralPreset,
  type ProceduralRenderParams,
} from "./proceduralSynth";

export type DeckBOrigin = "procedural-synth" | "offline-synth" | "loopback-bridge";

export interface LoadedDeckBTrack {
  readonly id: string;
  readonly label: string;
  readonly origin: DeckBOrigin;
  readonly model: string;
  readonly durationSec: number;
  readonly sampleRate: number;
  readonly bpm: number | null;
  readonly key: string | null;
  readonly seed: number;
  readonly prompt: string;
  readonly sha256: string | null;
  readonly peaks: readonly number[];
  readonly wavBlob: Blob;
  readonly buffer: AudioBuffer;
  readonly createdAt: string;
  readonly elapsedSec: number | null;
  readonly presetId?: StylePresetId;
  readonly section?: SectionId;
  readonly timeSignature?: "3/4" | "4/4";
  readonly swingPercent?: number;
  readonly bars?: 4 | 8 | 16;
  readonly targetDeck?: "A" | "B";
  readonly rightsStatus: RightsStatus;
  readonly usesCopyrightedSamplesOrMelodies: false;
  readonly officialEndorsement: false;
}

export interface EngineCallbacks {
  readonly onSnapshot: (snapshot: FeatureSnapshot, alert: TransitionAlert, beatPhase: number) => void;
  readonly onContextState: (state: AudioContextState | "closed") => void;
  readonly onDeckBPosition: (progress01: number, playing: boolean) => void;
  readonly onDeckAPosition?: (progress01: number, playing: boolean) => void;
  readonly onError: (message: string) => void;
}

const POLL_MS = 40;
const ONSET_LOW_RMS_MIN = 0.024;
const ONSET_LOW_DELTA_MIN = 0.012;
const ONSET_RMS_FALLBACK_MIN = 0.025;
const ONSET_DELTA_FALLBACK_MIN = 0.014;
const ONSET_REFRACTORY_SEC = 0.34;
const ONSET_WINDOW_SEC = 10.0;
const BASELINE_WINDOW_SIZE = 12;

const NOTE_FREQS: Record<string, number> = {
  C: 130.81,
  "C#": 138.59,
  D: 146.83,
  "D#": 155.56,
  E: 164.81,
  F: 174.61,
  "F#": 185.0,
  G: 196.0,
  "G#": 207.65,
  A: 220.0,
  "A#": 233.08,
  B: 246.94,
};

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function parseRootAndMode(keyLabel: string | null): { rootFreq: number; minor: boolean } {
  if (!keyLabel) return { rootFreq: NOTE_FREQS.D, minor: true };
  const parts = keyLabel.trim().split(/\s+/);
  const root = parts[0] ?? "D";
  const mode = (parts[1] ?? "minor").toLowerCase();
  return { rootFreq: NOTE_FREQS[root] ?? NOTE_FREQS.D, minor: mode.startsWith("min") };
}

export function extractWaveformPeaks(buffer: AudioBuffer, bars = 96): number[] {
  const ch0 = buffer.getChannelData(0);
  const total = ch0.length;
  if (total === 0 || bars <= 0) return new Array<number>(Math.max(0, bars)).fill(0);
  const blockSize = Math.max(1, Math.floor(total / bars));
  const peaks = new Array<number>(bars).fill(0);
  let maxPeak = 0;
  for (let i = 0; i < bars; i++) {
    const start = i * blockSize;
    const end = i === bars - 1 ? total : Math.min(total, start + blockSize);
    let p = 0;
    for (let j = start; j < end; j++) {
      const a = Math.abs(ch0[j]);
      if (a > p) p = a;
    }
    peaks[i] = p;
    if (p > maxPeak) maxPeak = p;
  }
  const scale = maxPeak > 0.01 ? maxPeak : 1;
  return peaks.map((p) => Math.min(1, p / scale));
}

export function audioBufferToWavBlob(buffer: AudioBuffer): Blob {
  const numChannels = Math.min(2, Math.max(1, buffer.numberOfChannels));
  const sampleRate = buffer.sampleRate;
  const numFrames = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = numFrames * blockAlign;
  const arrayBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuffer);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataSize, true);

  const channels = Array.from({ length: numChannels }, (_, c) => buffer.getChannelData(c));
  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    for (let c = 0; c < numChannels; c++) {
      const sample = Math.max(-1, Math.min(1, channels[c][i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([arrayBuffer], { type: "audio/wav" });
}

/**
 * Create a deterministic 8-bar D-minor 120 BPM room groove for local simulation
 * (and automated E2E verification without requiring hardware mic input).
 */
async function renderRoomLoopBuffer(sampleRate = 44100): Promise<AudioBuffer> {
  const bpm = 120;
  const beatSec = 60 / bpm;
  const totalBeats = 16; // 4 bars = 8.0s loop
  const durationSec = totalBeats * beatSec;
  const offline = new OfflineAudioContext(2, Math.ceil(durationSec * sampleRate), sampleRate);

  const master = offline.createGain();
  master.gain.value = 0.72;
  master.connect(offline.destination);

  // Warm D minor 9th chord pad across bars
  const chordRoots = [146.83, 146.83, 174.61, 130.81]; // D3, D3, F3, C3
  const thirdRatios = [Math.pow(2, 3 / 12), Math.pow(2, 3 / 12), Math.pow(2, 4 / 12), Math.pow(2, 4 / 12)];
  for (let bar = 0; bar < 4; bar++) {
    const start = bar * 4 * beatSec;
    const len = 4 * beatSec;
    const root = chordRoots[bar];
    const freqs = [root, root * thirdRatios[bar], root * Math.pow(2, 7 / 12)];
    for (const f of freqs) {
      const osc = offline.createOscillator();
      const padFilter = offline.createBiquadFilter();
      const padGain = offline.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(f, start);
      padFilter.type = "lowpass";
      padFilter.frequency.setValueAtTime(bar % 2 === 0 ? 1150 : 1650, start);
      padGain.gain.setValueAtTime(0.0001, start);
      padGain.gain.linearRampToValueAtTime(0.085, start + 0.15);
      padGain.gain.setValueAtTime(0.075, start + len - 0.18);
      padGain.gain.linearRampToValueAtTime(0.0001, start + len);
      osc.connect(padFilter).connect(padGain).connect(master);
      osc.start(start);
      osc.stop(start + len);
    }
  }

  // Four-on-the-floor kick + offbeat soft hat + bass pulse
  const noiseBuf = offline.createBuffer(1, Math.ceil(0.08 * sampleRate), sampleRate);
  const nd = noiseBuf.getChannelData(0);
  const rng = mulberry32(5008);
  for (let i = 0; i < nd.length; i++) nd[i] = rng() * 2 - 1;

  for (let beat = 0; beat < totalBeats; beat++) {
    const t = beat * beatSec;
    // Kick
    const osc = offline.createOscillator();
    const g = offline.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(48, t + 0.11);
    g.gain.setValueAtTime(0.68, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
    osc.connect(g).connect(master);
    osc.start(t);
    osc.stop(t + 0.26);

    // Offbeat hat
    const hatT = t + beatSec * 0.5;
    const hat = offline.createBufferSource();
    hat.buffer = noiseBuf;
    const hp = offline.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.setValueAtTime(5800, hatT);
    const hg = offline.createGain();
    hg.gain.setValueAtTime(0.14, hatT);
    hg.gain.exponentialRampToValueAtTime(0.0001, hatT + 0.06);
    hat.connect(hp).connect(hg).connect(master);
    hat.start(hatT);
    hat.stop(hatT + 0.07);

    // Syncopated D minor bass pluck
    const bassFreq = beat >= 8 && beat < 12 ? 87.31 : beat >= 12 ? 65.41 : 73.42;
    const bassT = t + beatSec * 0.5;
    const bOsc = offline.createOscillator();
    const bFilter = offline.createBiquadFilter();
    const bGain = offline.createGain();
    bOsc.type = "sawtooth";
    bOsc.frequency.setValueAtTime(bassFreq, bassT);
    bFilter.type = "lowpass";
    bFilter.frequency.setValueAtTime(360, bassT);
    bGain.gain.setValueAtTime(0.18, bassT);
    bGain.gain.exponentialRampToValueAtTime(0.0001, bassT + 0.2);
    bOsc.connect(bFilter).connect(bGain).connect(master);
    bOsc.start(bassT);
    bOsc.stop(bassT + 0.22);
  }

  return offline.startRendering();
}

/**
 * Deterministic Offline Synth Preview — explicitly NOT MusicGen.
 * Lets the user verify the full listen -> propose -> generate -> mix loop
 * with zero network calls and zero latency.
 */
export async function synthesizeOfflinePreview(
  proposal: GenerationProposalModel,
): Promise<LoadedDeckBTrack> {
  const t0 = performance.now();
  const sampleRate = 44100;
  const durationSec = Math.max(4, Math.min(30, proposal.durationSec));
  const bpm = proposal.bpm && proposal.bpm > 0 ? proposal.bpm : 118;
  const beatSec = 60 / bpm;
  const energy = Math.max(0.15, Math.min(1, proposal.energy || 0.5));
  const { rootFreq, minor } = parseRootAndMode(proposal.key);
  const rng = mulberry32(proposal.seed);

  const offline = new OfflineAudioContext(2, Math.ceil(durationSec * sampleRate), sampleRate);
  const master = offline.createGain();
  master.gain.value = 0.65;
  master.connect(offline.destination);

  // Shimmering chord pad
  const thirdSemitones = minor ? 3 : 4;
  const chordFreqs = [
    rootFreq,
    rootFreq * Math.pow(2, thirdSemitones / 12),
    rootFreq * Math.pow(2, 7 / 12),
    rootFreq * Math.pow(2, (minor ? 10 : 11) / 12),
  ];
  for (const f of chordFreqs) {
    const osc = offline.createOscillator();
    const filt = offline.createBiquadFilter();
    const gain = offline.createGain();
    osc.type = rng() > 0.45 ? "sawtooth" : "triangle";
    osc.frequency.setValueAtTime(f * (1 + (rng() - 0.5) * 0.004), 0);
    filt.type = "lowpass";
    filt.frequency.setValueAtTime(700 + energy * 1800, 0);
    filt.frequency.linearRampToValueAtTime(1100 + energy * 2400, durationSec * 0.65);
    filt.frequency.linearRampToValueAtTime(750 + energy * 1400, durationSec);
    gain.gain.setValueAtTime(0.0001, 0);
    gain.gain.linearRampToValueAtTime(0.09 + energy * 0.04, Math.min(0.4, durationSec * 0.1));
    gain.gain.setValueAtTime(0.08 + energy * 0.04, Math.max(0.45, durationSec - 0.5));
    gain.gain.linearRampToValueAtTime(0.0001, durationSec);
    osc.connect(filt).connect(gain).connect(master);
    osc.start(0);
    osc.stop(durationSec);
  }

  // Deterministic arpeggio + sub pulse synced to proposed BPM
  const scale = minor ? [0, 3, 5, 7, 10, 12] : [0, 2, 4, 7, 9, 12];
  const totalSteps = Math.floor(durationSec / (beatSec * 0.5));
  for (let s = 0; s < totalSteps; s++) {
    const st = s * beatSec * 0.5;
    if (s % 2 === 0) {
      const kick = offline.createOscillator();
      const kg = offline.createGain();
      kick.type = "sine";
      kick.frequency.setValueAtTime(125, st);
      kick.frequency.exponentialRampToValueAtTime(rootFreq * 0.35, st + 0.12);
      kg.gain.setValueAtTime(0.28 + energy * 0.25, st);
      kg.gain.exponentialRampToValueAtTime(0.0001, st + 0.22);
      kick.connect(kg).connect(master);
      kick.start(st);
      kick.stop(st + 0.24);
    }
    if (rng() > 0.28) {
      const deg = scale[Math.floor(rng() * scale.length)];
      const freq = rootFreq * 2 * Math.pow(2, deg / 12);
      const pluck = offline.createOscillator();
      const pg = offline.createGain();
      pluck.type = "sine";
      pluck.frequency.setValueAtTime(freq, st);
      pg.gain.setValueAtTime(0.0001, st);
      pg.gain.linearRampToValueAtTime(0.08 + energy * 0.05, st + 0.015);
      pg.gain.exponentialRampToValueAtTime(0.0001, st + beatSec * 0.45);
      pluck.connect(pg).connect(master);
      pluck.start(st);
      pluck.stop(st + beatSec * 0.48);
    }
  }

  const buffer = await offline.startRendering();
  const wavBlob = audioBufferToWavBlob(buffer);
  const elapsedSec = Math.round(((performance.now() - t0) / 1000) * 100) / 100;

  return {
    id: `take-synth-${proposal.seed}-${Date.now()}`,
    label: "ローカル手続き型シンセ（オフライン・外部送信ゼロ）",
    origin: "offline-synth",
    model: "offline-synth-preview",
    durationSec: Math.round(buffer.duration * 100) / 100,
    sampleRate: buffer.sampleRate,
    bpm: proposal.bpm,
    key: proposal.key,
    seed: proposal.seed,
    prompt: proposal.stylePrompt,
    sha256: null,
    peaks: extractWaveformPeaks(buffer, 96),
    wavBlob,
    buffer,
    createdAt: new Date().toISOString(),
    elapsedSec,
    rightsStatus: RIGHTS_STATUS_ORIGINAL,
    usesCopyrightedSamplesOrMelodies: false,
    officialEndorsement: false,
  };
}

/**
 * Deterministic multi-layer procedural structural preset renderer (AWAI-5114).
 * Runs 100% offline with zero network calls and zero copyrighted audio/melodies.
 */
export async function synthesizeProceduralTrack(
  params: ProceduralRenderParams & { readonly targetDeck: "A" | "B" },
): Promise<LoadedDeckBTrack> {
  const t0 = performance.now();
  const sampleRate = params.sampleRate ?? 44100;
  const rendered = renderProceduralPreset({ ...params, sampleRate });

  const offline = new OfflineAudioContext(2, rendered.frameCount, rendered.sampleRate);
  const buffer = offline.createBuffer(2, rendered.frameCount, rendered.sampleRate);
  buffer.copyToChannel(new Float32Array(rendered.left), 0);
  buffer.copyToChannel(new Float32Array(rendered.right), 1);

  const wavBytes = pcmToWavBytes(rendered.left, rendered.right, rendered.sampleRate);
  const wavBlob = new Blob([wavBytes.slice().buffer], { type: "audio/wav" });
  const elapsedSec = Math.round(((performance.now() - t0) / 1000) * 100) / 100;

  let sha256: string | null = null;
  if (globalThis.crypto?.subtle) {
    const digest = await globalThis.crypto.subtle.digest("SHA-256", wavBytes.slice().buffer);
    sha256 = Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }

  return {
    id: `take-${rendered.presetId}-${rendered.section}-s${rendered.seed}-${Date.now()}`,
    label: "ローカル手続き型シンセ生成（オフライン対応・外部送信ゼロ）",
    origin: "procedural-synth",
    model: "procedural-synth",
    durationSec: rendered.durationSec,
    sampleRate: rendered.sampleRate,
    bpm: rendered.bpm,
    key: rendered.key,
    seed: rendered.seed,
    prompt: rendered.generationPrompt,
    sha256,
    peaks: extractStereoPeaks(rendered.left, rendered.right, 96),
    wavBlob,
    buffer,
    createdAt: new Date().toISOString(),
    elapsedSec,
    presetId: rendered.presetId,
    section: rendered.section,
    timeSignature: rendered.timeSignature,
    swingPercent: rendered.swingPercent,
    bars: rendered.bars,
    targetDeck: params.targetDeck,
    rightsStatus: RIGHTS_STATUS_ORIGINAL,
    usesCopyrightedSamplesOrMelodies: false,
    officialEndorsement: false,
  };
}

export class KamiDjAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private deckAGain: GainNode | null = null;
  private deckBGain: GainNode | null = null;
  private filterNode: BiquadFilterNode | null = null;
  private analyser: AnalyserNode | null = null;

  private deckASource: AudioBufferSourceNode | MediaStreamAudioSourceNode | null = null;
  private deckAGenSource: AudioBufferSourceNode | null = null;
  private deckABuffer: AudioBuffer | null = null;
  private deckAPlaying = false;
  private deckAStartedAt = 0;
  private deckALoop = true;
  private deckBSource: AudioBufferSourceNode | null = null;
  private micStream: MediaStream | null = null;
  private deckBBuffer: AudioBuffer | null = null;
  private deckBPlaying = false;
  private deckBStartedAt = 0;
  private deckBOffsetSec = 0;

  private pollTimer: number | null = null;
  private listening = false;
  private sourceMode: SourceMode = "room-loop";
  private prevRms = 0;
  private prevLowRms = 0;
  private lastOnsetSec = -10;
  private onsetTimes: number[] = [];
  private snapshotHistory: FeatureSnapshot[] = [];
  private lastAlert: TransitionAlert = {
    detected: false,
    reasons: [],
    rmsDeltaDb: 0,
    centroidDeltaHz: 0,
    severity: "none",
  };
  private alertHoldUntil = 0;

  private crossfade = 0.0;
  private filterHz = 18000;
  private masterLevel = 0.85;
  private playbackRate = 1.0;
  private deckBLoop = true;

  private readonly callbacks: EngineCallbacks;
  private readonly onUnload = () => {
    this.dispose();
  };

  constructor(callbacks: EngineCallbacks) {
    this.callbacks = callbacks;
    if (typeof window !== "undefined") {
      window.addEventListener("beforeunload", this.onUnload);
    }
  }

  private async ensureContext(): Promise<AudioContext> {
    if (!this.ctx || this.ctx.state === "closed") {
      this.ctx = new AudioContext();
      this.ctx.addEventListener("statechange", () => {
        if (this.ctx) this.callbacks.onContextState(this.ctx.state);
      });
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.masterLevel;

      this.filterNode = this.ctx.createBiquadFilter();
      this.filterNode.type = "lowpass";
      this.filterNode.Q.value = 1.1;
      this.filterNode.frequency.value = this.filterHz;

      this.deckAGain = this.ctx.createGain();
      this.deckBGain = this.ctx.createGain();
      this.applyCrossfade(this.crossfade);

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 2048;
      this.analyser.smoothingTimeConstant = 0.65;

      this.deckAGain.connect(this.filterNode);
      this.deckBGain.connect(this.filterNode);
      this.filterNode.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") {
      await this.ctx.resume();
    }
    this.callbacks.onContextState(this.ctx.state);
    return this.ctx;
  }

  public isListening(): boolean {
    return this.listening;
  }

  public async startListening(mode: SourceMode, audioFile?: File): Promise<void> {
    this.stopListening();
    this.sourceMode = mode;
    this.prevRms = 0;
    this.prevLowRms = 0;
    this.lastOnsetSec = -10;
    this.onsetTimes = [];
    this.snapshotHistory = [];
    this.alertHoldUntil = 0;

    try {
      const ctx = await this.ensureContext();
      if (!this.analyser || !this.deckAGain) return;

      if (mode === "microphone") {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error("Microphone API unavailable in this browser context");
        }
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
          },
        });
        this.micStream = stream;
        const src = ctx.createMediaStreamSource(stream);
        // Isolate mic from destination to prevent acoustic feedback howl.
        src.connect(this.analyser);
        this.deckASource = src;
      } else if (mode === "audio-file") {
        if (!audioFile) {
          throw new Error("Select a local audio file before starting Audio File mode");
        }
        const arr = await audioFile.arrayBuffer();
        const buf = await ctx.decodeAudioData(arr.slice(0));
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        src.connect(this.analyser);
        src.connect(this.deckAGain);
        src.start(0);
        this.deckASource = src;
      } else {
        const buf = await renderRoomLoopBuffer(ctx.sampleRate);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        src.connect(this.analyser);
        src.connect(this.deckAGain);
        src.start(0);
        this.deckASource = src;
      }

      this.listening = true;
      const timeData = new Float32Array(this.analyser.fftSize);
      const freqDb = new Float32Array(this.analyser.frequencyBinCount);
      const mags = new Float32Array(this.analyser.frequencyBinCount);

      this.pollTimer = window.setInterval(() => {
        if (!this.listening || !this.analyser || !this.ctx) return;
        this.analyser.getFloatTimeDomainData(timeData);
        this.analyser.getFloatFrequencyData(freqDb);
        const rms = rmsLinear(timeData);
        const nowSec = this.ctx.currentTime;

        for (let i = 0; i < freqDb.length; i++) {
          const db = freqDb[i];
          mags[i] = Number.isFinite(db) && db > -100 ? Math.pow(10, db / 20) : 0;
        }

        // Sub-kick band (30-150 Hz) isolates four-on-the-floor kicks from quieter offbeat bass/hats.
        const binHz = this.ctx.sampleRate / this.analyser.fftSize;
        const loStart = Math.max(1, Math.floor(30 / binHz));
        const loEnd = Math.min(mags.length - 1, Math.ceil(150 / binHz));
        let lowSq = 0;
        let lowCount = 0;
        for (let i = loStart; i <= loEnd; i++) {
          lowSq += mags[i] * mags[i];
          lowCount++;
        }
        const lowRms = lowCount > 0 ? Math.sqrt(lowSq / lowCount) : 0;
        const lowOnset = lowRms > ONSET_LOW_RMS_MIN && lowRms - this.prevLowRms > ONSET_LOW_DELTA_MIN;
        const fallbackOnset =
          lowRms <= ONSET_LOW_RMS_MIN &&
          rms > ONSET_RMS_FALLBACK_MIN &&
          rms - this.prevRms > ONSET_DELTA_FALLBACK_MIN;
        if ((lowOnset || fallbackOnset) && nowSec - this.lastOnsetSec >= ONSET_REFRACTORY_SEC) {
          this.onsetTimes.push(nowSec);
          this.lastOnsetSec = nowSec;
        }
        this.prevRms = rms;
        this.prevLowRms = lowRms;
        this.onsetTimes = this.onsetTimes.filter((t) => nowSec - t <= ONSET_WINDOW_SEC);

        const spec = spectralFeatures(mags, this.ctx.sampleRate, this.analyser.fftSize);
        const windowSpan = Math.max(
          1,
          this.onsetTimes.length > 1
            ? Math.min(ONSET_WINDOW_SEC, nowSec - this.onsetTimes[0] + 0.5)
            : 4.0,
        );
        const snapshot = buildFeatureSnapshot({
          rmsLinear: rms,
          spectralCentroidHz: spec.spectralCentroidHz,
          bandLow: spec.bandLow,
          bandMid: spec.bandMid,
          bandHigh: spec.bandHigh,
          chroma: spec.chroma,
          spectrum32: spec.spectrum32,
          onsetTimesSec: this.onsetTimes,
          windowSec: windowSpan,
          sourceMode: this.sourceMode,
          observedAt: new Date().toISOString(),
        });

        // Smooth centroid & RMS across recent frames so hi-hat/kick alternation does not flicker alerts.
        const prevWindow = this.snapshotHistory;
        const currWindow = [...prevWindow, snapshot].slice(-6);
        const avgCentroid = (arr: readonly FeatureSnapshot[]) =>
          arr.reduce((s, item) => s + item.spectralCentroidHz, 0) / Math.max(1, arr.length);
        const avgDbfs = (arr: readonly FeatureSnapshot[]) =>
          arr.reduce((s, item) => s + item.rmsDbfs, 0) / Math.max(1, arr.length);
        const freshAlert =
          prevWindow.length >= BASELINE_WINDOW_SIZE
            ? detectTransition(
                {
                  ...prevWindow[0],
                  spectralCentroidHz: avgCentroid(prevWindow.slice(0, 6)),
                  rmsDbfs: avgDbfs(prevWindow.slice(0, 6)),
                },
                {
                  ...snapshot,
                  spectralCentroidHz: avgCentroid(currWindow),
                  rmsDbfs: avgDbfs(currWindow),
                },
              )
            : {
                detected: false,
                reasons: [] as const,
                rmsDeltaDb: 0,
                centroidDeltaHz: 0,
                severity: "none" as const,
              };
        if (freshAlert.detected) {
          this.lastAlert = freshAlert;
          this.alertHoldUntil = nowSec + 2.4;
        } else if (nowSec > this.alertHoldUntil) {
          this.lastAlert = freshAlert;
        }
        this.snapshotHistory.push(snapshot);
        if (this.snapshotHistory.length > BASELINE_WINDOW_SIZE) {
          this.snapshotHistory.shift();
        }

        const bpmForPhase = snapshot.bpm ?? 120;
        const beatPhase = (nowSec * (bpmForPhase / 60)) % 1;
        this.callbacks.onSnapshot(snapshot, this.lastAlert, beatPhase);

        if (this.deckBPlaying && this.deckBBuffer) {
          const elapsed = (this.ctx.currentTime - this.deckBStartedAt) * this.playbackRate + this.deckBOffsetSec;
          const dur = Math.max(0.01, this.deckBBuffer.duration);
          const progress = this.deckBLoop ? (elapsed % dur) / dur : Math.min(1, elapsed / dur);
          this.callbacks.onDeckBPosition(progress, true);
        }
        if (this.deckAPlaying && this.deckABuffer && this.callbacks.onDeckAPosition) {
          const elapsed = this.ctx.currentTime - this.deckAStartedAt;
          const dur = Math.max(0.01, this.deckABuffer.duration);
          const progress = this.deckALoop ? (elapsed % dur) / dur : Math.min(1, elapsed / dur);
          this.callbacks.onDeckAPosition(progress, true);
        }
      }, POLL_MS);
    } catch (err) {
      this.stopListening();
      this.callbacks.onError(err instanceof Error ? err.message : String(err));
    }
  }

  public stopListening(): void {
    this.listening = false;
    if (this.pollTimer !== null) {
      window.clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    if (this.deckASource) {
      try {
        if ("stop" in this.deckASource) this.deckASource.stop();
      } catch {
        // already stopped
      }
      try {
        this.deckASource.disconnect();
      } catch {
        // ignore
      }
      this.deckASource = null;
    }
    if (this.micStream) {
      for (const track of this.micStream.getTracks()) track.stop();
      this.micStream = null;
    }
  }

  public async decodeWavArrayBuffer(arrayBuffer: ArrayBuffer): Promise<AudioBuffer> {
    const ctx = await this.ensureContext();
    return ctx.decodeAudioData(arrayBuffer.slice(0));
  }

  public loadDeckABuffer(buffer: AudioBuffer): void {
    this.stopDeckAGenerated();
    this.deckABuffer = buffer;
  }

  public async playDeckAGenerated(): Promise<void> {
    if (!this.deckABuffer) return;
    const ctx = await this.ensureContext();
    if (!this.deckAGain || !this.analyser) return;
    this.stopDeckAGenerated();
    const src = ctx.createBufferSource();
    src.buffer = this.deckABuffer;
    src.loop = this.deckALoop;
    src.connect(this.analyser);
    src.connect(this.deckAGain);
    src.onended = () => {
      if (!this.deckALoop && this.deckAGenSource === src) {
        this.deckAPlaying = false;
        this.deckAGenSource = null;
        this.callbacks.onDeckAPosition?.(0, false);
      }
    };
    this.deckAGenSource = src;
    this.deckAStartedAt = ctx.currentTime;
    this.deckAPlaying = true;
    src.start(0);
    this.callbacks.onDeckAPosition?.(0, true);
  }

  public stopDeckAGenerated(): void {
    if (this.deckAGenSource) {
      try {
        this.deckAGenSource.stop();
      } catch {
        // ignore
      }
      try {
        this.deckAGenSource.disconnect();
      } catch {
        // ignore
      }
      this.deckAGenSource = null;
    }
    this.deckAPlaying = false;
    this.callbacks.onDeckAPosition?.(0, false);
  }

  public setDeckALoop(loop: boolean): void {
    this.deckALoop = loop;
    if (this.deckAGenSource) {
      this.deckAGenSource.loop = loop;
    }
  }

  public loadDeckBBuffer(buffer: AudioBuffer): void {
    this.stopDeckB();
    this.deckBBuffer = buffer;
    this.deckBOffsetSec = 0;
  }

  public async playDeckB(): Promise<void> {
    if (!this.deckBBuffer) return;
    const ctx = await this.ensureContext();
    if (!this.deckBGain) return;
    this.stopDeckB();
    const src = ctx.createBufferSource();
    src.buffer = this.deckBBuffer;
    src.loop = this.deckBLoop;
    src.playbackRate.value = this.playbackRate;
    src.connect(this.deckBGain);
    src.onended = () => {
      if (!this.deckBLoop && this.deckBSource === src) {
        this.deckBPlaying = false;
        this.deckBSource = null;
        this.callbacks.onDeckBPosition(0, false);
      }
    };
    this.deckBSource = src;
    this.deckBStartedAt = ctx.currentTime;
    this.deckBOffsetSec = 0;
    this.deckBPlaying = true;
    src.start(0);
    this.callbacks.onDeckBPosition(0, true);
  }

  public stopDeckB(): void {
    if (this.deckBSource) {
      try {
        this.deckBSource.stop();
      } catch {
        // ignore
      }
      try {
        this.deckBSource.disconnect();
      } catch {
        // ignore
      }
      this.deckBSource = null;
    }
    this.deckBPlaying = false;
    this.callbacks.onDeckBPosition(0, false);
  }

  public setCrossfade(position: number): void {
    this.crossfade = Math.max(0, Math.min(1, position));
    this.applyCrossfade(this.crossfade);
  }

  private applyCrossfade(pos: number): void {
    if (!this.deckAGain || !this.deckBGain) return;
    const gains = equalPowerGains(pos);
    const now = this.ctx?.currentTime ?? 0;
    this.deckAGain.gain.setTargetAtTime(gains.deckA, now, 0.015);
    this.deckBGain.gain.setTargetAtTime(gains.deckB, now, 0.015);
  }

  public setFilterCutoffHz(hz: number): void {
    this.filterHz = Math.max(120, Math.min(18000, hz));
    if (this.filterNode) {
      this.filterNode.frequency.setTargetAtTime(this.filterHz, this.ctx?.currentTime ?? 0, 0.02);
    }
  }

  public setMasterGain(gain: number): void {
    this.masterLevel = Math.max(0, Math.min(1, gain));
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.masterLevel, this.ctx?.currentTime ?? 0, 0.02);
    }
  }

  public setPlaybackRate(rate: number): void {
    this.playbackRate = Math.max(0.75, Math.min(1.35, rate));
    if (this.deckBSource) {
      this.deckBSource.playbackRate.setTargetAtTime(
        this.playbackRate,
        this.ctx?.currentTime ?? 0,
        0.02,
      );
    }
  }

  public setDeckBLoop(loop: boolean): void {
    this.deckBLoop = loop;
    if (this.deckBSource) {
      this.deckBSource.loop = loop;
    }
  }

  public dispose(): void {
    this.stopListening();
    this.stopDeckAGenerated();
    this.stopDeckB();
    if (typeof window !== "undefined") {
      window.removeEventListener("beforeunload", this.onUnload);
    }
    if (this.ctx && this.ctx.state !== "closed") {
      void this.ctx.close().catch(() => undefined);
    }
    this.ctx = null;
    this.callbacks.onContextState("closed");
  }
}
