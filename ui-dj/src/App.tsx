import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useOsdkTheme } from "@osdk/react-components/experimental/theme";
import {
  getStylePreset,
  RIGHTS_STATUS_ORIGINAL,
  type StylePresetId,
} from "@kami-daw/osdk-presets";
import {
  addScene,
  applyEuclideanFill,
  computeSceneTimeline,
  countActiveSteps,
  createArrangementTemplate,
  DEFAULT_STEM_MIX,
  duplicateScene,
  moveScene,
  randomizeGroove,
  removeScene,
  renderArrangementStemsAsync,
  stepPatternFromPreset,
  toggleStep,
  totalArrangementBars,
  updateScene,
  type ArrangementScene,
  type ArrangementTemplateId,
  type HotCuePoint,
  type SceneTimelineEntry,
  type SongArrangement,
  type StemId,
  type StemMixStateMap,
  type StepPatternOverride,
  type StepRowId,
} from "./audio/arrangement";
import {
  buildFeatureSnapshot,
  bpmSyncRate,
  filterNormToHz,
  type FeatureSnapshot,
  type SourceMode,
} from "./audio/dsp";
import {
  buildWavBlobFromRendered,
  DEFAULT_EQ_STATE,
  KamiStemDjEngine,
  type DeckEqState,
  type DeckId,
  type DeckTelemetry,
  type LoadedDeckArrangement,
} from "./audio/stemEngine";
import { ArrangeView } from "./components/ArrangeView";
import { BeatView } from "./components/BeatView";
import { type StageMode } from "./components/DeckStage";
import { LabView } from "./components/LabView";
import { PerformView, type DeckViewModel } from "./components/PerformView";
import { ProvenanceDrawer } from "./components/ProvenanceDrawer";
import { SoundView } from "./components/SoundView";
import type {
  LocalOntologyRecord,
  LocalOsdkRuntime,
  LocalStoreSnapshot,
} from "./osdk/localClient";

type AppTab = "dj" | "arrange" | "beat" | "sound" | "lab";

const TAB_DEFS: readonly {
  readonly id: AppTab;
  readonly label: string;
  readonly ariaLabel: string;
  readonly icon: JSX.Element;
}[] = [
  {
    id: "dj",
    label: "DJ",
    ariaLabel: "DJ Perform",
    icon: (
      <svg aria-hidden="true" viewBox="0 0 24 24" className="nav-icon">
        <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.9" />
        <circle cx="12" cy="12" r="2.6" fill="currentColor" />
        <path d="M12 3v3" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "arrange",
    label: "構成",
    ariaLabel: "Song Arranger",
    icon: (
      <svg aria-hidden="true" viewBox="0 0 24 24" className="nav-icon">
        <rect x="3" y="5" width="7" height="5" rx="1.2" fill="currentColor" />
        <rect x="11" y="5" width="10" height="5" rx="1.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <rect x="3" y="13" width="12" height="6" rx="1.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <rect x="16" y="13" width="5" height="6" rx="1.2" fill="currentColor" />
      </svg>
    ),
  },
  {
    id: "beat",
    label: "ビート",
    ariaLabel: "5-Stem Mixer and Step Sequencer",
    icon: (
      <svg aria-hidden="true" viewBox="0 0 24 24" className="nav-icon">
        <path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="9" cy="6" r="2.4" fill="currentColor" />
        <circle cx="16" cy="12" r="2.4" fill="currentColor" />
        <circle cx="11" cy="18" r="2.4" fill="currentColor" />
      </svg>
    ),
  },
  {
    id: "sound",
    label: "音色",
    ariaLabel: "Sound Presets and Audio Input",
    icon: (
      <svg aria-hidden="true" viewBox="0 0 24 24" className="nav-icon">
        <path
          d="M4 13v-2m4 6V7m4 13V4m4 12V8m4 5v-2"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    id: "lab",
    label: "解析",
    ariaLabel: "Lab Analysis and OSDK Ontology",
    icon: (
      <svg aria-hidden="true" viewBox="0 0 24 24" className="nav-icon">
        <path
          d="M4 18l5-6 4 4 7-9"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="20" cy="7" r="2" fill="currentColor" />
      </svg>
    ),
  },
];

const DEFAULT_BRIDGE_BASE = "http://127.0.0.1:18791";

const EMPTY_TELEMETRY: DeckTelemetry = {
  playing: false,
  positionSec: 0,
  durationSec: 0,
  progress01: 0,
  currentBar: 1,
  totalBars: 0,
  currentSceneIndex: 0,
  currentSectionLabel: "READY",
  stepIndex: 0,
  loopRollBars: null,
};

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

function buildPreviewPeaks(timeline: readonly SceneTimelineEntry[], bars = 120): number[] {
  const totalSec = Math.max(0.01, timeline.reduce((s, t) => s + t.durationSec, 0));
  return Array.from({ length: bars }, (_, idx) => {
    const t = (idx / bars) * totalSec;
    const sc = timeline.find((entry) => t >= entry.startSec && t < entry.endSec) ?? timeline[0];
    const base =
      sc.section === "drop"
        ? 0.88
        : sc.section === "build"
          ? 0.62 + ((t - sc.startSec) / Math.max(0.1, sc.durationSec)) * 0.28
          : sc.section === "groove"
            ? 0.72
            : sc.section === "break"
              ? 0.34
              : 0.42;
    const pulse = 0.78 + 0.22 * Math.abs(Math.sin(idx * 1.15));
    return Math.min(1, Math.max(0.12, base * sc.energy * pulse));
  });
}

function summarizeDeckPresets(arr: SongArrangement): string {
  const uniq = Array.from(new Set(arr.scenes.map((s) => s.presetId)));
  if (uniq.length === 1) return getStylePreset(uniq[0]).labelJa;
  return uniq.map((id) => getStylePreset(id).labelEn.split(" ")[0]).join(" → ");
}

export function App({ runtime }: { readonly runtime: LocalOsdkRuntime }) {
  const { resolvedTheme, setTheme } = useOsdkTheme();
  const [tab, setTab] = useState<AppTab>("dj");
  const [activeDeck, setActiveDeck] = useState<DeckId>("A");
  const [targetDeck, setTargetDeck] = useState<DeckId>("A");
  const [infoOpen, setInfoOpen] = useState(false);

  // Default studio pair: Deck A = Quick 24 (bossa-house-sparkle), Deck B = Full 40 (choro -> bossa blend!)
  const [deckAArr, setDeckAArr] = useState<SongArrangement>(() =>
    createArrangementTemplate("quick-24", "bossa-house-sparkle", { seed: 5129 }),
  );
  const [deckBArr, setDeckBArr] = useState<SongArrangement>(() =>
    createArrangementTemplate("full-40", "acoustic-choro-groove", {
      blendPresetId: "bossa-house-sparkle",
      seed: 5114,
    }),
  );

  // Editable global sound state mirrors active preset / arrangement
  const [presetId, setPresetId] = useState<StylePresetId>("bossa-house-sparkle");
  const [selectedKey, setSelectedKey] = useState<string>("F major");
  const [swingPercent, setSwingPercent] = useState<number>(55);
  const [energy, setEnergy] = useState<number>(0.82);
  const [seed, setSeed] = useState<number>(5129);
  const [bpm, setBpm] = useState<number>(124);

  // 5-Stem Mix & Step Sequencer
  const [stemMix, setStemMix] = useState<StemMixStateMap>(DEFAULT_STEM_MIX);
  const [stemMeters, setStemMeters] = useState<Record<StemId, number>>({
    kick: 0,
    perc: 0,
    bass: 0,
    chords: 0,
    lead: 0,
  });
  const [stepPattern, setStepPattern] = useState<StepPatternOverride>(() =>
    stepPatternFromPreset("bossa-house-sparkle"),
  );
  const [stepDirty, setStepDirty] = useState(false);

  // Loaded WebAudio 5-stem decks
  const [loadedA, setLoadedA] = useState<LoadedDeckArrangement | null>(null);
  const [loadedB, setLoadedB] = useState<LoadedDeckArrangement | null>(null);
  const [dirtyA, setDirtyA] = useState(false);
  const [dirtyB, setDirtyB] = useState(false);
  const [telA, setTelA] = useState<DeckTelemetry>(EMPTY_TELEMETRY);
  const [telB, setTelB] = useState<DeckTelemetry>(EMPTY_TELEMETRY);
  const [ctxState, setCtxState] = useState<AudioContextState | "closed">("suspended");

  // Performance controls
  const [crossfade, setCrossfade] = useState(0);
  const [masterGain, setMasterGain] = useState(0.88);
  const [xyX, setXyX] = useState(0.5);
  const [xyY, setXyY] = useState(0.0);
  const [bpmSync, setBpmSync] = useState(true);
  const [eqA, setEqA] = useState<DeckEqState>(DEFAULT_EQ_STATE);
  const [eqB, setEqB] = useState<DeckEqState>(DEFAULT_EQ_STATE);
  const [loopA, setLoopA] = useState(true);
  const [loopB, setLoopB] = useState(true);
  const tapTimesRef = useRef<number[]>([]);

  // Rendering progress
  const [rendering, setRendering] = useState(false);
  const [renderProgress, setRenderProgress] = useState(0);
  const [renderStatus, setRenderStatus] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Room/Mic/File & Optional Local Bridge
  const [sourceMode, setSourceMode] = useState<SourceMode>("room-loop");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [listening, setListening] = useState(false);
  const [consentBridge, setConsentBridge] = useState(false);
  const [bridgeHealth, setBridgeHealth] = useState<{
    status: "checking" | "online" | "offline";
    allowExec: boolean;
  }>({ status: "offline", allowExec: false });

  // Lab & Ontology
  const [stageMode, setStageMode] = useState<StageMode>("acoustic");
  const [snapshot, setSnapshot] = useState<FeatureSnapshot>(INITIAL_SNAPSHOT);
  const [beatPhase, setBeatPhase] = useState(0);
  const [trajectory, setTrajectory] = useState<readonly { centroidNorm: number; rms: number }[]>([]);
  const [keyHistory, setKeyHistory] = useState<readonly string[]>([]);
  const [storeSnapshot, setStoreSnapshot] = useState<LocalStoreSnapshot>(() =>
    runtime.getSnapshot(),
  );
  const [selectedRecord, setSelectedRecord] = useState<LocalOntologyRecord | null>(null);

  const engineRef = useRef<KamiStemDjEngine | null>(null);
  const announce = useCallback((msg: string) => {
    setStatusMessage(msg);
  }, []);

  useEffect(() => {
    return runtime.subscribe(() => setStoreSnapshot(runtime.getSnapshot()));
  }, [runtime]);

  useEffect(() => {
    const engine = new KamiStemDjEngine({
      onContextState: (st) => setCtxState(st),
      onTelemetry: (tA, tB, meters) => {
        setTelA(tA);
        setTelB(tB);
        setStemMeters(meters);
      },
      onSnapshot: (snap, _alert, phase) => {
        setSnapshot(snap);
        setBeatPhase(phase);
        setTrajectory((prev) => {
          const next = [
            ...prev,
            { centroidNorm: Math.min(1, snap.spectralCentroidHz / 6000), rms: Math.min(1, snap.rmsLinear) },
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
    };
  }, []);

  // Only probe local :18791 bridge after explicit user opt-in (zero unsolicited console errors!)
  useEffect(() => {
    if (!consentBridge) {
      setBridgeHealth({ status: "offline", allowExec: false });
      return;
    }
    let active = true;
    const probe = async () => {
      try {
        const resp = await fetch(`${DEFAULT_BRIDGE_BASE}/health`, { cache: "no-store" });
        if (!active) return;
        if (!resp.ok) {
          setBridgeHealth({ status: "offline", allowExec: false });
          return;
        }
        const data = (await resp.json()) as { allowExec?: boolean };
        setBridgeHealth({ status: "online", allowExec: Boolean(data.allowExec) });
      } catch {
        if (active) setBridgeHealth({ status: "offline", allowExec: false });
      }
    };
    setBridgeHealth({ status: "checking", allowExec: false });
    void probe();
    return () => {
      active = false;
    };
  }, [consentBridge]);

  // Derived timeline metadata (computed synchronously so frame 1 is rich & instant!)
  const metaA = useMemo(
    () => computeSceneTimeline(deckAArr.scenes, deckAArr.bpm, 44100),
    [deckAArr.scenes, deckAArr.bpm],
  );
  const metaB = useMemo(
    () => computeSceneTimeline(deckBArr.scenes, deckBArr.bpm, 44100),
    [deckBArr.scenes, deckBArr.bpm],
  );
  const previewPeaksA = useMemo(() => buildPreviewPeaks(metaA.timeline, 128), [metaA.timeline]);
  const previewPeaksB = useMemo(() => buildPreviewPeaks(metaB.timeline, 128), [metaB.timeline]);

  // Sync audio params into engine immediately
  useEffect(() => {
    engineRef.current?.setCrossfade(crossfade);
  }, [crossfade]);
  useEffect(() => {
    engineRef.current?.setMasterGain(masterGain);
  }, [masterGain]);
  useEffect(() => {
    engineRef.current?.setXyPad(xyX, xyY);
  }, [xyX, xyY]);
  useEffect(() => {
    engineRef.current?.setEq("A", eqA);
  }, [eqA]);
  useEffect(() => {
    engineRef.current?.setEq("B", eqB);
  }, [eqB]);
  useEffect(() => {
    engineRef.current?.setStemMix(stemMix);
  }, [stemMix]);
  useEffect(() => {
    engineRef.current?.setLoopEnabled("A", loopA);
  }, [loopA]);
  useEffect(() => {
    engineRef.current?.setLoopEnabled("B", loopB);
  }, [loopB]);

  const rateB = bpmSync ? bpmSyncRate(deckBArr.bpm, deckAArr.bpm) : 1.0;
  useEffect(() => {
    engineRef.current?.setPlaybackRate("A", 1.0);
    engineRef.current?.setPlaybackRate("B", rateB);
  }, [rateB]);

  const recordArrangementToOsdk = useCallback(
    async (arr: SongArrangement) => {
      const createdAt = new Date().toISOString();
      const arrEntityId = `${arr.id}-${Date.now()}`;
      await runtime.executeTwoPhaseAction("create-song-arrangement", {
        entityId: arrEntityId,
        workspaceSessionId: "ws-kami-dj-local",
        arrangementName: arr.name,
        templateId: arr.templateId ?? "custom",
        bpm: arr.bpm,
        musicalKey: arr.key,
        swingPercent: arr.swingPercent,
        totalBars: totalArrangementBars(arr.scenes),
        sceneCount: arr.scenes.length,
        seed: arr.seed,
        rightsStatus: RIGHTS_STATUS_ORIGINAL,
        usesCopyrightedSamplesOrMelodies: false,
        officialEndorsement: false,
        rawAudioBytesSent: 0,
        egressPermitted: false,
        governanceStatus: "recorded",
        createdAt,
      });
      // Record first 4 scenes cleanly to keep receipt log crisp
      for (const [idx, sc] of arr.scenes.slice(0, 4).entries()) {
        await runtime.executeTwoPhaseAction("save-arrangement-scene", {
          entityId: `${arrEntityId}-sc-${idx}`,
          arrangementId: arrEntityId,
          sceneOrder: idx,
          section: sc.section,
          bars: sc.bars,
          presetId: sc.presetId,
          energy: sc.energy,
          rightsStatus: RIGHTS_STATUS_ORIGINAL,
          usesCopyrightedSamplesOrMelodies: false,
          officialEndorsement: false,
          rawAudioBytesSent: 0,
          egressPermitted: false,
          governanceStatus: "recorded",
          createdAt,
        });
      }
      if (arr.stepOverride) {
        await runtime.executeTwoPhaseAction("save-step-pattern-override", {
          entityId: `step-${Date.now()}`,
          arrangementId: arrEntityId,
          stepsPerBar: arr.stepOverride.stepsPerBar,
          patternJson: JSON.stringify({ kick: arr.stepOverride.kick, snareRim: arr.stepOverride.snareRim }),
          activeStepCount: countActiveSteps(arr.stepOverride),
          rawAudioBytesSent: 0,
          egressPermitted: false,
          governanceStatus: "recorded",
          createdAt,
        });
      }
    },
    [runtime],
  );

  const renderAndLoadDeck = useCallback(
    async (
      deckId: DeckId,
      arr: SongArrangement,
      opts: { readonly autoPlay?: boolean; readonly startSec?: number } = {},
    ) => {
      const engine = engineRef.current;
      if (!engine) return null;
      setErrorMsg(null);
      setRendering(true);
      setRenderProgress(0.02);
      setRenderStatus(`Preparing Deck ${deckId}…`);
      try {
        const rendered = await renderArrangementStemsAsync(arr, {
          sampleRate: 44100,
          onProgress: (p, label) => {
            setRenderProgress(p);
            setRenderStatus(label);
          },
        });
        const loaded = await engine.loadArrangement(deckId, rendered, stemMix);
        if (deckId === "A") {
          setLoadedA(loaded);
          setDirtyA(false);
        } else {
          setLoadedB(loaded);
          setDirtyB(false);
        }
        announce(`Deck ${deckId} loaded: ${rendered.totalBars} bars (${rendered.durationSec.toFixed(1)}s)`);
        void recordArrangementToOsdk(arr);
        if (opts.autoPlay) {
          await engine.playDeck(deckId, opts.startSec ?? 0);
        }
        return loaded;
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : String(err));
        return null;
      } finally {
        setRendering(false);
        setRenderProgress(0);
        setRenderStatus("");
      }
    },
    [announce, recordArrangementToOsdk, stemMix],
  );

  const handleTogglePlay = async (deckId: DeckId) => {
    const engine = engineRef.current;
    if (!engine) return;
    const isPlaying = deckId === "A" ? telA.playing : telB.playing;
    if (isPlaying) {
      engine.pauseDeck(deckId);
      return;
    }
    const loaded = deckId === "A" ? loadedA : loadedB;
    const isDirty = deckId === "A" ? dirtyA : dirtyB;
    const arr = deckId === "A" ? deckAArr : deckBArr;
    if (!loaded || isDirty) {
      await renderAndLoadDeck(deckId, arr, { autoPlay: true });
    } else {
      await engine.playDeck(deckId);
    }
  };

  const handleSeek = async (deckId: DeckId, progress01: number) => {
    const engine = engineRef.current;
    if (!engine) return;
    const meta = deckId === "A" ? metaA : metaB;
    const targetSec = progress01 * meta.totalDurationSec;
    const loaded = deckId === "A" ? loadedA : loadedB;
    if (!loaded) {
      await renderAndLoadDeck(deckId, deckId === "A" ? deckAArr : deckBArr, {
        autoPlay: true,
        startSec: targetSec,
      });
      return;
    }
    await engine.jumpToTime(deckId, targetSec);
  };

  const handleHotCue = async (deckId: DeckId, cue: HotCuePoint) => {
    const engine = engineRef.current;
    if (!engine) return;
    setActiveDeck(deckId);
    const loaded = deckId === "A" ? loadedA : loadedB;
    const isDirty = deckId === "A" ? dirtyA : dirtyB;
    if (!loaded || isDirty) {
      await renderAndLoadDeck(deckId, deckId === "A" ? deckAArr : deckBArr, {
        autoPlay: true,
        startSec: cue.timeSec,
      });
      return;
    }
    await engine.jumpToTime(deckId, cue.timeSec);
    announce(`Cue ${cue.slot} (${cue.label})`);
  };

  const handleBeatJump = async (deckId: DeckId, barsDelta: number) => {
    await engineRef.current?.beatJumpBars(deckId, barsDelta);
  };

  const handleLoopRoll = async (deckId: DeckId, bars: number) => {
    await engineRef.current?.toggleLoopRoll(deckId, bars);
  };

  const handleTapBpm = () => {
    const now = performance.now();
    const recent = tapTimesRef.current.filter((t) => now - t < 2400);
    recent.push(now);
    tapTimesRef.current = recent.slice(-6);
    if (recent.length >= 2) {
      const diffs: number[] = [];
      for (let i = 1; i < recent.length; i++) diffs.push(recent[i] - recent[i - 1]);
      const avgMs = diffs.reduce((a, b) => a + b, 0) / diffs.length;
      const tapped = Math.round(Math.max(60, Math.min(190, 60000 / avgMs)));
      setBpm(tapped);
      setDeckAArr((prev) => ({ ...prev, bpm: tapped }));
      setDirtyA(true);
      announce(`Tap BPM: ${tapped}`);
    }
  };

  // Arranger mutations target `targetDeck`
  const editArr = targetDeck === "A" ? deckAArr : deckBArr;
  const setEditArr = targetDeck === "A" ? setDeckAArr : setDeckBArr;
  const markTargetDirty = () => {
    if (targetDeck === "A") setDirtyA(true);
    else setDirtyB(true);
  };
  const editMeta = targetDeck === "A" ? metaA : metaB;
  const editLoaded = targetDeck === "A" ? loadedA : loadedB;
  const editTel = targetDeck === "A" ? telA : telB;
  const editDirty = targetDeck === "A" ? dirtyA : dirtyB;

  const handleApplyTemplate = (templateId: ArrangementTemplateId) => {
    const next = createArrangementTemplate(templateId, presetId, {
      bpm,
      key: selectedKey,
      swingPercent,
      seed,
    });
    setEditArr(next);
    markTargetDirty();
    announce(`Template loaded: ${next.name}`);
  };

  const handleUpdateScene = (sceneId: string, patch: Partial<Omit<ArrangementScene, "id">>) => {
    setEditArr((prev) => ({ ...prev, scenes: updateScene(prev.scenes, sceneId, patch) }));
    markTargetDirty();
  };

  const handleAddScene = () => {
    setEditArr((prev) => ({
      ...prev,
      scenes: addScene(prev.scenes, {
        section: "groove",
        bars: 4,
        presetId,
        energy: 0.8,
      }),
    }));
    markTargetDirty();
  };

  const handleDuplicateScene = (sceneId: string) => {
    setEditArr((prev) => ({ ...prev, scenes: duplicateScene(prev.scenes, sceneId) }));
    markTargetDirty();
  };

  const handleRemoveScene = (sceneId: string) => {
    setEditArr((prev) => ({ ...prev, scenes: removeScene(prev.scenes, sceneId) }));
    markTargetDirty();
  };

  const handleMoveScene = (sceneId: string, dir: -1 | 1) => {
    setEditArr((prev) => ({ ...prev, scenes: moveScene(prev.scenes, sceneId, dir) }));
    markTargetDirty();
  };

  const handleDownloadSongWav = () => {
    const activeLoaded = editLoaded ?? loadedA ?? loadedB;
    if (!activeLoaded) return;
    const blob = buildWavBlobFromRendered(activeLoaded.rendered, stemMix);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeLoaded.rendered.arrangementId}.wav`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    announce("Full-song WAV exported");
  };

  // 5-Stem live mixer handlers (instant, zero re-render!)
  const updateStemChannel = (
    stemId: StemId,
    patch: Partial<{ gain: number; muted: boolean; solo: boolean }>,
  ) => {
    setStemMix((prev) => {
      const next: StemMixStateMap = { ...prev, [stemId]: { ...prev[stemId], ...patch } };
      engineRef.current?.setStemMix(next);
      return next;
    });
  };

  const handleRecordStemMixOsdk = (stemId: StemId, nextCh: { gain: number; muted: boolean; solo: boolean }) => {
    const createdAt = new Date().toISOString();
    void runtime.executeTwoPhaseAction("update-stem-mix-state", {
      entityId: `stem-${stemId}-${Date.now()}`,
      arrangementId: editArr.id,
      stemId,
      gain: nextCh.gain,
      muted: nextCh.muted,
      solo: nextCh.solo,
      rawAudioBytesSent: 0,
      egressPermitted: false,
      governanceStatus: "recorded",
      createdAt,
    });
  };

  // Step sequencer handlers
  const handleToggleStep = (row: StepRowId, stepIdx: number) => {
    setStepPattern((prev) => {
      const next = toggleStep(prev, row, stepIdx);
      return next;
    });
    setStepDirty(true);
  };

  const handleResetPattern = () => {
    setStepPattern(stepPatternFromPreset(presetId));
    setStepDirty(true);
  };

  const handleRandomizePattern = () => {
    const nextSeed = Math.floor(Math.random() * 99999) + 1;
    setStepPattern((prev) => randomizeGroove(prev, nextSeed));
    setStepDirty(true);
  };

  const handleEuclideanFill = () => {
    setStepPattern((prev) => {
      const n = prev.stepsPerBar;
      const p1 = applyEuclideanFill(prev, "kick", n === 12 ? 3 : 5, 0);
      const p2 = applyEuclideanFill(p1, "accentPerc", n === 12 ? 5 : 7, 1);
      return p2;
    });
    setStepDirty(true);
  };

  const handleApplyStepsToSong = async () => {
    const updatedArr: SongArrangement = { ...editArr, stepOverride: stepPattern };
    setEditArr(updatedArr);
    setStepDirty(false);
    await renderAndLoadDeck(targetDeck, updatedArr, { autoPlay: true });
  };

  // Sound view handlers
  const handleSelectPreset = (nextId: StylePresetId) => {
    const nextPreset = getStylePreset(nextId);
    setPresetId(nextId);
    setBpm(nextPreset.defaultBpm);
    setSelectedKey(nextPreset.defaultKey);
    setSwingPercent(nextPreset.swingPercent);
    setStepPattern(stepPatternFromPreset(nextId));
    setStepDirty(false);
    const nextArr = createArrangementTemplate(
      editArr.templateId ?? "quick-24",
      nextId,
      {
        bpm: nextPreset.defaultBpm,
        key: nextPreset.defaultKey,
        swingPercent: nextPreset.swingPercent,
        seed,
      },
    );
    setEditArr(nextArr);
    markTargetDirty();
  };

  const handleAuditionPreset = async (nextId: StylePresetId) => {
    const nextPreset = getStylePreset(nextId);
    setPresetId(nextId);
    setBpm(nextPreset.defaultBpm);
    setSelectedKey(nextPreset.defaultKey);
    setSwingPercent(nextPreset.swingPercent);
    setStepPattern(stepPatternFromPreset(nextId));
    setStepDirty(false);
    const nextArr = createArrangementTemplate("quick-24", nextId, {
      bpm: nextPreset.defaultBpm,
      key: nextPreset.defaultKey,
      swingPercent: nextPreset.swingPercent,
      seed,
    });
    setEditArr(nextArr);
    setActiveDeck(targetDeck);
    await renderAndLoadDeck(targetDeck, nextArr, { autoPlay: true });
  };

  const handleToggleListening = async () => {
    const engine = engineRef.current;
    if (!engine) return;
    if (listening) {
      engine.stopListening();
      setListening(false);
      return;
    }
    await engine.startListening(sourceMode, selectedFile ?? undefined);
    setListening(engine.isListening());
  };

  const activePreset = getStylePreset(presetId);
  const deckAView: DeckViewModel = {
    id: "A",
    title: "Deck A",
    loadedName: deckAArr.name,
    presetSummary: summarizeDeckPresets(deckAArr),
    bpm: deckAArr.bpm,
    keyLabel: deckAArr.key,
    peaks: loadedA?.rendered.peaks ?? previewPeaksA,
    timeline: loadedA?.timeline ?? metaA.timeline,
    hotCues: loadedA?.hotCues ?? metaA.hotCues,
    telemetry: {
      ...telA,
      durationSec: loadedA?.rendered.durationSec ?? metaA.totalDurationSec,
      totalBars: loadedA?.rendered.totalBars ?? metaA.totalBars,
    },
    eq: eqA,
    loopEnabled: loopA,
    rate: 1.0,
    isLoaded: loadedA !== null && !dirtyA,
  };
  const deckBView: DeckViewModel = {
    id: "B",
    title: "Deck B",
    loadedName: deckBArr.name,
    presetSummary: summarizeDeckPresets(deckBArr),
    bpm: deckBArr.bpm,
    keyLabel: deckBArr.key,
    peaks: loadedB?.rendered.peaks ?? previewPeaksB,
    timeline: loadedB?.timeline ?? metaB.timeline,
    hotCues: loadedB?.hotCues ?? metaB.hotCues,
    telemetry: {
      ...telB,
      durationSec: loadedB?.rendered.durationSec ?? metaB.totalDurationSec,
      totalBars: loadedB?.rendered.totalBars ?? metaB.totalBars,
    },
    eq: eqB,
    loopEnabled: loopB,
    rate: rateB,
    isLoaded: loadedB !== null && !dirtyB,
  };

  const miniDeck = activeDeck === "A" ? deckAView : deckBView;
  const currentFilterHz = filterNormToHz(xyX < 0.46 ? xyX / 0.46 : 1);

  return (
    <div className="kami-shell" data-density="studio">
      {/* Desktop Left Icon Rail (>= 900px) */}
      <aside className="left-rail" aria-label="Workspace rail">
        <div className="rail-brand" aria-hidden="true">
          <span className="brand-dot" />
        </div>
        <nav className="rail-nav" aria-label="Primary navigation">
          {TAB_DEFS.map((item) => (
            <button
              key={item.id}
              type="button"
              data-testid={`rail-tab-${item.id}`}
              className={`rail-btn ${tab === item.id ? "active" : ""}`}
              aria-current={tab === item.id ? "page" : undefined}
              aria-label={item.ariaLabel}
              onClick={() => setTab(item.id)}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="rail-footer">
          <button
            type="button"
            className="rail-mini-btn"
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            aria-label="Toggle color theme"
          >
            <span>{resolvedTheme === "dark" ? "☀" : "☾"}</span>
          </button>
          <button
            type="button"
            className="rail-mini-btn"
            onClick={() => setInfoOpen(true)}
            aria-label="Open rights and runtime info"
          >
            <span>i</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="shell-body">
        {/* Compact Top App Bar (48px + safe-area-inset-top) */}
        <header className="top-bar">
          <div className="top-bar-left">
            <span className="brand-dot" aria-hidden="true" />
            <h1 className="brand-title">KAMI DJ</h1>
            <span className="top-preset-chip">{activePreset.labelJa}</span>
          </div>
          <div className="top-bar-right">
            <span
              className={`status-dot-pill ${ctxState === "running" ? "ok" : "idle"}`}
              data-testid="audio-ctx-chip"
              title={`AudioContext: ${ctxState} · rawAudioBytesSent=0`}
            >
              <span className="status-led" aria-hidden="true" />
              <span>{ctxState === "running" ? "LIVE" : "OFFLINE"}</span>
            </span>
            <button
              type="button"
              data-testid="info-drawer-btn"
              className="icon-btn"
              aria-label="Open rights and runtime info"
              onClick={() => setInfoOpen(true)}
            >
              <span aria-hidden="true">i</span>
            </button>
          </div>
        </header>

        {errorMsg && (
          <div className="error-strip" role="alert">
            <span>{errorMsg}</span>
            <button type="button" className="mini-chip-btn" onClick={() => setErrorMsg(null)}>
              <span>×</span>
            </button>
          </div>
        )}

        {/* Scrollable Main Content Pane */}
        <main className="main-pane" id="main-content">
          {tab === "dj" && (
            <PerformView
              activeDeck={activeDeck}
              onActiveDeckChange={setActiveDeck}
              deckA={deckAView}
              deckB={deckBView}
              crossfade={crossfade}
              onCrossfadeChange={setCrossfade}
              masterGain={masterGain}
              onMasterGainChange={setMasterGain}
              xyX={xyX}
              xyY={xyY}
              onXyChange={(x, y) => {
                setXyX(x);
                setXyY(y);
              }}
              onXyReset={() => {
                setXyX(0.5);
                setXyY(0);
              }}
              bpmSync={bpmSync}
              onToggleBpmSync={() => setBpmSync((v) => !v)}
              onTapBpm={handleTapBpm}
              onTogglePlay={(d) => void handleTogglePlay(d)}
              onSeek={(d, p) => void handleSeek(d, p)}
              onHotCue={(d, cue) => void handleHotCue(d, cue)}
              onBeatJump={(d, delta) => void handleBeatJump(d, delta)}
              onLoopRoll={(d, bars) => void handleLoopRoll(d, bars)}
              onToggleLoop={(d) =>
                d === "A" ? setLoopA((v) => !v) : setLoopB((v) => !v)
              }
              onEqChange={(d, eq) => (d === "A" ? setEqA(eq) : setEqB(eq))}
              rendering={rendering}
            />
          )}

          {tab === "arrange" && (
            <ArrangeView
              arrangement={editArr}
              timeline={editLoaded?.timeline ?? editMeta.timeline}
              totalDurationSec={editLoaded?.rendered.durationSec ?? editMeta.totalDurationSec}
              peaks={
                editLoaded?.rendered.peaks ??
                (targetDeck === "A" ? previewPeaksA : previewPeaksB)
              }
              progress01={editTel.progress01}
              playing={editTel.playing}
              currentSceneIndex={editTel.currentSceneIndex}
              targetDeck={targetDeck}
              onTargetDeckChange={setTargetDeck}
              onApplyTemplate={handleApplyTemplate}
              onAddScene={handleAddScene}
              onDuplicateScene={handleDuplicateScene}
              onRemoveScene={handleRemoveScene}
              onMoveScene={handleMoveScene}
              onUpdateScene={handleUpdateScene}
              onRenderAndLoad={() => void renderAndLoadDeck(targetDeck, editArr, { autoPlay: true })}
              onDownloadWav={handleDownloadSongWav}
              onJumpToScene={(sc) =>
                void handleHotCue(targetDeck, {
                  slot: 1,
                  label: sc.labelEn.toUpperCase(),
                  section: sc.section,
                  sceneIndex: sc.index,
                  timeSec: sc.startSec,
                  startBar: sc.startBar,
                  color: "#34d399",
                })
              }
              rendering={rendering}
              renderProgress={renderProgress}
              renderStatus={renderStatus}
              dirty={editDirty}
              canDownload={Boolean(editLoaded ?? loadedA ?? loadedB)}
            />
          )}

          {tab === "beat" && (
            <BeatView
              stemMix={stemMix}
              stemMeters={stemMeters}
              onStemGainChange={(id, gain) => updateStemChannel(id, { gain })}
              onStemToggleMute={(id) => {
                const nextMuted = !stemMix[id].muted;
                updateStemChannel(id, { muted: nextMuted });
                handleRecordStemMixOsdk(id, { ...stemMix[id], muted: nextMuted });
              }}
              onStemToggleSolo={(id) => {
                const nextSolo = !stemMix[id].solo;
                updateStemChannel(id, { solo: nextSolo });
                handleRecordStemMixOsdk(id, { ...stemMix[id], solo: nextSolo });
              }}
              onResetStemMix={() => {
                setStemMix(DEFAULT_STEM_MIX);
                engineRef.current?.setStemMix(DEFAULT_STEM_MIX);
              }}
              pattern={stepPattern}
              playheadStep={miniDeck.telemetry.stepIndex}
              playing={miniDeck.telemetry.playing}
              onToggleStep={handleToggleStep}
              onResetPattern={handleResetPattern}
              onRandomizePattern={handleRandomizePattern}
              onEuclideanFill={handleEuclideanFill}
              stepDirty={stepDirty}
              onApplyStepsToSong={() => void handleApplyStepsToSong()}
              rendering={rendering}
            />
          )}

          {tab === "sound" && (
            <SoundView
              presetId={presetId}
              onPresetChange={handleSelectPreset}
              onAuditionPreset={(id) => void handleAuditionPreset(id)}
              bpm={bpm}
              onBpmChange={(nextBpm) => {
                setBpm(nextBpm);
                setEditArr((prev) => ({ ...prev, bpm: nextBpm }));
                markTargetDirty();
              }}
              selectedKey={selectedKey}
              onKeyChange={(nextKey) => {
                setSelectedKey(nextKey);
                setEditArr((prev) => ({ ...prev, key: nextKey }));
                markTargetDirty();
              }}
              swingPercent={swingPercent}
              onSwingChange={(sw) => {
                setSwingPercent(sw);
                setEditArr((prev) => ({ ...prev, swingPercent: sw }));
                markTargetDirty();
              }}
              energy={energy}
              onEnergyChange={setEnergy}
              seed={seed}
              onSeedChange={(nextSeed) => {
                setSeed(nextSeed);
                setEditArr((prev) => ({ ...prev, seed: nextSeed }));
                markTargetDirty();
              }}
              sourceMode={sourceMode}
              onSourceModeChange={setSourceMode}
              selectedFile={selectedFile}
              onFileSelect={setSelectedFile}
              listening={listening}
              onToggleListening={() => void handleToggleListening()}
              snapshot={snapshot}
              consentBridge={consentBridge}
              onToggleConsentBridge={setConsentBridge}
              bridgeStatus={bridgeHealth.status}
              bridgeAllowExec={bridgeHealth.allowExec}
              rendering={rendering}
            />
          )}

          {tab === "lab" && (
            <LabView
              stageMode={stageMode}
              onStageModeChange={setStageMode}
              snapshot={snapshot}
              trajectory={trajectory}
              beatPhase={beatPhase}
              crossfade={crossfade}
              filterHz={currentFilterHz}
              listening={listening}
              deckBPlaying={telB.playing}
              proposedKey={selectedKey}
              preferredCamelotKeys={activePreset.preferredCamelotKeys}
              keyHistory={keyHistory}
              ontologyRid={runtime.ontologyRid}
              storeSnapshot={storeSnapshot}
              selectedRecord={selectedRecord}
              onSelectRecord={setSelectedRecord}
              resolvedTheme={resolvedTheme}
              onToggleTheme={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            />
          )}
        </main>

        {/* Sticky Mini Transport Bar */}
        <div className="mini-transport" role="region" aria-label="Mini transport bar">
          <div
            className="mini-progress-fill"
            style={{ width: `${Math.round(miniDeck.telemetry.progress01 * 100)}%` }}
            aria-hidden="true"
          />
          <button
            type="button"
            data-testid="transport-play-btn"
            className={`transport-fab ${miniDeck.telemetry.playing ? "playing" : ""}`}
            aria-label={miniDeck.telemetry.playing ? "Pause active deck" : "Play active deck"}
            disabled={rendering}
            onClick={() => void handleTogglePlay(activeDeck)}
          >
            <span>{rendering ? "…" : miniDeck.telemetry.playing ? "❚❚" : "▶"}</span>
          </button>

          <button
            type="button"
            data-testid="transport-deck-toggle"
            className={`transport-deck-chip ${activeDeck === "A" ? "a" : "b"}`}
            aria-label={`Active deck ${activeDeck}. Tap to switch.`}
            onClick={() => setActiveDeck((d) => (d === "A" ? "B" : "A"))}
          >
            <span>{activeDeck}</span>
          </button>

          <div className="transport-meta">
            <span className="transport-bpm">{miniDeck.bpm.toFixed(0)} BPM</span>
            <span className="transport-section">{miniDeck.telemetry.currentSectionLabel}</span>
          </div>

          <div className="transport-bars">
            {String(miniDeck.telemetry.currentBar).padStart(2, "0")}/
            {String(miniDeck.telemetry.totalBars || 24).padStart(2, "0")}
          </div>
        </div>

        {/* 5-Tab Bottom Navigation Bar (< 900px) */}
        <nav className="bottom-nav" aria-label="Mobile tabs">
          {TAB_DEFS.map((item) => (
            <button
              key={item.id}
              type="button"
              data-testid={`nav-tab-${item.id}`}
              className={`bottom-tab-btn ${tab === item.id ? "active" : ""}`}
              aria-current={tab === item.id ? "page" : undefined}
              onClick={() => setTab(item.id)}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Native <dialog> Rights & Runtime Drawer */}
      <ProvenanceDrawer
        open={infoOpen}
        onClose={() => setInfoOpen(false)}
        resolvedTheme={resolvedTheme}
        onToggleTheme={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
        egressMode={consentBridge ? "loopback-bridge" : "egress-off"}
        ctxState={ctxState}
        receiptCount={storeSnapshot.receipts.length}
      />

      {/* Centralized Polite Live Region */}
      <div className="visually-hidden" aria-live="polite" role="status">
        {statusMessage}
      </div>
    </div>
  );
}
