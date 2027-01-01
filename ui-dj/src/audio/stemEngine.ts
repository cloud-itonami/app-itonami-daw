/**
 * Synchronized 5-Stem Real-Time WebAudio DJ Engine for KAMI DJ v2 (AWAI-5129).
 *
 * Signal flow per deck (A & B):
 *   5× AudioBufferSourceNode (kick, perc, bass, chords, lead)
 *     → 5× GainNode (zero-glitch Mute/Solo/Volume via setTargetAtTime)
 *     → 5× AnalyserNode (tiny fftSize=256 live RMS meters)
 *     → Deck 3-Band EQ / Isolator (LowShelf 220Hz / Peak 1kHz / HighShelf 3.5kHz + Kill)
 *     → Equal-Power Crossfader GainNode
 *   Shared Master Performance FX:
 *     → Dual-mode DJ XY Filter (X < 0.46 LPF, center bypass, X > 0.54 HPF; Y = Q + Echo)
 *     → Beat-synced damped Feedback Delay
 *     → Safety DynamicsCompressorNode Limiter → Master Gain → Destination
 *
 * Zero raw audio upload (rawAudioBytesSent === 0).
 */

import {
  buildFeatureSnapshot,
  detectTransition,
  equalPowerGains,
  rmsLinear,
  spectralFeatures,
  type FeatureSnapshot,
  type SourceMode,
  type TransitionAlert,
} from "./dsp";
import {
  effectiveStemGains,
  mixStemsToStereo,
  STEM_IDS,
  type HotCuePoint,
  type RenderedArrangement,
  type SceneTimelineEntry,
  type StemId,
  type StemMixStateMap,
} from "./arrangement";
import { pcmToWavBytes } from "./proceduralSynth";

export type DeckId = "A" | "B";

export interface DeckEqState {
  readonly low: number; // -24..+6 dB
  readonly mid: number;
  readonly high: number;
  readonly killLow: boolean;
  readonly killMid: boolean;
  readonly killHigh: boolean;
}

export const DEFAULT_EQ_STATE: DeckEqState = {
  low: 0,
  mid: 0,
  high: 0,
  killLow: false,
  killMid: false,
  killHigh: false,
};

export interface LoadedDeckArrangement {
  readonly rendered: RenderedArrangement;
  readonly stemBuffers: Readonly<Record<StemId, AudioBuffer>>;
  readonly wavBlob: Blob;
  readonly hotCues: readonly HotCuePoint[];
  readonly timeline: readonly SceneTimelineEntry[];
}

export interface DeckTelemetry {
  readonly playing: boolean;
  readonly positionSec: number;
  readonly durationSec: number;
  readonly progress01: number;
  readonly currentBar: number;
  readonly totalBars: number;
  readonly currentSceneIndex: number;
  readonly currentSectionLabel: string;
  readonly stepIndex: number;
  readonly loopRollBars: number | null;
}

export interface StemEngineCallbacks {
  readonly onContextState: (state: AudioContextState | "closed") => void;
  readonly onTelemetry: (
    deckA: DeckTelemetry,
    deckB: DeckTelemetry,
    stemMeters: Readonly<Record<StemId, number>>,
  ) => void;
  readonly onSnapshot: (snapshot: FeatureSnapshot, alert: TransitionAlert, beatPhase: number) => void;
  readonly onError: (message: string) => void;
}

interface DeckNodes {
  readonly stemGains: Record<StemId, GainNode>;
  readonly stemAnalysers: Record<StemId, AnalyserNode>;
  readonly eqLow: BiquadFilterNode;
  readonly eqMid: BiquadFilterNode;
  readonly eqHigh: BiquadFilterNode;
  readonly faderGain: GainNode;
  sources: Partial<Record<StemId, AudioBufferSourceNode>>;
  loaded: LoadedDeckArrangement | null;
  playing: boolean;
  startedAtCtxSec: number;
  offsetSec: number;
  playbackRate: number;
  loopEnabled: boolean;
  loopRollBars: number | null;
  loopStartSec: number;
  loopEndSec: number;
  eq: DeckEqState;
  stemMix: StemMixStateMap | null;
}

const EMPTY_TELEMETRY: DeckTelemetry = {
  playing: false,
  positionSec: 0,
  durationSec: 0,
  progress01: 0,
  currentBar: 1,
  totalBars: 0,
  currentSceneIndex: 0,
  currentSectionLabel: "STANDBY",
  stepIndex: 0,
  loopRollBars: null,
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

function createAudioBufferFromStereo(
  ctx: AudioContext,
  left: Float32Array,
  right: Float32Array,
  sampleRate: number,
): AudioBuffer {
  const frames = Math.min(left.length, right.length);
  const buf = ctx.createBuffer(2, Math.max(1, frames), sampleRate);
  buf.copyToChannel(new Float32Array(left), 0);
  buf.copyToChannel(new Float32Array(right), 1);
  return buf;
}

export function buildWavBlobFromRendered(
  rendered: RenderedArrangement,
  mix: StemMixStateMap,
): Blob {
  const mixed = mixStemsToStereo(rendered.stems, mix);
  const wavBytes = pcmToWavBytes(mixed.left, mixed.right, rendered.sampleRate);
  return new Blob([wavBytes.slice().buffer], { type: "audio/wav" });
}

export class KamiStemDjEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private limiter: DynamicsCompressorNode | null = null;
  private xyLpf: BiquadFilterNode | null = null;
  private xyHpf: BiquadFilterNode | null = null;
  private delayNode: DelayNode | null = null;
  private delayFeedback: GainNode | null = null;
  private delayWet: GainNode | null = null;
  private delayLp: BiquadFilterNode | null = null;
  private masterAnalyser: AnalyserNode | null = null;
  private deckA: DeckNodes | null = null;
  private deckB: DeckNodes | null = null;

  // Room / Mic / File input analysis state
  private inputSource: AudioBufferSourceNode | MediaStreamAudioSourceNode | null = null;
  private micStream: MediaStream | null = null;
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

  // Cached parameters (applied before or after AudioContext creation)
  private crossfade = 0.0;
  private masterLevel = 0.88;
  private xyX = 0.5;
  private xyY = 0.0;
  private activeMeterDeck: DeckId = "A";
  private pendingLoaded: Record<DeckId, LoadedDeckArrangement | null> = { A: null, B: null };
  private pendingMix: StemMixStateMap | null = null;
  private pendingEq: Record<DeckId, DeckEqState> = { A: DEFAULT_EQ_STATE, B: DEFAULT_EQ_STATE };
  private pendingRate: Record<DeckId, number> = { A: 1.0, B: 1.0 };
  private pendingLoop: Record<DeckId, boolean> = { A: true, B: true };

  private pollTimer: number | null = null;
  private readonly callbacks: StemEngineCallbacks;
  private readonly onUnload = () => this.dispose();

  constructor(callbacks: StemEngineCallbacks) {
    this.callbacks = callbacks;
    if (typeof window !== "undefined") {
      window.addEventListener("beforeunload", this.onUnload);
    }
  }

  private buildDeckNodes(ctx: AudioContext, destination: AudioNode): DeckNodes {
    const eqLow = ctx.createBiquadFilter();
    eqLow.type = "lowshelf";
    eqLow.frequency.value = 220;
    eqLow.gain.value = 0;

    const eqMid = ctx.createBiquadFilter();
    eqMid.type = "peaking";
    eqMid.frequency.value = 1000;
    eqMid.Q.value = 0.85;
    eqMid.gain.value = 0;

    const eqHigh = ctx.createBiquadFilter();
    eqHigh.type = "highshelf";
    eqHigh.frequency.value = 3500;
    eqHigh.gain.value = 0;

    const faderGain = ctx.createGain();
    faderGain.gain.value = 1;

    eqLow.connect(eqMid);
    eqMid.connect(eqHigh);
    eqHigh.connect(faderGain);
    faderGain.connect(destination);

    const stemGains = {} as Record<StemId, GainNode>;
    const stemAnalysers = {} as Record<StemId, AnalyserNode>;
    for (const id of STEM_IDS) {
      const g = ctx.createGain();
      g.gain.value = 1;
      const an = ctx.createAnalyser();
      an.fftSize = 256;
      an.smoothingTimeConstant = 0.55;
      g.connect(an);
      an.connect(eqLow);
      stemGains[id] = g;
      stemAnalysers[id] = an;
    }

    return {
      stemGains,
      stemAnalysers,
      eqLow,
      eqMid,
      eqHigh,
      faderGain,
      sources: {},
      loaded: null,
      playing: false,
      startedAtCtxSec: 0,
      offsetSec: 0,
      playbackRate: 1.0,
      loopEnabled: true,
      loopRollBars: null,
      loopStartSec: 0,
      loopEndSec: 0,
      eq: DEFAULT_EQ_STATE,
      stemMix: null,
    };
  }

  private async ensureContext(): Promise<AudioContext> {
    if (!this.ctx || this.ctx.state === "closed") {
      const ctx = new AudioContext();
      this.ctx = ctx;
      ctx.addEventListener("statechange", () => {
        if (this.ctx) this.callbacks.onContextState(this.ctx.state);
      });

      const xyLpf = ctx.createBiquadFilter();
      xyLpf.type = "lowpass";
      xyLpf.frequency.value = 20000;
      xyLpf.Q.value = 0.7;

      const xyHpf = ctx.createBiquadFilter();
      xyHpf.type = "highpass";
      xyHpf.frequency.value = 20;
      xyHpf.Q.value = 0.7;

      const delayNode = ctx.createDelay(1.2);
      delayNode.delayTime.value = 0.36;
      const delayLp = ctx.createBiquadFilter();
      delayLp.type = "lowpass";
      delayLp.frequency.value = 2600;
      const delayFeedback = ctx.createGain();
      delayFeedback.gain.value = 0.35;
      const delayWet = ctx.createGain();
      delayWet.gain.value = 0;

      const masterAnalyser = ctx.createAnalyser();
      masterAnalyser.fftSize = 2048;
      masterAnalyser.smoothingTimeConstant = 0.65;

      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -3;
      limiter.knee.value = 6;
      limiter.ratio.value = 8;
      limiter.attack.value = 0.004;
      limiter.release.value = 0.12;

      const masterGain = ctx.createGain();
      masterGain.gain.value = this.masterLevel;

      xyLpf.connect(xyHpf);
      xyHpf.connect(masterAnalyser);
      // Echo parallel send
      xyHpf.connect(delayNode);
      delayNode.connect(delayLp);
      delayLp.connect(delayFeedback);
      delayFeedback.connect(delayNode);
      delayLp.connect(delayWet);
      delayWet.connect(masterAnalyser);

      masterAnalyser.connect(limiter);
      limiter.connect(masterGain);
      masterGain.connect(ctx.destination);

      this.xyLpf = xyLpf;
      this.xyHpf = xyHpf;
      this.delayNode = delayNode;
      this.delayLp = delayLp;
      this.delayFeedback = delayFeedback;
      this.delayWet = delayWet;
      this.masterAnalyser = masterAnalyser;
      this.limiter = limiter;
      this.masterGain = masterGain;

      this.deckA = this.buildDeckNodes(ctx, xyLpf);
      this.deckB = this.buildDeckNodes(ctx, xyLpf);

      if (this.pendingLoaded.A) this.deckA.loaded = this.pendingLoaded.A;
      if (this.pendingLoaded.B) this.deckB.loaded = this.pendingLoaded.B;
      if (this.pendingMix) this.applyStemMix(this.pendingMix);
      this.applyEq("A", this.pendingEq.A);
      this.applyEq("B", this.pendingEq.B);
      this.deckA.playbackRate = this.pendingRate.A;
      this.deckB.playbackRate = this.pendingRate.B;
      this.deckA.loopEnabled = this.pendingLoop.A;
      this.deckB.loopEnabled = this.pendingLoop.B;
      this.applyCrossfade(this.crossfade);
      this.applyXyPad(this.xyX, this.xyY);

      this.startPolling();
    }

    if (this.ctx.state === "suspended") {
      await this.ctx.resume();
    }
    this.callbacks.onContextState(this.ctx.state);
    return this.ctx;
  }

  private getDeck(id: DeckId): DeckNodes | null {
    return id === "A" ? this.deckA : this.deckB;
  }

  public async loadArrangement(
    deckId: DeckId,
    rendered: RenderedArrangement,
    currentMix: StemMixStateMap,
  ): Promise<LoadedDeckArrangement> {
    const ctx = await this.ensureContext();
    const stemBuffers = {} as Record<StemId, AudioBuffer>;
    for (const id of STEM_IDS) {
      stemBuffers[id] = createAudioBufferFromStereo(
        ctx,
        rendered.stems[id].left,
        rendered.stems[id].right,
        rendered.sampleRate,
      );
    }
    const loaded: LoadedDeckArrangement = {
      rendered,
      stemBuffers,
      wavBlob: buildWavBlobFromRendered(rendered, currentMix),
      hotCues: rendered.hotCues,
      timeline: rendered.timeline,
    };
    this.stopDeck(deckId);
    this.pendingLoaded[deckId] = loaded;
    const deck = this.getDeck(deckId);
    if (deck) {
      deck.loaded = loaded;
      deck.offsetSec = 0;
      deck.loopRollBars = null;
      this.applyStemMix(currentMix);
    }
    this.updateEchoTime(rendered.bpm);
    return loaded;
  }

  public getLoaded(deckId: DeckId): LoadedDeckArrangement | null {
    return this.pendingLoaded[deckId];
  }

  private stopDeckSources(deck: DeckNodes): void {
    for (const id of STEM_IDS) {
      const src = deck.sources[id];
      if (src) {
        try {
          src.stop();
        } catch {
          // already stopped
        }
        try {
          src.disconnect();
        } catch {
          // ignore
        }
        delete deck.sources[id];
      }
    }
  }

  private computeCurrentPositionSec(deck: DeckNodes, ctxNow: number): number {
    if (!deck.loaded) return 0;
    const dur = Math.max(0.01, deck.loaded.rendered.durationSec);
    if (!deck.playing) return Math.max(0, Math.min(dur, deck.offsetSec));
    const elapsed = (ctxNow - deck.startedAtCtxSec) * deck.playbackRate;
    const raw = deck.offsetSec + elapsed;
    if (deck.loopRollBars !== null && deck.loopEndSec > deck.loopStartSec) {
      const span = deck.loopEndSec - deck.loopStartSec;
      const rel = ((raw - deck.loopStartSec) % span + span) % span;
      return deck.loopStartSec + rel;
    }
    if (deck.loopEnabled) {
      return ((raw % dur) + dur) % dur;
    }
    return Math.min(dur, Math.max(0, raw));
  }

  private startDeckAt(deckId: DeckId, startOffsetSec: number): void {
    const ctx = this.ctx;
    const deck = this.getDeck(deckId);
    if (!ctx || !deck || !deck.loaded) return;
    const dur = Math.max(0.01, deck.loaded.rendered.durationSec);
    const clampedOffset = Math.max(0, Math.min(dur - 0.02, startOffsetSec));

    this.stopDeckSources(deck);
    const when = ctx.currentTime + 0.008;
    const useLoopRoll = deck.loopRollBars !== null && deck.loopEndSec > deck.loopStartSec;
    const loopFlag = useLoopRoll || deck.loopEnabled;

    STEM_IDS.forEach((id, idx) => {
      const src = ctx.createBufferSource();
      src.buffer = deck.loaded!.stemBuffers[id];
      src.playbackRate.value = deck.playbackRate;
      src.loop = loopFlag;
      if (useLoopRoll) {
        src.loopStart = deck.loopStartSec;
        src.loopEnd = deck.loopEndSec;
      } else if (deck.loopEnabled) {
        src.loopStart = 0;
        src.loopEnd = dur;
      }
      if (idx === 0) {
        src.onended = () => {
          if (!deck.loopEnabled && deck.loopRollBars === null && deck.sources.kick === src) {
            deck.playing = false;
            deck.offsetSec = 0;
            this.stopDeckSources(deck);
          }
        };
      }
      src.connect(deck.stemGains[id]);
      src.start(when, clampedOffset);
      deck.sources[id] = src;
    });

    deck.startedAtCtxSec = when;
    deck.offsetSec = clampedOffset;
    deck.playing = true;
    this.activeMeterDeck = deckId;
  }

  public async playDeck(deckId: DeckId, offsetSec?: number): Promise<void> {
    await this.ensureContext();
    const deck = this.getDeck(deckId);
    if (!deck || !deck.loaded) return;
    this.startDeckAt(deckId, offsetSec ?? deck.offsetSec);
  }

  public pauseDeck(deckId: DeckId): void {
    const deck = this.getDeck(deckId);
    if (!deck || !this.ctx) return;
    if (deck.playing) {
      deck.offsetSec = this.computeCurrentPositionSec(deck, this.ctx.currentTime);
    }
    this.stopDeckSources(deck);
    deck.playing = false;
  }

  public stopDeck(deckId: DeckId): void {
    const deck = this.getDeck(deckId);
    if (!deck) return;
    this.stopDeckSources(deck);
    deck.playing = false;
    deck.offsetSec = 0;
    deck.loopRollBars = null;
  }

  public async jumpToTime(deckId: DeckId, timeSec: number): Promise<void> {
    await this.ensureContext();
    const deck = this.getDeck(deckId);
    if (!deck || !deck.loaded) return;
    const dur = Math.max(0.01, deck.loaded.rendered.durationSec);
    const target = ((timeSec % dur) + dur) % dur;
    deck.loopRollBars = null;
    if (deck.playing) {
      this.startDeckAt(deckId, target);
    } else {
      deck.offsetSec = target;
      this.startDeckAt(deckId, target);
    }
  }

  public async beatJumpBars(deckId: DeckId, barsDelta: number): Promise<void> {
    await this.ensureContext();
    const deck = this.getDeck(deckId);
    if (!deck || !deck.loaded || !this.ctx) return;
    const bpm = deck.loaded.rendered.bpm;
    const beatsPerBar = deck.loaded.rendered.timeline[0]?.timeSignature === "3/4" ? 3 : 4;
    const barSec = (60 / bpm) * beatsPerBar;
    const cur = this.computeCurrentPositionSec(deck, this.ctx.currentTime);
    const dur = deck.loaded.rendered.durationSec;
    const next = ((cur + barsDelta * barSec) % dur + dur) % dur;
    deck.loopRollBars = null;
    if (deck.playing) {
      this.startDeckAt(deckId, next);
    } else {
      deck.offsetSec = next;
    }
  }

  public async toggleLoopRoll(deckId: DeckId, bars: number): Promise<number | null> {
    await this.ensureContext();
    const deck = this.getDeck(deckId);
    if (!deck || !deck.loaded || !this.ctx) return null;
    if (deck.loopRollBars === bars) {
      deck.loopRollBars = null;
      if (deck.playing) {
        const cur = this.computeCurrentPositionSec(deck, this.ctx.currentTime);
        this.startDeckAt(deckId, cur);
      }
      return null;
    }
    const bpm = deck.loaded.rendered.bpm;
    const beatsPerBar = deck.loaded.rendered.timeline[0]?.timeSignature === "3/4" ? 3 : 4;
    const barSec = (60 / bpm) * beatsPerBar;
    const dur = deck.loaded.rendered.durationSec;
    const cur = this.computeCurrentPositionSec(deck, this.ctx.currentTime);
    const snappedStart = Math.max(0, Math.floor(cur / barSec) * barSec);
    const rollLen = Math.max(0.15, bars * barSec);
    deck.loopStartSec = Math.min(snappedStart, Math.max(0, dur - rollLen));
    deck.loopEndSec = Math.min(dur, deck.loopStartSec + rollLen);
    deck.loopRollBars = bars;
    if (deck.playing) {
      this.startDeckAt(deckId, deck.loopStartSec);
    }
    return bars;
  }

  public setStemMix(mix: StemMixStateMap): void {
    this.pendingMix = mix;
    this.applyStemMix(mix);
  }

  private applyStemMix(mix: StemMixStateMap): void {
    const gains = effectiveStemGains(mix);
    const now = this.ctx?.currentTime ?? 0;
    for (const deck of [this.deckA, this.deckB]) {
      if (!deck) continue;
      deck.stemMix = mix;
      for (const id of STEM_IDS) {
        deck.stemGains[id].gain.setTargetAtTime(gains[id], now, 0.012);
      }
    }
  }

  public setEq(deckId: DeckId, eq: DeckEqState): void {
    this.pendingEq[deckId] = eq;
    this.applyEq(deckId, eq);
  }

  private applyEq(deckId: DeckId, eq: DeckEqState): void {
    const deck = this.getDeck(deckId);
    if (!deck || !this.ctx) return;
    deck.eq = eq;
    const now = this.ctx.currentTime;
    deck.eqLow.gain.setTargetAtTime(eq.killLow ? -42 : eq.low, now, 0.012);
    deck.eqMid.gain.setTargetAtTime(eq.killMid ? -42 : eq.mid, now, 0.012);
    deck.eqHigh.gain.setTargetAtTime(eq.killHigh ? -42 : eq.high, now, 0.012);
  }

  public setCrossfade(position: number): void {
    this.crossfade = Math.max(0, Math.min(1, position));
    this.applyCrossfade(this.crossfade);
  }

  private applyCrossfade(pos: number): void {
    if (!this.deckA || !this.deckB || !this.ctx) return;
    const gains = equalPowerGains(pos);
    const now = this.ctx.currentTime;
    this.deckA.faderGain.gain.setTargetAtTime(gains.deckA, now, 0.012);
    this.deckB.faderGain.gain.setTargetAtTime(gains.deckB, now, 0.012);
    this.activeMeterDeck = pos > 0.55 && this.deckB.playing ? "B" : "A";
  }

  public setXyPad(xNorm: number, yNorm: number): void {
    this.xyX = Math.max(0, Math.min(1, xNorm));
    this.xyY = Math.max(0, Math.min(1, yNorm));
    this.applyXyPad(this.xyX, this.xyY);
  }

  private applyXyPad(x: number, y: number): void {
    if (!this.xyLpf || !this.xyHpf || !this.delayWet || !this.delayFeedback || !this.ctx) return;
    const now = this.ctx.currentTime;
    // Center deadzone [0.46, 0.54] is wide-open transparent bypass
    if (x < 0.46) {
      const frac = x / 0.46;
      const lpHz = 220 * Math.pow(16000 / 220, frac);
      this.xyLpf.frequency.setTargetAtTime(lpHz, now, 0.015);
      this.xyHpf.frequency.setTargetAtTime(20, now, 0.015);
    } else if (x > 0.54) {
      const frac = (x - 0.54) / 0.46;
      const hpHz = 20 * Math.pow(4200 / 20, frac);
      this.xyLpf.frequency.setTargetAtTime(20000, now, 0.015);
      this.xyHpf.frequency.setTargetAtTime(hpHz, now, 0.015);
    } else {
      this.xyLpf.frequency.setTargetAtTime(20000, now, 0.015);
      this.xyHpf.frequency.setTargetAtTime(20, now, 0.015);
    }
    const q = 0.7 + y * 6.5;
    this.xyLpf.Q.setTargetAtTime(q, now, 0.02);
    this.xyHpf.Q.setTargetAtTime(Math.min(5.5, q * 0.75), now, 0.02);
    this.delayWet.gain.setTargetAtTime(y * 0.44, now, 0.025);
    this.delayFeedback.gain.setTargetAtTime(Math.min(0.68, 0.2 + y * 0.42), now, 0.025);
  }

  private updateEchoTime(bpm: number): void {
    if (!this.delayNode || !this.ctx) return;
    const dotted8th = Math.max(0.08, Math.min(1.0, (60 / Math.max(60, bpm)) * 0.75));
    this.delayNode.delayTime.setTargetAtTime(dotted8th, this.ctx.currentTime, 0.03);
  }

  public setMasterGain(gain: number): void {
    this.masterLevel = Math.max(0, Math.min(1, gain));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.masterLevel, this.ctx.currentTime, 0.015);
    }
  }

  public setPlaybackRate(deckId: DeckId, rate: number): void {
    const clamped = Math.max(0.75, Math.min(1.35, rate));
    this.pendingRate[deckId] = clamped;
    const deck = this.getDeck(deckId);
    if (!deck || !this.ctx) return;
    if (deck.playing) {
      deck.offsetSec = this.computeCurrentPositionSec(deck, this.ctx.currentTime);
      deck.startedAtCtxSec = this.ctx.currentTime;
    }
    deck.playbackRate = clamped;
    for (const id of STEM_IDS) {
      deck.sources[id]?.playbackRate.setTargetAtTime(clamped, this.ctx.currentTime, 0.015);
    }
  }

  public setLoopEnabled(deckId: DeckId, enabled: boolean): void {
    this.pendingLoop[deckId] = enabled;
    const deck = this.getDeck(deckId);
    if (!deck) return;
    deck.loopEnabled = enabled;
    for (const id of STEM_IDS) {
      const src = deck.sources[id];
      if (src) src.loop = enabled || deck.loopRollBars !== null;
    }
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
      if (!this.masterAnalyser) return;
      if (mode === "microphone") {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error("Microphone API unavailable in this browser context");
        }
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
        });
        this.micStream = stream;
        const src = ctx.createMediaStreamSource(stream);
        src.connect(this.masterAnalyser);
        this.inputSource = src;
      } else if (mode === "audio-file") {
        if (!audioFile) throw new Error("Select a local audio file first");
        const arr = await audioFile.arrayBuffer();
        const buf = await ctx.decodeAudioData(arr.slice(0));
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        src.connect(this.masterAnalyser);
        src.start(0);
        this.inputSource = src;
      } else {
        // Synthetic gentle room loop for analysis
        const sr = ctx.sampleRate;
        const buf = ctx.createBuffer(1, sr * 4, sr);
        const data = buf.getChannelData(0);
        const rng = mulberry32(5129);
        for (let i = 0; i < data.length; i++) {
          const t = i / sr;
          const beatPhase = (t * 2) % 1;
          const kick = Math.sin(2 * Math.PI * (55 + 90 * Math.exp(-beatPhase * 18)) * t) * Math.exp(-beatPhase * 9);
          data[i] = kick * 0.45 + (rng() * 2 - 1) * 0.04;
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        src.connect(this.masterAnalyser);
        src.start(0);
        this.inputSource = src;
      }
      this.listening = true;
    } catch (err) {
      this.stopListening();
      this.callbacks.onError(err instanceof Error ? err.message : String(err));
    }
  }

  public stopListening(): void {
    this.listening = false;
    if (this.inputSource) {
      try {
        if ("stop" in this.inputSource) this.inputSource.stop();
      } catch {
        // ignore
      }
      try {
        this.inputSource.disconnect();
      } catch {
        // ignore
      }
      this.inputSource = null;
    }
    if (this.micStream) {
      for (const tr of this.micStream.getTracks()) tr.stop();
      this.micStream = null;
    }
  }

  private buildDeckTelemetry(deck: DeckNodes | null, ctxNow: number): DeckTelemetry {
    if (!deck || !deck.loaded) return EMPTY_TELEMETRY;
    const r = deck.loaded.rendered;
    const pos = this.computeCurrentPositionSec(deck, ctxNow);
    const dur = Math.max(0.01, r.durationSec);
    let sc = r.timeline[0];
    for (const entry of r.timeline) {
      if (pos >= entry.startSec && pos < entry.endSec) {
        sc = entry;
        break;
      }
    }
    const beatsPerBar = sc?.timeSignature === "3/4" ? 3 : 4;
    const stepsPerBar = sc?.timeSignature === "3/4" ? 12 : 16;
    const barDur = (60 / r.bpm) * beatsPerBar;
    const localSec = sc ? Math.max(0, pos - sc.startSec) : pos;
    const currentBar = sc ? Math.min(r.totalBars, sc.startBar + Math.floor(localSec / barDur) + 1) : 1;
    const stepIndex = Math.floor(((localSec % barDur) / barDur) * stepsPerBar) % stepsPerBar;

    return {
      playing: deck.playing,
      positionSec: pos,
      durationSec: dur,
      progress01: Math.max(0, Math.min(1, pos / dur)),
      currentBar,
      totalBars: r.totalBars,
      currentSceneIndex: sc?.index ?? 0,
      currentSectionLabel: sc ? sc.labelEn.toUpperCase() : "READY",
      stepIndex,
      loopRollBars: deck.loopRollBars,
    };
  }

  private startPolling(): void {
    if (this.pollTimer !== null) return;
    const stemTimeBuf = new Float32Array(256);
    const masterTimeBuf = new Float32Array(2048);
    const masterFreqDb = new Float32Array(1024);
    const mags = new Float32Array(1024);

    this.pollTimer = window.setInterval(() => {
      if (!this.ctx || !this.masterAnalyser) return;
      const nowSec = this.ctx.currentTime;
      const tA = this.buildDeckTelemetry(this.deckA, nowSec);
      const tB = this.buildDeckTelemetry(this.deckB, nowSec);

      const meterDeck = this.getDeck(this.activeMeterDeck) ?? this.deckA;
      const meters = {} as Record<StemId, number>;
      for (const id of STEM_IDS) {
        const an = meterDeck?.stemAnalysers[id];
        if (an && meterDeck?.playing) {
          an.getFloatTimeDomainData(stemTimeBuf);
          meters[id] = Math.min(1, rmsLinear(stemTimeBuf) * 3.4);
        } else {
          meters[id] = 0;
        }
      }
      this.callbacks.onTelemetry(tA, tB, meters);

      // Emit acoustic snapshot for deck.gl stage whenever listening or playing
      const anyPlaying = this.listening || tA.playing || tB.playing;
      if (!anyPlaying) return;

      this.masterAnalyser.getFloatTimeDomainData(masterTimeBuf);
      this.masterAnalyser.getFloatFrequencyData(masterFreqDb);
      const rms = rmsLinear(masterTimeBuf);
      for (let i = 0; i < masterFreqDb.length; i++) {
        const db = masterFreqDb[i];
        mags[i] = Number.isFinite(db) && db > -100 ? Math.pow(10, db / 20) : 0;
      }
      const binHz = this.ctx.sampleRate / this.masterAnalyser.fftSize;
      const loStart = Math.max(1, Math.floor(30 / binHz));
      const loEnd = Math.min(mags.length - 1, Math.ceil(150 / binHz));
      let lowSq = 0;
      let lowCount = 0;
      for (let i = loStart; i <= loEnd; i++) {
        lowSq += mags[i] * mags[i];
        lowCount++;
      }
      const lowRms = lowCount > 0 ? Math.sqrt(lowSq / lowCount) : 0;
      if (
        ((lowRms > 0.024 && lowRms - this.prevLowRms > 0.012) ||
          (lowRms <= 0.024 && rms > 0.025 && rms - this.prevRms > 0.014)) &&
        nowSec - this.lastOnsetSec >= 0.34
      ) {
        this.onsetTimes.push(nowSec);
        this.lastOnsetSec = nowSec;
      }
      this.prevRms = rms;
      this.prevLowRms = lowRms;
      this.onsetTimes = this.onsetTimes.filter((t) => nowSec - t <= 10);

      const spec = spectralFeatures(mags, this.ctx.sampleRate, this.masterAnalyser.fftSize);
      const snap = buildFeatureSnapshot({
        rmsLinear: rms,
        spectralCentroidHz: spec.spectralCentroidHz,
        bandLow: spec.bandLow,
        bandMid: spec.bandMid,
        bandHigh: spec.bandHigh,
        chroma: spec.chroma,
        spectrum32: spec.spectrum32,
        onsetTimesSec: this.onsetTimes,
        windowSec: 6.0,
        sourceMode: this.sourceMode,
        observedAt: new Date().toISOString(),
      });
      if (this.snapshotHistory.length >= 10) {
        const fresh = detectTransition(this.snapshotHistory[0], snap);
        if (fresh.detected) {
          this.lastAlert = fresh;
          this.alertHoldUntil = nowSec + 2.0;
        } else if (nowSec > this.alertHoldUntil) {
          this.lastAlert = fresh;
        }
      }
      this.snapshotHistory.push(snap);
      if (this.snapshotHistory.length > 10) this.snapshotHistory.shift();

      const bpmForPhase =
        (this.deckA?.playing ? this.deckA.loaded?.rendered.bpm : null) ??
        (this.deckB?.playing ? this.deckB.loaded?.rendered.bpm : null) ??
        snap.bpm ??
        120;
      const beatPhase = (nowSec * (bpmForPhase / 60)) % 1;
      this.callbacks.onSnapshot(snap, this.lastAlert, beatPhase);
    }, 55);
  }

  public dispose(): void {
    this.stopListening();
    if (this.deckA) this.stopDeckSources(this.deckA);
    if (this.deckB) this.stopDeckSources(this.deckB);
    if (this.pollTimer !== null) {
      window.clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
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
