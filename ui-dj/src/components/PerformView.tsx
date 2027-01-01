import { getStylePreset, type SectionId } from "@kami-daw/osdk-presets";
import type { HotCuePoint, SceneTimelineEntry } from "../audio/arrangement";
import { equalPowerGains } from "../audio/dsp";
import type { DeckEqState, DeckId, DeckTelemetry } from "../audio/stemEngine";
import { WaveformCanvas, type WaveformSceneSpan } from "./WaveformCanvas";
import { XyPad } from "./XyPad";

const SECTION_COLORS: Readonly<Record<SectionId, string>> = {
  intro: "#38bdf8",
  groove: "#34d399",
  break: "#a78bfa",
  build: "#f59e0b",
  drop: "#fb7185",
  outro: "#64748b",
};

function spansFromTimeline(
  timeline: readonly SceneTimelineEntry[],
  totalSec: number,
): WaveformSceneSpan[] {
  const denom = Math.max(0.01, totalSec);
  return timeline.map((sc) => ({
    start01: sc.startSec / denom,
    end01: sc.endSec / denom,
    color: SECTION_COLORS[sc.section],
  }));
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, "0")}`;
}

export interface DeckViewModel {
  readonly id: DeckId;
  readonly title: string;
  readonly loadedName: string;
  readonly presetSummary: string;
  readonly bpm: number;
  readonly keyLabel: string;
  readonly peaks: readonly number[];
  readonly timeline: readonly SceneTimelineEntry[];
  readonly hotCues: readonly HotCuePoint[];
  readonly telemetry: DeckTelemetry;
  readonly eq: DeckEqState;
  readonly loopEnabled: boolean;
  readonly rate: number;
  readonly isLoaded: boolean;
}

export interface PerformViewProps {
  readonly activeDeck: DeckId;
  readonly onActiveDeckChange: (deck: DeckId) => void;
  readonly deckA: DeckViewModel;
  readonly deckB: DeckViewModel;
  readonly crossfade: number;
  readonly onCrossfadeChange: (val: number) => void;
  readonly masterGain: number;
  readonly onMasterGainChange: (val: number) => void;
  readonly xyX: number;
  readonly xyY: number;
  readonly onXyChange: (x: number, y: number) => void;
  readonly onXyReset: () => void;
  readonly bpmSync: boolean;
  readonly onToggleBpmSync: () => void;
  readonly onTapBpm: () => void;
  readonly onTogglePlay: (deckId: DeckId) => void;
  readonly onSeek: (deckId: DeckId, progress01: number) => void;
  readonly onHotCue: (deckId: DeckId, cue: HotCuePoint) => void;
  readonly onBeatJump: (deckId: DeckId, barsDelta: number) => void;
  readonly onLoopRoll: (deckId: DeckId, bars: number) => void;
  readonly onToggleLoop: (deckId: DeckId) => void;
  readonly onEqChange: (deckId: DeckId, eq: DeckEqState) => void;
  readonly rendering: boolean;
}

function DeckCard({
  deck,
  active,
  onSelect,
  onTogglePlay,
  onSeek,
  onHotCue,
  onBeatJump,
  onLoopRoll,
  onToggleLoop,
  onEqChange,
  rendering,
  compactClass = "",
}: {
  readonly deck: DeckViewModel;
  readonly active: boolean;
  readonly onSelect: () => void;
  readonly onTogglePlay: () => void;
  readonly onSeek: (p: number) => void;
  readonly onHotCue: (cue: HotCuePoint) => void;
  readonly onBeatJump: (bars: number) => void;
  readonly onLoopRoll: (bars: number) => void;
  readonly onToggleLoop: () => void;
  readonly onEqChange: (eq: DeckEqState) => void;
  readonly rendering: boolean;
  readonly compactClass?: string;
}) {
  const accent = deck.id === "A" ? "#38bdf8" : "#34d399";
  const spans = spansFromTimeline(deck.timeline, deck.telemetry.durationSec || 1);
  const eqBands: readonly {
    key: "low" | "mid" | "high";
    killKey: "killLow" | "killMid" | "killHigh";
    label: string;
  }[] = [
    { key: "low", killKey: "killLow", label: "LOW" },
    { key: "mid", killKey: "killMid", label: "MID" },
    { key: "high", killKey: "killHigh", label: "HIGH" },
  ];

  return (
    <section
      className={`studio-card deck-card deck-role-${deck.id.toLowerCase()} ${active ? "deck-active" : ""} ${compactClass}`}
      aria-label={`Deck ${deck.id}`}
    >
      <div className="deck-card-head">
        <button
          type="button"
          className={`deck-badge-btn ${active ? "active" : ""}`}
          onClick={onSelect}
          aria-pressed={active}
        >
          <span className={`deck-dot ${deck.id === "A" ? "cyan" : "emerald"}`} aria-hidden="true" />
          <span>DECK {deck.id}</span>
        </button>
        <div className="deck-head-meta">
          <span className="mono-pill">{deck.bpm.toFixed(1)} BPM</span>
          <span className="mono-pill">{deck.keyLabel}</span>
          <span className="mono-pill">×{deck.rate.toFixed(2)}</span>
        </div>
      </div>

      {/* Jog / Deck Status Row */}
      <div className="deck-jog-row">
        <div
          className={`jog-disc ${deck.telemetry.playing ? "spinning" : ""}`}
          style={{ ["--jog-accent" as string]: accent }}
          aria-hidden="true"
        >
          <div className="jog-ring">
            <div className="jog-marker" />
            <div className="jog-center">
              <strong>{deck.id}</strong>
              <span>{deck.telemetry.currentSectionLabel}</span>
            </div>
          </div>
        </div>
        <div className="deck-info-col">
          <div className="deck-track-name">{deck.loadedName}</div>
          <div className="deck-track-sub">{deck.presetSummary}</div>
          <div className="deck-time-row">
            <span className="mono-val">
              {formatClock(deck.telemetry.positionSec)} / {formatClock(deck.telemetry.durationSec)}
            </span>
            <span className="mono-dim">
              BAR {String(deck.telemetry.currentBar).padStart(2, "0")}/
              {String(deck.telemetry.totalBars || 0).padStart(2, "0")}
            </span>
          </div>
        </div>
        <button
          type="button"
          data-testid={`deck-${deck.id.toLowerCase()}-play-btn`}
          className={`deck-play-fab ${deck.telemetry.playing ? "playing" : ""}`}
          style={{ ["--fab-accent" as string]: accent }}
          onClick={onTogglePlay}
          disabled={rendering}
          aria-label={`${deck.telemetry.playing ? "Pause" : "Play"} Deck ${deck.id}`}
        >
          <span>{rendering ? "…" : deck.telemetry.playing ? "❚❚" : "▶"}</span>
        </button>
      </div>

      {/* Waveform with Scene Color Spans */}
      <div className="wave-shell">
        <WaveformCanvas
          peaks={deck.peaks}
          progress01={deck.telemetry.progress01}
          playing={deck.telemetry.playing}
          accent={accent}
          height={60}
          spans={spans}
          label={`Deck ${deck.id} arrangement waveform`}
          onSeek={onSeek}
        />
      </div>

      {/* 4 Hot Cue Pads */}
      <div className="cue-grid" role="group" aria-label={`Deck ${deck.id} Hot Cues`}>
        {deck.hotCues.map((cue) => {
          const isCurrent = deck.telemetry.currentSceneIndex === cue.sceneIndex && deck.telemetry.playing;
          return (
            <button
              key={cue.slot}
              type="button"
              data-testid={`hotcue-${deck.id.toLowerCase()}-${cue.slot}`}
              className={`cue-pad ${isCurrent ? "active" : ""}`}
              style={{ ["--cue-color" as string]: cue.color }}
              onClick={() => onHotCue(cue)}
              aria-pressed={isCurrent}
            >
              <span className="cue-num">{cue.slot}</span>
              <span className="cue-name">{cue.label}</span>
              <span className="cue-bar">B{cue.startBar + 1}</span>
            </button>
          );
        })}
      </div>

      {/* Beat Jump & Loop Roll */}
      <div className="perf-strip">
        <div className="perf-btn-group" role="group" aria-label={`Deck ${deck.id} beat jump`}>
          <span className="micro-label">JUMP</span>
          <div className="perf-4-row">
            {([-4, -1, 1, 4] as const).map((delta) => (
              <button
                key={delta}
                type="button"
                className="perf-btn"
                onClick={() => onBeatJump(delta)}
              >
                <span>{delta > 0 ? `+${delta}` : String(delta)}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="perf-btn-group" role="group" aria-label={`Deck ${deck.id} loop roll`}>
          <span className="micro-label">ROLL</span>
          <div className="perf-4-row">
            {([0.5, 1, 2, 4] as const).map((bars) => {
              const activeRoll = deck.telemetry.loopRollBars === bars;
              return (
                <button
                  key={bars}
                  type="button"
                  className={`perf-btn ${activeRoll ? "roll-active" : ""}`}
                  onClick={() => onLoopRoll(bars)}
                  aria-pressed={activeRoll}
                >
                  <span>{bars === 0.5 ? "1/2" : String(bars)}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3-Band EQ / Isolator + Kill */}
      <div className="eq-grid" aria-label={`Deck ${deck.id} 3-band EQ isolator`}>
        {eqBands.map((b) => {
          const val = deck.eq[b.key];
          const killed = deck.eq[b.killKey];
          return (
            <div key={b.key} className={`eq-band ${killed ? "killed" : ""}`}>
              <div className="eq-band-head">
                <label htmlFor={`eq-${deck.id}-${b.key}`} className="micro-label">
                  {b.label}
                </label>
                <span className="eq-val">{killed ? "KILL" : `${val > 0 ? "+" : ""}${val.toFixed(0)}dB`}</span>
              </div>
              <input
                id={`eq-${deck.id}-${b.key}`}
                type="range"
                className="studio-slider"
                min={-24}
                max={6}
                step={1}
                value={val}
                onChange={(e) =>
                  onEqChange({
                    ...deck.eq,
                    [b.key]: Number(e.target.value),
                    [b.killKey]: false,
                  })
                }
              />
              <button
                type="button"
                data-testid={`eq-kill-${deck.id.toLowerCase()}-${b.key}`}
                className={`kill-btn ${killed ? "active" : ""}`}
                aria-pressed={killed}
                onClick={() => onEqChange({ ...deck.eq, [b.killKey]: !killed })}
              >
                <span>KILL</span>
              </button>
            </div>
          );
        })}
      </div>

      <div className="deck-footer-row">
        <button
          type="button"
          className={`toggle-pill ${deck.loopEnabled ? "on" : ""}`}
          aria-pressed={deck.loopEnabled}
          onClick={onToggleLoop}
        >
          <span>Song Loop {deck.loopEnabled ? "ON" : "OFF"}</span>
        </button>
        <span className="mono-dim">{deck.isLoaded ? "5-STEM READY" : "PLAY TO RENDER"}</span>
      </div>
    </section>
  );
}

export function PerformView(props: PerformViewProps) {
  const gains = equalPowerGains(props.crossfade);
  const currentDeck = props.activeDeck === "A" ? props.deckA : props.deckB;

  return (
    <div className="perform-view" data-testid="perform-view">
      {/* Mobile Deck Selector Segmented Control (hidden on >= 900px side-by-side) */}
      <div className="mobile-deck-switch" role="tablist" aria-label="Active DJ deck">
        <button
          type="button"
          role="tab"
          aria-selected={props.activeDeck === "A"}
          className={`deck-switch-btn a ${props.activeDeck === "A" ? "active" : ""}`}
          onClick={() => props.onActiveDeckChange("A")}
        >
          <span>DECK A · {Math.round(gains.deckA * 100)}%</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={props.activeDeck === "B"}
          className={`deck-switch-btn b ${props.activeDeck === "B" ? "active" : ""}`}
          onClick={() => props.onActiveDeckChange("B")}
        >
          <span>DECK B · {Math.round(gains.deckB * 100)}%</span>
        </button>
      </div>

      <div className="perform-grid">
        <DeckCard
          deck={props.deckA}
          active={props.activeDeck === "A"}
          onSelect={() => props.onActiveDeckChange("A")}
          onTogglePlay={() => props.onTogglePlay("A")}
          onSeek={(p) => props.onSeek("A", p)}
          onHotCue={(cue) => props.onHotCue("A", cue)}
          onBeatJump={(d) => props.onBeatJump("A", d)}
          onLoopRoll={(b) => props.onLoopRoll("A", b)}
          onToggleLoop={() => props.onToggleLoop("A")}
          onEqChange={(eq) => props.onEqChange("A", eq)}
          rendering={props.rendering}
          compactClass={props.activeDeck === "A" ? "show-mobile" : "hide-mobile"}
        />

        {/* Center Mixer + XY Pad + Crossfader */}
        <section className="studio-card mixer-card" aria-label="Center DJ mixer and XY FX pad">
          <div className="panel-head-row">
            <h2 className="panel-title amber">MIXER &amp; FX</h2>
            <div className="mixer-quick-btns">
              <button
                type="button"
                data-testid="bpm-tap-btn"
                className="perf-chip-btn"
                onClick={props.onTapBpm}
              >
                <span>TAP</span>
              </button>
              <button
                type="button"
                className={`perf-chip-btn ${props.bpmSync ? "sync-on" : ""}`}
                aria-pressed={props.bpmSync}
                onClick={props.onToggleBpmSync}
              >
                <span>SYNC</span>
              </button>
            </div>
          </div>

          <XyPad
            x={props.xyX}
            y={props.xyY}
            onChange={props.onXyChange}
            onReset={props.onXyReset}
          />

          {/* Equal-Power Crossfader */}
          <div className="xfade-box">
            <div className="xfade-labels">
              <span className="cyan-txt">A {Math.round(gains.deckA * 100)}%</span>
              <strong className="micro-label">CROSSFADER</strong>
              <span className="emerald-txt">B {Math.round(gains.deckB * 100)}%</span>
            </div>
            <input
              type="range"
              className="studio-slider xfade-slider"
              aria-label="Equal-power Deck A to Deck B crossfader"
              min={0}
              max={1}
              step={0.01}
              value={props.crossfade}
              onChange={(e) => props.onCrossfadeChange(Number(e.target.value))}
            />
            <div className="snap-3">
              <button type="button" className="snap-btn" onClick={() => props.onCrossfadeChange(0)}>
                <span>A</span>
              </button>
              <button type="button" className="snap-btn" onClick={() => props.onCrossfadeChange(0.5)}>
                <span>50/50</span>
              </button>
              <button type="button" className="snap-btn" onClick={() => props.onCrossfadeChange(1)}>
                <span>B</span>
              </button>
            </div>
          </div>

          {/* Master Gain */}
          <div className="master-row">
            <label htmlFor="master-gain-slider" className="micro-label">
              MASTER
            </label>
            <input
              id="master-gain-slider"
              type="range"
              className="studio-slider"
              min={0}
              max={1}
              step={0.01}
              value={props.masterGain}
              onChange={(e) => props.onMasterGainChange(Number(e.target.value))}
            />
            <span className="mono-val">{Math.round(props.masterGain * 100)}%</span>
          </div>

          {/* Current Preset Snapshot Pill */}
          <div className="mixer-now-pill">
            <span className="micro-label">ACTIVE</span>
            <span className="mono-val">
              {currentDeck.timeline[currentDeck.telemetry.currentSceneIndex]
                ? getStylePreset(
                    currentDeck.timeline[currentDeck.telemetry.currentSceneIndex].presetId,
                  ).labelJa
                : currentDeck.loadedName}
            </span>
          </div>
        </section>

        <DeckCard
          deck={props.deckB}
          active={props.activeDeck === "B"}
          onSelect={() => props.onActiveDeckChange("B")}
          onTogglePlay={() => props.onTogglePlay("B")}
          onSeek={(p) => props.onSeek("B", p)}
          onHotCue={(cue) => props.onHotCue("B", cue)}
          onBeatJump={(d) => props.onBeatJump("B", d)}
          onLoopRoll={(b) => props.onLoopRoll("B", b)}
          onToggleLoop={() => props.onToggleLoop("B")}
          onEqChange={(eq) => props.onEqChange("B", eq)}
          rendering={props.rendering}
          compactClass={props.activeDeck === "B" ? "show-mobile" : "hide-mobile"}
        />
      </div>
    </div>
  );
}
