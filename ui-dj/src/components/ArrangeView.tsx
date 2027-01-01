import { useState } from "react";
import {
  getStylePreset,
  SECTION_IDS,
  STYLE_PRESETS,
  type SectionId,
  type StylePresetId,
} from "@kami-daw/osdk-presets";
import {
  totalArrangementBars,
  type ArrangementScene,
  type ArrangementTemplateId,
  type SceneBars,
  type SceneTimelineEntry,
  type SongArrangement,
} from "../audio/arrangement";
import type { DeckId } from "../audio/stemEngine";
import { WaveformCanvas, type WaveformSceneSpan } from "./WaveformCanvas";

const SECTION_COLORS: Readonly<Record<SectionId, string>> = {
  intro: "#38bdf8",
  groove: "#34d399",
  break: "#a78bfa",
  build: "#f59e0b",
  drop: "#fb7185",
  outro: "#64748b",
};

const TEMPLATES: readonly {
  readonly id: ArrangementTemplateId;
  readonly label: string;
  readonly sub: string;
}[] = [
  { id: "quick-24", label: "Quick 24", sub: "24小節・高速" },
  { id: "full-40", label: "Full 40", sub: "40小節・ブレンド" },
  { id: "chamber-arc-32", label: "Chamber→House", sub: "32小節・展開" },
  { id: "club-set-48", label: "Club Set 48", sub: "48小節・ロング" },
];

export interface ArrangeViewProps {
  readonly arrangement: SongArrangement;
  readonly timeline: readonly SceneTimelineEntry[];
  readonly totalDurationSec: number;
  readonly peaks: readonly number[];
  readonly progress01: number;
  readonly playing: boolean;
  readonly currentSceneIndex: number;
  readonly targetDeck: DeckId;
  readonly onTargetDeckChange: (deck: DeckId) => void;
  readonly onApplyTemplate: (templateId: ArrangementTemplateId) => void;
  readonly onAddScene: () => void;
  readonly onDuplicateScene: (sceneId: string) => void;
  readonly onRemoveScene: (sceneId: string) => void;
  readonly onMoveScene: (sceneId: string, dir: -1 | 1) => void;
  readonly onUpdateScene: (sceneId: string, patch: Partial<Omit<ArrangementScene, "id">>) => void;
  readonly onRenderAndLoad: () => void;
  readonly onDownloadWav: () => void;
  readonly onJumpToScene: (entry: SceneTimelineEntry) => void;
  readonly rendering: boolean;
  readonly renderProgress: number;
  readonly renderStatus: string;
  readonly dirty: boolean;
  readonly canDownload: boolean;
}

function formatDur(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function ArrangeView(props: ArrangeViewProps) {
  const [selectedSceneId, setSelectedSceneId] = useState<string>(
    props.arrangement.scenes[0]?.id ?? "",
  );
  const selectedIdx = Math.max(
    0,
    props.arrangement.scenes.findIndex((s) => s.id === selectedSceneId),
  );
  const selectedScene = props.arrangement.scenes[selectedIdx] ?? props.arrangement.scenes[0];
  const selectedTimeline = props.timeline[selectedIdx];
  const totalBars = totalArrangementBars(props.arrangement.scenes);

  const spans: WaveformSceneSpan[] = props.timeline.map((sc) => ({
    start01: sc.startSec / Math.max(0.01, props.totalDurationSec),
    end01: sc.endSec / Math.max(0.01, props.totalDurationSec),
    color: SECTION_COLORS[sc.section],
  }));

  return (
    <div className="arrange-view" data-testid="arrange-view">
      {/* Templates & Actions Header */}
      <section className="studio-card">
        <div className="panel-head-row">
          <div>
            <h2 className="panel-title emerald">構成・フルソングアレンジ</h2>
            <p className="card-sub">
              {totalBars}小節 · 約 {formatDur(props.totalDurationSec)} · {props.arrangement.bpm.toFixed(0)} BPM ·{" "}
              {props.arrangement.key}
            </p>
          </div>
          <div className="arrange-target-wrap">
            <div className="seg-2" role="group" aria-label="Render target deck">
              {(["A", "B"] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  className={`seg-sm ${props.targetDeck === d ? "active" : ""}`}
                  onClick={() => props.onTargetDeckChange(d)}
                  aria-pressed={props.targetDeck === d}
                >
                  <span>Deck {d}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="template-grid" role="group" aria-label="Arrangement templates">
          {TEMPLATES.map((tpl) => {
            const active = props.arrangement.templateId === tpl.id;
            return (
              <button
                key={tpl.id}
                type="button"
                data-testid={`template-btn-${tpl.id}`}
                className={`template-btn ${active ? "active" : ""}`}
                onClick={() => props.onApplyTemplate(tpl.id)}
              >
                <strong>{tpl.label}</strong>
                <span>{tpl.sub}</span>
              </button>
            );
          })}
        </div>

        {/* Full-Song Horizontal Timeline */}
        <div className="timeline-strip-wrap" aria-label="Song timeline scenes">
          <div className="timeline-strip">
            {props.timeline.map((sc) => {
              const scene = props.arrangement.scenes[sc.index];
              const isSelected = scene?.id === selectedScene?.id;
              const isPlayingHere = props.playing && props.currentSceneIndex === sc.index;
              const preset = getStylePreset(sc.presetId);
              return (
                <button
                  key={sc.sceneId}
                  type="button"
                  data-testid={`scene-block-${sc.index}`}
                  className={`scene-block ${isSelected ? "selected" : ""} ${isPlayingHere ? "playing-here" : ""}`}
                  style={{
                    flexGrow: sc.bars,
                    ["--scene-color" as string]: SECTION_COLORS[sc.section],
                  }}
                  onClick={() => {
                    if (scene) setSelectedSceneId(scene.id);
                  }}
                  onDoubleClick={() => props.onJumpToScene(sc)}
                >
                  <span className="scene-block-top">
                    <span className="scene-block-name">{sc.labelEn}</span>
                    <span className="scene-block-bars">{sc.bars}b</span>
                  </span>
                  <span className="scene-block-preset">
                    {preset.labelJa.slice(0, 7)}
                  </span>
                  {sc.isPresetSwitch && (
                    <span className="scene-blend-dot" title={sc.transitionHint}>
                      BLEND
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <div className="wave-shell compact">
            <WaveformCanvas
              peaks={props.peaks}
              progress01={props.progress01}
              playing={props.playing}
              accent="#34d399"
              height={46}
              spans={spans}
              label="Full song arrangement waveform"
            />
          </div>
        </div>

        <div className="arrange-cta-row">
          <button
            type="button"
            data-testid="render-song-btn"
            className={`btn-render-main ${props.dirty ? "dirty" : ""}`}
            disabled={props.rendering}
            onClick={props.onRenderAndLoad}
          >
            <span>
              {props.rendering
                ? `${Math.round(props.renderProgress * 100)}% ${props.renderStatus}`
                : props.dirty
                  ? `5ステム再生成 → Deck ${props.targetDeck}`
                  : `5ステム生成 & ロード → Deck ${props.targetDeck}`}
            </span>
          </button>
          <button
            type="button"
            data-testid="download-song-wav-btn"
            className="touch-btn"
            disabled={!props.canDownload || props.rendering}
            onClick={props.onDownloadWav}
          >
            <span>WAV 保存</span>
          </button>
        </div>

        {props.rendering && (
          <progress
            className="render-progress"
            max={100}
            value={Math.round(props.renderProgress * 100)}
            aria-label="Rendering arrangement stems"
          />
        )}
      </section>

      {/* Scene Inspector */}
      {selectedScene && selectedTimeline && (
        <section className="studio-card" aria-label="Selected scene inspector">
          <div className="panel-head-row">
            <div>
              <h3 className="panel-title cyan">
                Scene #{selectedIdx + 1} · {selectedTimeline.labelJa} ({selectedTimeline.labelEn})
              </h3>
              <p className="card-sub">
                Bar {selectedTimeline.startBar + 1}–{selectedTimeline.endBar} · {selectedTimeline.transitionHint}
              </p>
            </div>
            <button
              type="button"
              className="perf-chip-btn"
              onClick={() => props.onJumpToScene(selectedTimeline)}
              disabled={props.rendering}
            >
              <span>▶ この位置から再生</span>
            </button>
          </div>

          <div className="inspector-controls-grid">
            <div className="ctrl-group">
              <span className="micro-label">セクション</span>
              <div className="section-chip-grid">
                {SECTION_IDS.map((secId) => (
                  <button
                    key={secId}
                    type="button"
                    className={`sec-pill ${selectedScene.section === secId ? "active" : ""}`}
                    style={{ ["--pill-color" as string]: SECTION_COLORS[secId] }}
                    onClick={() => props.onUpdateScene(selectedScene.id, { section: secId })}
                  >
                    <span>{secId.toUpperCase()}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="ctrl-group">
              <span className="micro-label">長さ (小節)</span>
              <div className="seg-3">
                {([2, 4, 8] as const satisfies readonly SceneBars[]).map((b) => (
                  <button
                    key={b}
                    type="button"
                    className={`seg-sm ${selectedScene.bars === b ? "active" : ""}`}
                    onClick={() => props.onUpdateScene(selectedScene.id, { bars: b })}
                  >
                    <span>{b} bars</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="ctrl-group">
              <label htmlFor="scene-preset-select" className="micro-label">
                プリセット (ジャンルブレンド可)
              </label>
              <select
                id="scene-preset-select"
                className="studio-select"
                value={selectedScene.presetId}
                onChange={(e) =>
                  props.onUpdateScene(selectedScene.id, {
                    presetId: e.target.value as StylePresetId,
                  })
                }
              >
                {STYLE_PRESETS.map((p) => (
                  <option key={p.presetId} value={p.presetId}>
                    {p.labelJa} ({p.timeSignature} · {p.defaultBpm} BPM)
                  </option>
                ))}
              </select>
            </div>

            <div className="ctrl-group">
              <label htmlFor="scene-energy-slider" className="micro-label">
                エネルギー {Math.round(selectedScene.energy * 100)}%
              </label>
              <input
                id="scene-energy-slider"
                type="range"
                className="studio-slider"
                min={0.25}
                max={1.0}
                step={0.05}
                value={selectedScene.energy}
                onChange={(e) =>
                  props.onUpdateScene(selectedScene.id, { energy: Number(e.target.value) })
                }
              />
            </div>
          </div>

          <div className="scene-crud-row">
            <button type="button" className="touch-btn" onClick={props.onAddScene}>
              <span>＋ 追加</span>
            </button>
            <button
              type="button"
              className="touch-btn"
              onClick={() => props.onDuplicateScene(selectedScene.id)}
            >
              <span>複製</span>
            </button>
            <button
              type="button"
              className="touch-btn"
              disabled={selectedIdx <= 0}
              onClick={() => props.onMoveScene(selectedScene.id, -1)}
            >
              <span>← 移動</span>
            </button>
            <button
              type="button"
              className="touch-btn"
              disabled={selectedIdx >= props.arrangement.scenes.length - 1}
              onClick={() => props.onMoveScene(selectedScene.id, 1)}
            >
              <span>移動 →</span>
            </button>
            <button
              type="button"
              className="touch-btn danger"
              disabled={props.arrangement.scenes.length <= 1}
              onClick={() => props.onRemoveScene(selectedScene.id)}
            >
              <span>削除</span>
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
