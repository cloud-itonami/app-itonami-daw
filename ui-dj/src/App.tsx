import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useOsdkTheme } from "@osdk/react-components/experimental/theme";
import {
  getStylePreset,
  RIGHTS_STATUS_ORIGINAL,
  type SectionId,
  type StylePresetId,
} from "@kami-daw/osdk-presets";
import {
  buildFeatureSnapshot,
  buildStylePrompt,
  clampDurationSec,
  DEFAULT_MODEL,
  DEFAULT_NEUTRAL_PROMPT,
  equalPowerGains,
  filterNormToHz,
  keyToCamelot,
  planDeckTransition,
  proposeGeneration,
  sanitizeStylePrompt,
  STYLE_CHIPS,
  validLoopbackBridgeUrl,
  type FeatureSnapshot,
  type SourceMode,
  type TransitionAlert,
} from "./audio/dsp";
import {
  extractWaveformPeaks,
  KamiDjAudioEngine,
  synthesizeOfflinePreview,
  synthesizeProceduralTrack,
  type LoadedDeckBTrack,
} from "./audio/engine";
import { DeckStage, type StageMode } from "./components/DeckStage";
import { OntologyView } from "./components/OntologyView";
import { StylePresetPanel } from "./components/StylePresetPanel";
import { WaveformCanvas } from "./components/WaveformCanvas";
import type {
  LocalOntologyRecord,
  LocalOsdkRuntime,
  LocalStoreSnapshot,
} from "./osdk/localClient";

const DEFAULT_BRIDGE_BASE = "http://127.0.0.1:18791";
const INITIAL_SNAPSHOT: FeatureSnapshot = buildFeatureSnapshot({
  rmsLinear: 0,
  spectralCentroidHz: 0,
  bandLow: 0,
  bandMid: 0,
  bandHigh: 0,
  chroma: new Array<number>(12).fill(0),
  spectrum32: new Array<number>(32).fill(0),
  onsetTimesSec: [],
  windowSec: 8,
  sourceMode: "room-loop",
});

type MainTab = "console" | "ontology";

interface BridgeHealth {
  readonly status: "checking" | "online" | "offline";
  readonly allowExec: boolean;
  readonly target: string;
}

export function App({ runtime }: { readonly runtime: LocalOsdkRuntime }) {
  const { resolvedTheme, setTheme } = useOsdkTheme();
  const [tab, setTab] = useState<MainTab>("console");
  const [stageMode, setStageMode] = useState<StageMode>("acoustic");
  const [sourceMode, setSourceMode] = useState<SourceMode>("room-loop");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [listening, setListening] = useState(false);
  const [ctxState, setCtxState] = useState<AudioContextState | "closed">("suspended");
  const [snapshot, setSnapshot] = useState<FeatureSnapshot>(INITIAL_SNAPSHOT);
  const [alert, setAlert] = useState<TransitionAlert>({
    detected: false,
    reasons: [],
    rmsDeltaDb: 0,
    centroidDeltaHz: 0,
    severity: "none",
  });
  const [beatPhase, setBeatPhase] = useState(0);
  const [trajectory, setTrajectory] = useState<readonly { centroidNorm: number; rms: number }[]>([]);
  const [keyHistory, setKeyHistory] = useState<readonly string[]>([]);

  // Mixer controls
  const [crossfade, setCrossfade] = useState(0.0);
  const [filterNorm, setFilterNorm] = useState(1.0);
  const [masterGain, setMasterGain] = useState(0.85);
  const [bpmSync, setBpmSync] = useState(true);
  const [deckBLoop, setDeckBLoop] = useState(true);

  // Style & structure preset controls (AWAI-5114)
  const initialPreset = getStylePreset("bossa-house-sparkle");
  const [presetId, setPresetId] = useState<StylePresetId>(initialPreset.presetId);
  const [section, setSection] = useState<SectionId>("groove");
  const [presetBpm, setPresetBpm] = useState<number>(initialPreset.defaultBpm);
  const [selectedKey, setSelectedKey] = useState<string>(initialPreset.defaultKey);
  const [swingPercent, setSwingPercent] = useState<number>(initialPreset.swingPercent);
  const [bars, setBars] = useState<4 | 8 | 16>(4);
  const [energy, setEnergy] = useState<number>(0.78);
  const [targetDeck, setTargetDeck] = useState<"A" | "B">("B");
  const [deckATake, setDeckATake] = useState<LoadedDeckBTrack | null>(null);
  const [deckAPlaying, setDeckAPlaying] = useState(false);
  const [deckAProgress, setDeckAProgress] = useState(0);

  // Proposal controls
  const [prompt, setPrompt] = useState(initialPreset.generationPromptTemplate);
  const [promptTouched, setPromptTouched] = useState(true);
  const [bpmOverride, setBpmOverride] = useState<string>(String(initialPreset.defaultBpm));
  const [durationSec, setDurationSec] = useState(8);
  const [seed, setSeed] = useState(5114);
  const [consentBridge, setConsentBridge] = useState(false);
  const [bridgeHealth, setBridgeHealth] = useState<BridgeHealth>({
    status: "checking",
    allowExec: false,
    target: "unknown",
  });

  // Deck B state
  const [generating, setGenerating] = useState<"none" | "bridge" | "synth">("none");
  const [genElapsed, setGenElapsed] = useState(0);
  const [activeTake, setActiveTake] = useState<LoadedDeckBTrack | null>(null);
  const [takes, setTakes] = useState<readonly LoadedDeckBTrack[]>([]);
  const [deckBPlaying, setDeckBPlaying] = useState(false);
  const [deckBProgress, setDeckBProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // OSDK state
  const [storeSnapshot, setStoreSnapshot] = useState<LocalStoreSnapshot>(() =>
    runtime.getSnapshot(),
  );
  const [selectedRecord, setSelectedRecord] = useState<LocalOntologyRecord | null>(null);
  const [inspectorOpen, setInspectorOpen] = useState(false);

  const sessionIdRef = useRef<string | null>(null);
  const lastSnapshotCommitMsRef = useRef<number>(0);
  const engineRef = useRef<KamiDjAudioEngine | null>(null);
  const genTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return runtime.subscribe(() => {
      setStoreSnapshot(runtime.getSnapshot());
    });
  }, [runtime]);

  // Instantiate WebAudio engine once and ensure strict teardown on unmount
  useEffect(() => {
    const engine = new KamiDjAudioEngine({
      onSnapshot: (snap, trAlert, phase) => {
        setSnapshot(snap);
        setAlert(trAlert);
        setBeatPhase(phase);
        setTrajectory((prev) => {
          const next = [
            ...prev,
            {
              centroidNorm: Math.min(1, snap.spectralCentroidHz / 6000),
              rms: Math.min(1, snap.rmsLinear),
            },
          ];
          return next.length > 48 ? next.slice(next.length - 48) : next;
        });
        if (snap.key) {
          setKeyHistory((prev) => {
            if (prev[prev.length - 1] === snap.key) return prev;
            const next = [...prev, snap.key!];
            return next.length > 16 ? next.slice(next.length - 16) : next;
          });
        }
        const nowMs = Date.now();
        if (sessionIdRef.current && nowMs - lastSnapshotCommitMsRef.current >= 4000) {
          lastSnapshotCommitMsRef.current = nowMs;
          const iso = new Date().toISOString();
          void runtime.executeTwoPhaseAction("record-audio-feature-snapshot", {
            entityId: `snap-${nowMs}`,
            listeningSessionId: sessionIdRef.current,
            rmsLinear: snap.rmsLinear,
            rmsDbfs: snap.rmsDbfs,
            spectralCentroidHz: snap.spectralCentroidHz,
            bandLowRatio: snap.bands.low,
            bandMidRatio: snap.bands.mid,
            bandHighRatio: snap.bands.high,
            onsetDensity: snap.onsetDensity,
            estimatedBpm: snap.bpm,
            bpmConfidence: snap.bpmConfidence,
            bpmStatus: snap.bpmStatus,
            estimatedKey: snap.key,
            keyConfidence: snap.keyConfidence,
            keyStatus: snap.keyStatus,
            observedAt: iso,
            createdAt: iso,
            egressPermitted: false,
            rawAudioBytesSent: 0,
            governanceStatus: "recorded",
          });
        }
      },
      onContextState: (st) => setCtxState(st),
      onDeckBPosition: (prog, playing) => {
        setDeckBProgress(prog);
        setDeckBPlaying(playing);
      },
      onDeckAPosition: (prog, playing) => {
        setDeckAProgress(prog);
        setDeckAPlaying(playing);
      },
      onError: (msg) => {
        setErrorMsg(msg);
        setListening(false);
      },
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
      if (genTimerRef.current !== null) window.clearInterval(genTimerRef.current);
    };
  }, [runtime]);

  // Poll loopback bridge /health cleanly (zero external egress)
  const checkBridgeHealth = useCallback(async () => {
    try {
      const resp = await fetch(`${DEFAULT_BRIDGE_BASE}/health`, {
        method: "GET",
        cache: "no-store",
      });
      if (!resp.ok) {
        setBridgeHealth({ status: "offline", allowExec: false, target: "error" });
        return;
      }
      const data = (await resp.json()) as {
        allowExec?: boolean;
        executionTarget?: string;
      };
      setBridgeHealth({
        status: "online",
        allowExec: Boolean(data.allowExec),
        target: String(data.executionTarget ?? "local"),
      });
    } catch {
      setBridgeHealth({ status: "offline", allowExec: false, target: "unreachable" });
    }
  }, []);

  useEffect(() => {
    void checkBridgeHealth();
    const id = window.setInterval(() => {
      void checkBridgeHealth();
    }, 15_000);
    return () => window.clearInterval(id);
  }, [checkBridgeHealth]);

  // Keep auto-prompt synced with room features until the DJ edits it
  useEffect(() => {
    if (!promptTouched && listening && snapshot.rmsLinear > 0.01) {
      setPrompt(buildStylePrompt(snapshot));
    }
  }, [listening, promptTouched, snapshot]);

  const filterHz = filterNormToHz(filterNorm);
  const gains = equalPowerGains(crossfade);

  const effectiveBpm = useMemo(() => {
    const parsed = Number(bpmOverride);
    if (bpmOverride.trim() !== "" && Number.isFinite(parsed) && parsed >= 60 && parsed <= 190) {
      return parsed;
    }
    return snapshot.bpm;
  }, [bpmOverride, snapshot.bpm]);

  const activePreset = getStylePreset(presetId);

  const currentProposal = useMemo(
    () =>
      proposeGeneration(
        effectiveBpm !== snapshot.bpm
          ? {
              ...snapshot,
              bpm: effectiveBpm,
              bpmStatus: effectiveBpm !== null ? "hypothesis" : "unmeasured",
            }
          : snapshot,
        {
          durationSec,
          egressMode: consentBridge ? "loopback-bridge" : "egress-off",
          model: DEFAULT_MODEL,
          seed,
          stylePrompt: sanitizeStylePrompt(prompt),
          stylePresetId: presetId,
          section,
          timeSignature: activePreset.timeSignature,
          swingPercent,
          bars,
          targetDeck,
        },
      ),
    [
      activePreset.timeSignature,
      bars,
      consentBridge,
      durationSec,
      effectiveBpm,
      presetId,
      prompt,
      section,
      seed,
      snapshot,
      swingPercent,
      targetDeck,
    ],
  );

  const transitionPlan = useMemo(
    () =>
      planDeckTransition(snapshot, currentProposal, {
        filterCutoffHz: filterHz,
        loopBars: 4,
      }),
    [currentProposal, filterHz, snapshot],
  );

  const appliedRate = bpmSync
    ? activeTake
      ? planDeckTransition(snapshot, { ...currentProposal, bpm: activeTake.bpm }).playbackRate
      : transitionPlan.playbackRate
    : 1.0;

  useEffect(() => {
    engineRef.current?.setCrossfade(crossfade);
  }, [crossfade]);

  useEffect(() => {
    engineRef.current?.setFilterCutoffHz(filterHz);
  }, [filterHz]);

  useEffect(() => {
    engineRef.current?.setMasterGain(masterGain);
  }, [masterGain]);

  useEffect(() => {
    engineRef.current?.setPlaybackRate(appliedRate);
  }, [appliedRate]);

  useEffect(() => {
    engineRef.current?.setDeckBLoop(deckBLoop);
  }, [deckBLoop]);

  const handleToggleListening = async () => {
    const engine = engineRef.current;
    if (!engine) return;
    setErrorMsg(null);
    if (listening) {
      engine.stopListening();
      setListening(false);
      return;
    }
    engine.stopDeckAGenerated();
    if (sourceMode === "audio-file" && !selectedFile) {
      fileInputRef.current?.click();
      return;
    }
    const sessId = `sess-${Date.now()}`;
    sessionIdRef.current = sessId;
    lastSnapshotCommitMsRef.current = 0;
    const iso = new Date().toISOString();
    void runtime.executeTwoPhaseAction("start-listening-session", {
      entityId: sessId,
      workspaceSessionId: "ws-kami-dj-local",
      sourceMode,
      isActive: true,
      startedAt: iso,
      createdAt: iso,
      egressPermitted: false,
      rawAudioBytesSent: 0,
      governanceStatus: "recorded",
    });

    await engine.startListening(sourceMode, selectedFile ?? undefined);
    setListening(engine.isListening());
  };

  const recordProposalAndTransition = async (
    proposalId: string,
    modelName: string,
    meta?: {
      readonly prompt?: string;
      readonly bpm?: number | null;
      readonly musicalKey?: string | null;
      readonly durationSec?: number;
      readonly stylePresetId?: StylePresetId;
      readonly section?: SectionId;
      readonly timeSignature?: "3/4" | "4/4";
      readonly swingPercent?: number;
      readonly bars?: 4 | 8 | 16;
      readonly targetDeck?: "A" | "B";
    },
  ) => {
    const iso = new Date().toISOString();
    const latestSnapId =
      storeSnapshot.recordsByType.AudioFeatureSnapshot[0]?.__primaryKey ??
      `snap-manual-${Date.now()}`;

    await runtime.executeTwoPhaseAction("propose-generation", {
      entityId: proposalId,
      featureSnapshotId: latestSnapId,
      bpm: meta?.bpm ?? currentProposal.bpm,
      musicalKey: meta?.musicalKey ?? currentProposal.key ?? selectedKey,
      energy: currentProposal.energy,
      stylePrompt: sanitizeStylePrompt(meta?.prompt ?? currentProposal.stylePrompt),
      durationSec: clampDurationSec(meta?.durationSec ?? currentProposal.durationSec),
      seed: currentProposal.seed,
      model: modelName,
      epistemicStatus: "hypothesis",
      egressMode: modelName === "musicgen-small" ? currentProposal.egressMode : "egress-off",
      stylePresetId: meta?.stylePresetId ?? presetId,
      section: meta?.section ?? section,
      timeSignature: meta?.timeSignature ?? activePreset.timeSignature,
      swingPercent: meta?.swingPercent ?? swingPercent,
      bars: meta?.bars ?? bars,
      targetDeck: meta?.targetDeck ?? targetDeck,
      rightsStatus: RIGHTS_STATUS_ORIGINAL,
      usesCopyrightedSamplesOrMelodies: false,
      officialEndorsement: false,
      createdAt: iso,
      egressPermitted: false,
      rawAudioBytesSent: 0,
      governanceStatus: "recorded",
    });

    await runtime.executeTwoPhaseAction("plan-deck-transition", {
      entityId: `plan-${Date.now()}`,
      proposalId,
      playbackRate: transitionPlan.playbackRate,
      crossfadeSec: transitionPlan.crossfadeSec,
      crossfadeCurve: "equal-power",
      filterCutoffHz: filterHz,
      loopBars: meta?.bars ?? transitionPlan.loopBars,
      epistemicStatus: "hypothesis",
      createdAt: iso,
      egressPermitted: false,
      rawAudioBytesSent: 0,
      governanceStatus: "recorded",
    });
  };

  const handlePresetChange = (nextId: StylePresetId) => {
    const nextPreset = getStylePreset(nextId);
    setPresetId(nextId);
    setPresetBpm(nextPreset.defaultBpm);
    setBpmOverride(String(nextPreset.defaultBpm));
    setSelectedKey(nextPreset.defaultKey);
    setSwingPercent(nextPreset.swingPercent);
    setPrompt(nextPreset.generationPromptTemplate);
    setPromptTouched(true);
  };

  const handleGenerateProcedural = async () => {
    setErrorMsg(null);
    setGenerating("synth");
    startGenTimer();
    try {
      const take = await synthesizeProceduralTrack({
        presetId,
        section,
        bpm: presetBpm,
        key: selectedKey,
        swingPercent,
        bars,
        energy,
        seed,
        targetDeck,
      });
      if (targetDeck === "A") {
        engineRef.current?.stopListening();
        setListening(false);
        engineRef.current?.loadDeckABuffer(take.buffer);
        setDeckATake(take);
      } else {
        engineRef.current?.loadDeckBBuffer(take.buffer);
        setActiveTake(take);
      }
      setTakes((prev) => [take, ...prev].slice(0, 12));
      await recordProposalAndTransition(take.id, "procedural-synth", {
        prompt: take.prompt,
        bpm: take.bpm,
        musicalKey: take.key,
        durationSec: take.durationSec,
        stylePresetId: presetId,
        section,
        timeSignature: take.timeSignature,
        swingPercent: take.swingPercent,
        bars: take.bars,
        targetDeck,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      stopGenTimer();
      setGenerating("none");
    }
  };

  const startGenTimer = () => {
    setGenElapsed(0);
    const t0 = Date.now();
    if (genTimerRef.current !== null) window.clearInterval(genTimerRef.current);
    genTimerRef.current = window.setInterval(() => {
      setGenElapsed((Date.now() - t0) / 1000);
    }, 100);
  };

  const stopGenTimer = () => {
    if (genTimerRef.current !== null) {
      window.clearInterval(genTimerRef.current);
      genTimerRef.current = null;
    }
  };

  const handleOfflineSynth = async () => {
    setErrorMsg(null);
    setGenerating("synth");
    startGenTimer();
    try {
      const take = await synthesizeOfflinePreview(currentProposal);
      engineRef.current?.loadDeckBBuffer(take.buffer);
      setActiveTake(take);
      setTakes((prev) => [take, ...prev].slice(0, 10));
      await recordProposalAndTransition(take.id, "offline-synth-preview");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      stopGenTimer();
      setGenerating("none");
    }
  };

  const handleGenerateBridge = async () => {
    setErrorMsg(null);
    if (!consentBridge) {
      setErrorMsg("Enable loopback bridge consent before invoking MusicGen.");
      return;
    }
    const url = `${DEFAULT_BRIDGE_BASE}/generate`;
    if (!validLoopbackBridgeUrl(url)) {
      setErrorMsg("Blocked non-loopback or reserved bridge URL.");
      return;
    }
    setGenerating("bridge");
    startGenTimer();
    const t0 = performance.now();
    try {
      const proposalId = `prop-mg-${currentProposal.seed}-${Date.now()}`;
      const resp = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          proposalId,
          stylePrompt: currentProposal.stylePrompt,
          bpm: currentProposal.bpm,
          key: currentProposal.key,
          energy: currentProposal.energy,
          durationSec: currentProposal.durationSec,
          seed: currentProposal.seed,
          model: currentProposal.model,
          egressMode: "loopback-bridge",
          consentGranted: true,
          rawAudioBytesSent: 0,
          epistemicStatus: "hypothesis",
        }),
      });
      const contentType = resp.headers.get("content-type") ?? "";
      if (!resp.ok) {
        const body = await resp.text();
        throw new Error(`Bridge error (${resp.status}): ${body.slice(0, 180)}`);
      }
      if (!contentType.includes("audio/wav")) {
        const receipt = (await resp.json()) as { mode?: string };
        setErrorMsg(
          `Bridge responded in ${receipt.mode ?? "dry-run"} mode (start bridge with --allow-exec for WAV).`,
        );
        return;
      }
      const rawBuf = await resp.arrayBuffer();
      const wavBlob = new Blob([rawBuf], { type: "audio/wav" });
      const engine = engineRef.current;
      if (!engine) return;
      const decoded = await engine.decodeWavArrayBuffer(rawBuf);
      const elapsedSec = Math.round(((performance.now() - t0) / 1000) * 100) / 100;
      const digestBuf = await globalThis.crypto.subtle.digest("SHA-256", rawBuf);
      const sha256 = Array.from(new Uint8Array(digestBuf))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");

      const take: LoadedDeckBTrack = {
        id: proposalId,
        label: `LOOPBACK BRIDGE — ${currentProposal.model}`,
        origin: "loopback-bridge",
        model: currentProposal.model,
        durationSec: Math.round(decoded.duration * 100) / 100,
        sampleRate: decoded.sampleRate,
        bpm: currentProposal.bpm,
        key: currentProposal.key,
        seed: currentProposal.seed,
        prompt: currentProposal.stylePrompt,
        sha256,
        peaks: extractWaveformPeaks(decoded, 96),
        wavBlob,
        buffer: decoded,
        createdAt: new Date().toISOString(),
        elapsedSec,
        rightsStatus: RIGHTS_STATUS_ORIGINAL,
        usesCopyrightedSamplesOrMelodies: false,
        officialEndorsement: false,
      };
      engine.loadDeckBBuffer(decoded);
      setActiveTake(take);
      setTakes((prev) => [take, ...prev].slice(0, 10));
      await recordProposalAndTransition(take.id, currentProposal.model);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      stopGenTimer();
      setGenerating("none");
    }
  };

  const handleToggleDeckA = async () => {
    const engine = engineRef.current;
    if (!engine || !deckATake) return;
    if (deckAPlaying) {
      engine.stopDeckAGenerated();
    } else {
      engine.stopListening();
      setListening(false);
      await engine.playDeckAGenerated();
    }
  };

  const handleToggleDeckB = async () => {
    const engine = engineRef.current;
    if (!engine || !activeTake) return;
    if (deckBPlaying) {
      engine.stopDeckB();
    } else {
      await engine.playDeckB();
    }
  };

  const handleDownloadTrack = (track: LoadedDeckBTrack | null) => {
    if (!track) return;
    const url = URL.createObjectURL(track.wavBlob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${track.id}.wav`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDownloadWav = () => handleDownloadTrack(activeTake);

  const handleSelectRecord = (rec: LocalOntologyRecord) => {
    setSelectedRecord(rec);
    setInspectorOpen(true);
  };

  const camelotA = keyToCamelot(snapshot.key);
  const rmsBarPct = Math.max(0, Math.min(100, ((snapshot.rmsDbfs + 60) / 60) * 100));
  const beatLedOn = listening && beatPhase < 0.22;

  return (
    <div className="app-shell">
      {/* ── Top Telemetry Bar ── */}
      <header className="telemetry-bar">
        <div className="brand-cluster">
          <div className="brand-mark">
            <span className="brand-dot" aria-hidden="true" />
            <span>KAMI DJ</span>
          </div>
          <div className="telemetry-metrics">
            <div className="bpm-hero" aria-label="Detected BPM">
              <span className={`beat-led ${beatLedOn ? "pulse" : ""}`} aria-hidden="true" />
              <span className="bpm-value">
                {snapshot.bpm !== null ? snapshot.bpm.toFixed(1) : "—"}
              </span>
              <span className="bpm-unit">
                BPM {snapshot.bpm !== null ? `c${snapshot.bpmConfidence.toFixed(2)}` : "unmeasured"}
              </span>
            </div>

            <span className="chip chip-cyan" title="Heuristic Krumhansl-Schmuckler estimate">
              KEY* {camelotA ? `${camelotA.code} · ${camelotA.shortLabel}` : "unmeasured"}
            </span>

            <div className="rms-mini" title="Local RMS level (dBFS)">
              <span>{snapshot.rmsDbfs.toFixed(1)} dB</span>
              <span className="rms-mini-track">
                <span className="rms-mini-fill" style={{ width: `${rmsBarPct}%` }} />
              </span>
            </div>

            <span
              className={`chip ${ctxState === "running" ? "chip-emerald" : "chip-amber"}`}
              data-testid="audio-ctx-chip"
            >
              CTX: {ctxState}
            </span>

            <span className="chip chip-emerald" data-testid="privacy-pill">
              rawAudioBytesSent: 0 · {consentBridge ? "loopback-bridge" : "egress-off"}
            </span>
          </div>
        </div>

        <nav className="nav-cluster" aria-label="Workspace views">
          <button
            type="button"
            className={`tab-btn ${tab === "console" ? "active" : ""}`}
            onClick={() => setTab("console")}
          >
            <span>Console</span>
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === "ontology" ? "active" : ""}`}
            onClick={() => setTab("ontology")}
          >
            <span>Ontology ({storeSnapshot.receipts.length})</span>
          </button>
          <a className="legacy-link" href="./daw/">
            Legacy DAW
          </a>
          <button
            type="button"
            className="chip-btn"
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            title="Toggle color scheme"
          >
            <span>{resolvedTheme === "dark" ? "Light" : "Dark"}</span>
          </button>
        </nav>
      </header>

      {errorMsg && (
        <div style={{ padding: "8px 14px 0" }}>
          <div className="error-banner" role="alert">
            <span>{errorMsg}</span>
            <button type="button" className="chip-btn" onClick={() => setErrorMsg(null)}>
              <span>Dismiss</span>
            </button>
          </div>
        </div>
      )}

      {tab === "ontology" ? (
        <OntologyView
          ontologyRid={runtime.ontologyRid}
          storeSnapshot={storeSnapshot}
          selectedRecord={selectedRecord}
          onSelectRecord={handleSelectRecord}
        />
      ) : (
        <main className="main-console">
          {/* ── Center Hero deck.gl Stage + Optional Inspector ── */}
          <div className={`stage-row ${inspectorOpen ? "with-inspector" : ""}`}>
            <DeckStage
              mode={stageMode}
              onModeChange={setStageMode}
              snapshot={snapshot}
              trajectory={trajectory}
              beatPhase={beatPhase}
              crossfade={crossfade}
              filterHz={filterHz}
              listening={listening}
              deckBPlaying={deckBPlaying}
              proposedKey={currentProposal.key ?? selectedKey}
              preferredCamelotKeys={activePreset.preferredCamelotKeys}
              keyHistory={keyHistory}
              storeSnapshot={storeSnapshot}
              selectedRecordId={selectedRecord?.__primaryKey ?? null}
              onSelectRecord={handleSelectRecord}
            />

            {inspectorOpen && (
              <aside className="inspector-panel" aria-label="OSDK Object Inspector">
                <div className="inspector-header">
                  <span>{selectedRecord ? selectedRecord.__apiName : "Object Inspector"}</span>
                  <button
                    type="button"
                    className="chip-btn"
                    onClick={() => setInspectorOpen(false)}
                  >
                    <span>Close</span>
                  </button>
                </div>
                <div className="inspector-body">
                  {selectedRecord ? (
                    Object.entries(selectedRecord).map(([k, v]) => (
                      <div key={k} className="inspector-kv">
                        <span className="inspector-k">{k}</span>
                        <span className="inspector-v">{String(v ?? "null")}</span>
                      </div>
                    ))
                  ) : (
                    <span style={{ color: "var(--ink-muted)" }}>
                      Click any node in Ontology Graph mode.
                    </span>
                  )}
                </div>
              </aside>
            )}
          </div>

          {/* ── Original Structural Style Presets (AWAI-5114 / JUN-1837) ── */}
          <StylePresetPanel
            presetId={presetId}
            onPresetChange={handlePresetChange}
            section={section}
            onSectionChange={setSection}
            bpm={presetBpm}
            onBpmChange={(next) => {
              setPresetBpm(next);
              setBpmOverride(String(next));
            }}
            selectedKey={selectedKey}
            onKeyChange={setSelectedKey}
            swingPercent={swingPercent}
            onSwingChange={setSwingPercent}
            energy={energy}
            onEnergyChange={setEnergy}
            bars={bars}
            onBarsChange={setBars}
            targetDeck={targetDeck}
            onTargetDeckChange={setTargetDeck}
            seed={seed}
            onSeedChange={setSeed}
            generating={generating === "synth"}
            genElapsed={genElapsed}
            onGenerateAndLoad={() => void handleGenerateProcedural()}
          />

          {/* ── Lower 2-Deck DJ Console ── */}
          <section className="decks-grid" aria-label="Two-deck DJ console">
            {/* Deck A: Room Input */}
            <div className="deck-panel deck-a">
              <div className="panel-head">
                <h2 className="panel-title cyan">Deck A · Room Input</h2>
                <span className="chip">{sourceMode}</span>
              </div>

              <div className="segmented" role="group" aria-label="Deck A input source">
                {(["room-loop", "microphone", "audio-file"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={`seg-btn ${sourceMode === m ? "active" : ""}`}
                    onClick={() => {
                      setSourceMode(m);
                      if (m === "audio-file" && !selectedFile) {
                        fileInputRef.current?.click();
                      }
                    }}
                  >
                    <span>
                      {m === "room-loop" ? "Room Loop" : m === "microphone" ? "Microphone" : "Audio File"}
                    </span>
                  </button>
                ))}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*"
                style={{ display: "none" }}
                onChange={(e) => {
                  const f = e.target.files?.[0] ?? null;
                  setSelectedFile(f);
                  if (f) setSourceMode("audio-file");
                }}
              />

              <button
                type="button"
                data-testid="listen-toggle-btn"
                className={`btn-primary-a ${listening ? "listening" : ""}`}
                onClick={() => void handleToggleListening()}
              >
                <span>{listening ? "Stop Listening" : "Start Listening"}</span>
              </button>

              <div className="meters-grid">
                <div className="meter-row">
                  <span>LOW</span>
                  <div className="meter-track">
                    <div
                      className="meter-fill low"
                      style={{ width: `${Math.round(snapshot.bands.low * 100)}%` }}
                    />
                  </div>
                  <span style={{ textAlign: "right" }}>
                    {Math.round(snapshot.bands.low * 100)}%
                  </span>
                </div>
                <div className="meter-row">
                  <span>MID</span>
                  <div className="meter-track">
                    <div
                      className="meter-fill mid"
                      style={{ width: `${Math.round(snapshot.bands.mid * 100)}%` }}
                    />
                  </div>
                  <span style={{ textAlign: "right" }}>
                    {Math.round(snapshot.bands.mid * 100)}%
                  </span>
                </div>
                <div className="meter-row">
                  <span>HIGH</span>
                  <div className="meter-track">
                    <div
                      className="meter-fill high"
                      style={{ width: `${Math.round(snapshot.bands.high * 100)}%` }}
                    />
                  </div>
                  <span style={{ textAlign: "right" }}>
                    {Math.round(snapshot.bands.high * 100)}%
                  </span>
                </div>
              </div>

              <div className="stat-row">
                <div className="stat-box">
                  <div className="stat-label">Centroid</div>
                  <div className="stat-val">{snapshot.spectralCentroidHz.toFixed(0)} Hz</div>
                </div>
                <div className="stat-box">
                  <div className="stat-label">Onsets / s</div>
                  <div className="stat-val">{snapshot.onsetDensity.toFixed(2)}</div>
                </div>
              </div>

              {/* Strictly fixed-height slot so buttons never jump */}
              <div
                data-testid="transition-alert-slot"
                className={`alert-slot ${alert.detected ? `active-${alert.severity}` : ""}`}
              >
                <span>
                  {alert.detected
                    ? `SHIFT: ${alert.reasons.join(", ")}`
                    : listening
                      ? "Transition Monitor: Steady"
                      : "Transition Monitor: Standby"}
                </span>
                <span>{alert.detected ? `${alert.rmsDeltaDb > 0 ? "+" : ""}${alert.rmsDeltaDb} dB` : ""}</span>
              </div>

              {deckATake && (
                <div className="waveform-box" data-testid="decka-generated-box">
                  <WaveformCanvas
                    peaks={deckATake.peaks}
                    progress01={deckAProgress}
                    playing={deckAPlaying}
                    accent="#38bdf8"
                  />
                  <div className="deckb-meta">
                    <span className="origin-badge synth">
                      {deckATake.presetId ?? "preset"} · {deckATake.section ?? "—"} · {deckATake.timeSignature ?? "4/4"}
                    </span>
                    <span>{deckATake.durationSec.toFixed(1)}s · {deckATake.bpm ?? "—"} BPM</span>
                  </div>
                  <div className="deckb-transport">
                    <button
                      type="button"
                      data-testid="decka-play-btn"
                      onClick={() => void handleToggleDeckA()}
                    >
                      <span>{deckAPlaying ? "Stop Deck A" : "Play Deck A"}</span>
                    </button>
                    <button type="button" onClick={() => handleDownloadTrack(deckATake)}>
                      <span>Download WAV</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Center Mixer */}
            <div className="deck-panel mixer-center">
              <div className="panel-head">
                <h2 className="panel-title amber">Center Mixer</h2>
                <span className="chip">Equal-Power</span>
              </div>

              <div className="fader-group">
                <div className="fader-label">
                  <span>A {Math.round(gains.deckA * 100)}%</span>
                  <strong>CROSSFADER</strong>
                  <span>B {Math.round(gains.deckB * 100)}%</span>
                </div>
                <input
                  type="range"
                  className="xfade"
                  aria-label="Deck A to Deck B crossfader"
                  min={0}
                  max={1}
                  step={0.01}
                  value={crossfade}
                  onChange={(e) => setCrossfade(Number(e.target.value))}
                />
                <div className="snap-row">
                  <button type="button" onClick={() => setCrossfade(0)}>
                    <span>A</span>
                  </button>
                  <button type="button" onClick={() => setCrossfade(0.5)}>
                    <span>50/50</span>
                  </button>
                  <button type="button" onClick={() => setCrossfade(1)}>
                    <span>B</span>
                  </button>
                </div>
              </div>

              <div className="fader-group">
                <div className="fader-label">
                  <span>DJ LPF CUTOFF</span>
                  <span>
                    {filterHz >= 1000 ? `${(filterHz / 1000).toFixed(2)} kHz` : `${filterHz} Hz`}
                  </span>
                </div>
                <input
                  type="range"
                  aria-label="DJ Lowpass filter cutoff"
                  min={0}
                  max={1}
                  step={0.01}
                  value={filterNorm}
                  onChange={(e) => setFilterNorm(Number(e.target.value))}
                />
              </div>

              <div className="fader-group">
                <div className="fader-label">
                  <span>MASTER GAIN</span>
                  <span>{Math.round(masterGain * 100)}%</span>
                </div>
                <input
                  type="range"
                  aria-label="Master gain"
                  min={0}
                  max={1}
                  step={0.01}
                  value={masterGain}
                  onChange={(e) => setMasterGain(Number(e.target.value))}
                />
              </div>

              <div className="toggle-row">
                <button
                  type="button"
                  className={`toggle-btn ${bpmSync ? "on" : ""}`}
                  onClick={() => setBpmSync((v) => !v)}
                >
                  <span>BPM Sync {bpmSync ? "ON" : "OFF"}</span>
                </button>
                <button
                  type="button"
                  className={`toggle-btn ${deckBLoop ? "on" : ""}`}
                  onClick={() => setDeckBLoop((v) => !v)}
                >
                  <span>Loop {deckBLoop ? "ON" : "OFF"}</span>
                </button>
              </div>

              <div className="stat-row">
                <div className="stat-box">
                  <div className="stat-label">Deck B Rate</div>
                  <div className="stat-val">{appliedRate.toFixed(3)}x</div>
                </div>
                <div className="stat-box">
                  <div className="stat-label">Sync Clamp</div>
                  <div className="stat-val">0.75 – 1.35</div>
                </div>
              </div>
            </div>

            {/* Deck B: AI Generator */}
            <div className="deck-panel deck-b">
              <div className="panel-head">
                <h2 className="panel-title emerald">Deck B · AI Generator</h2>
                <span className="chip">
                  <span
                    className={`health-dot ${bridgeHealth.status === "online" ? "ok" : bridgeHealth.status === "offline" ? "err" : ""}`}
                    aria-hidden="true"
                  />
                  :18791 {bridgeHealth.status === "online" ? (bridgeHealth.allowExec ? "LIVE" : "DRY-RUN") : "OFF"}
                </span>
              </div>

              <textarea
                className="prompt-area"
                aria-label="Artist-free generation style prompt"
                value={prompt}
                maxLength={280}
                onChange={(e) => {
                  setPromptTouched(true);
                  setPrompt(e.target.value);
                }}
              />

              <div className="chips-row">
                {STYLE_CHIPS.map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    className="chip-btn"
                    onClick={() => {
                      setPromptTouched(true);
                      setPrompt((prev) => sanitizeStylePrompt(`${prev}, ${chip.phrase}`));
                    }}
                  >
                    <span>{chip.label}</span>
                  </button>
                ))}
              </div>

              <div className="numeric-row">
                <div className="field-box">
                  <label htmlFor="dj-bpm">BPM</label>
                  <input
                    id="dj-bpm"
                    type="number"
                    min={60}
                    max={190}
                    step={0.5}
                    placeholder={snapshot.bpm !== null ? snapshot.bpm.toFixed(1) : "auto"}
                    value={bpmOverride}
                    onChange={(e) => setBpmOverride(e.target.value)}
                  />
                </div>
                <div className="field-box">
                  <label htmlFor="dj-sec">Sec (4–30)</label>
                  <input
                    id="dj-sec"
                    type="number"
                    min={4}
                    max={30}
                    step={1}
                    value={durationSec}
                    onChange={(e) => setDurationSec(clampDurationSec(Number(e.target.value)))}
                  />
                </div>
                <div className="field-box">
                  <label htmlFor="dj-seed">Seed</label>
                  <div className="seed-wrap">
                    <input
                      id="dj-seed"
                      type="number"
                      min={0}
                      max={2147483647}
                      value={seed}
                      onChange={(e) => setSeed(Math.max(0, Math.round(Number(e.target.value) || 0)))}
                    />
                    <button
                      type="button"
                      className="chip-btn"
                      onClick={() => setSeed(Math.floor(Math.random() * 999999) + 1)}
                      title="Randomize seed"
                    >
                      <span>↻</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="bridge-row">
                <label className="bridge-consent">
                  <input
                    type="checkbox"
                    checked={consentBridge}
                    onChange={(e) => setConsentBridge(e.target.checked)}
                  />
                  <span>Consent Loopback Bridge (127.0.0.1:18791)</span>
                </label>
                <span style={{ fontSize: 10, color: "var(--ink-muted)" }}>
                  {DEFAULT_MODEL}
                </span>
              </div>

              <div className="gen-actions">
                <button
                  type="button"
                  data-testid="generate-bridge-btn"
                  className="btn-primary-b"
                  disabled={!consentBridge || generating !== "none" || bridgeHealth.status !== "online"}
                  onClick={() => void handleGenerateBridge()}
                >
                  <span>
                    {generating === "bridge"
                      ? `Generating… ${genElapsed.toFixed(1)}s`
                      : "Generate (MusicGen)"}
                  </span>
                </button>
                <button
                  type="button"
                  data-testid="offline-synth-btn"
                  className="btn-secondary-b"
                  disabled={generating !== "none"}
                  onClick={() => void handleOfflineSynth()}
                  title="Deterministic WebAudio OfflineAudioContext synthesis — NOT MusicGen"
                >
                  <span>
                    {generating === "synth"
                      ? `Synth… ${genElapsed.toFixed(1)}s`
                      : "Offline Synth Preview"}
                  </span>
                </button>
              </div>

              <div className="waveform-box">
                <WaveformCanvas
                  peaks={activeTake?.peaks ?? []}
                  progress01={deckBProgress}
                  playing={deckBPlaying}
                />
                <div className="deckb-meta">
                  <span
                    className={`origin-badge ${activeTake ? (activeTake.origin === "loopback-bridge" ? "bridge" : "synth") : ""}`}
                  >
                    {activeTake
                      ? activeTake.label
                      : "ローカル手続き型シンセ生成（オフライン対応・外部送信ゼロ）"}
                  </span>
                  {activeTake && (
                    <span>
                      {activeTake.durationSec.toFixed(1)}s · {activeTake.sampleRate / 1000}kHz
                      {activeTake.elapsedSec !== null ? ` · gen ${activeTake.elapsedSec.toFixed(1)}s` : ""}
                    </span>
                  )}
                </div>
                <div className="deckb-transport">
                  <button
                    type="button"
                    data-testid="deckb-play-btn"
                    disabled={!activeTake}
                    onClick={() => void handleToggleDeckB()}
                  >
                    <span>{deckBPlaying ? "Stop Deck B" : "Play Deck B"}</span>
                  </button>
                  <button
                    type="button"
                    disabled={!activeTake}
                    onClick={handleDownloadWav}
                  >
                    <span>Download WAV</span>
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* ── Take History Strip ── */}
          <section className="takes-strip" aria-label="Session take history">
            <strong style={{ fontSize: 11, fontFamily: "var(--mono)", color: "var(--ink-dim)" }}>
              TAKES ({takes.length}):
            </strong>
            {takes.length === 0 ? (
              <span style={{ fontSize: 11, color: "var(--ink-muted)", fontFamily: "var(--mono)" }}>
                Generated stems and Offline Synth previews appear here for instant Deck B recall.
              </span>
            ) : (
              takes.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`take-item ${activeTake?.id === t.id || deckATake?.id === t.id ? "active" : ""}`}
                  onClick={() => {
                    if (t.targetDeck === "A") {
                      engineRef.current?.loadDeckABuffer(t.buffer);
                      setDeckATake(t);
                    } else {
                      engineRef.current?.loadDeckBBuffer(t.buffer);
                      setActiveTake(t);
                    }
                  }}
                >
                  <span>
                    {t.targetDeck ?? "B"} · {t.presetId ? `${t.presetId}/${t.section}` : t.origin === "loopback-bridge" ? "MG" : "SYNTH"} · {t.durationSec.toFixed(1)}s · s{t.seed}
                  </span>
                </button>
              ))
            )}
          </section>
        </main>
      )}
    </div>
  );
}
