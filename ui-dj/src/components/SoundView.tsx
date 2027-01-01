import { useRef } from "react";
import {
  getStylePreset,
  STYLE_PRESETS,
  type StylePresetId,
} from "@kami-daw/osdk-presets";
import { CAMELOT_WHEEL, type FeatureSnapshot, type SourceMode } from "../audio/dsp";

export interface SoundViewProps {
  readonly presetId: StylePresetId;
  readonly onPresetChange: (id: StylePresetId) => void;
  readonly onAuditionPreset: (id: StylePresetId) => void;
  readonly bpm: number;
  readonly onBpmChange: (bpm: number) => void;
  readonly selectedKey: string;
  readonly onKeyChange: (key: string) => void;
  readonly swingPercent: number;
  readonly onSwingChange: (swing: number) => void;
  readonly energy: number;
  readonly onEnergyChange: (energy: number) => void;
  readonly seed: number;
  readonly onSeedChange: (seed: number) => void;
  readonly sourceMode: SourceMode;
  readonly onSourceModeChange: (mode: SourceMode) => void;
  readonly selectedFile: File | null;
  readonly onFileSelect: (file: File | null) => void;
  readonly listening: boolean;
  readonly onToggleListening: () => void;
  readonly snapshot: FeatureSnapshot;
  readonly consentBridge: boolean;
  readonly onToggleConsentBridge: (next: boolean) => void;
  readonly bridgeStatus: "checking" | "online" | "offline";
  readonly bridgeAllowExec: boolean;
  readonly rendering: boolean;
}

export function SoundView(props: SoundViewProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const preset = getStylePreset(props.presetId);
  const preferredSet = new Set(preset.preferredCamelotKeys);
  const acoustic = STYLE_PRESETS.filter((p) => p.family === "acoustic-chamber");
  const club = STYLE_PRESETS.filter((p) => p.family === "club-house");

  const renderCard = (p: (typeof STYLE_PRESETS)[number]) => {
    const active = p.presetId === props.presetId;
    return (
      <article
        key={p.presetId}
        className={`vibe-card ${active ? "active" : ""} ${p.family === "acoustic-chamber" ? "acoustic" : "club"}`}
      >
        <button
          type="button"
          data-testid={`preset-btn-${p.presetId}`}
          className="vibe-card-main"
          onClick={() => props.onPresetChange(p.presetId)}
          aria-pressed={active}
        >
          <div className="vibe-card-top">
            <span className="vibe-meter">{p.timeSignature}</span>
            <span className="vibe-bpm">
              {p.bpmRange[0]}–{p.bpmRange[1]} BPM
            </span>
          </div>
          <strong className="vibe-ja">{p.labelJa}</strong>
          <span className="vibe-en">{p.labelEn}</span>
          <span className="vibe-roles">{p.instrumentRoles.summaryJa}</span>
          <div className="vibe-tags">
            <span className="vibe-tag">Swing {p.swingPercent}%</span>
            {p.preferredCamelotKeys.slice(0, 2).map((code) => (
              <span key={code} className="vibe-tag key">
                ★ {code}
              </span>
            ))}
          </div>
        </button>
        <button
          type="button"
          data-testid={`audition-btn-${p.presetId}`}
          className="vibe-audition-btn"
          disabled={props.rendering}
          onClick={() => props.onAuditionPreset(p.presetId)}
        >
          <span>▶ 試聴</span>
        </button>
      </article>
    );
  };

  return (
    <div className="sound-view" data-testid="sound-view">
      {/* 6 Beloved Vibe Cards */}
      <section className="studio-card">
        <div className="panel-head-row">
          <div>
            <h2 className="panel-title amber">室内楽・アコースティック</h2>
            <p className="card-sub">3/4 ワルツ &amp; シンコペーション・グルーヴ</p>
          </div>
        </div>
        <div className="vibe-grid-2">{acoustic.map(renderCard)}</div>
      </section>

      <section className="studio-card">
        <div className="panel-head-row">
          <div>
            <h2 className="panel-title emerald">クラブハウス・ラウンジ</h2>
            <p className="card-sub">ボッサハウス / ニューディスコ / フレンチタッチ / ディープラウンジ</p>
          </div>
        </div>
        <div className="vibe-grid-4">{club.map(renderCard)}</div>
      </section>

      {/* Sound Tuning Controls */}
      <section className="studio-card" aria-label="Sound and tempo tuning">
        <h2 className="panel-title cyan">サウンド設定</h2>
        <div className="tuning-grid">
          <div className="ctrl-group">
            <label htmlFor="sound-bpm" className="micro-label">
              BPM ({preset.bpmRange[0]}–{preset.bpmRange[1]} 推奨)
            </label>
            <div className="bpm-stepper-row">
              <button
                type="button"
                className="step-btn"
                onClick={() => props.onBpmChange(Math.max(60, props.bpm - 1))}
                aria-label="Decrease BPM by 1"
              >
                <span>−</span>
              </button>
              <input
                id="sound-bpm"
                type="range"
                className="studio-slider"
                min={80}
                max={145}
                step={1}
                value={props.bpm}
                onChange={(e) => props.onBpmChange(Number(e.target.value))}
              />
              <button
                type="button"
                className="step-btn"
                onClick={() => props.onBpmChange(Math.min(190, props.bpm + 1))}
                aria-label="Increase BPM by 1"
              >
                <span>＋</span>
              </button>
              <strong className="mono-val bpm-num">{props.bpm.toFixed(0)}</strong>
            </div>
          </div>

          <div className="ctrl-group">
            <label htmlFor="sound-key" className="micro-label">
              Key / Camelot (★推奨)
            </label>
            <select
              id="sound-key"
              className="studio-select"
              value={props.selectedKey}
              onChange={(e) => props.onKeyChange(e.target.value)}
            >
              {CAMELOT_WHEEL.map((entry) => (
                <option key={entry.code} value={entry.keyLabel}>
                  {preferredSet.has(entry.code) ? "★ " : ""}
                  {entry.code} · {entry.keyLabel}
                </option>
              ))}
            </select>
          </div>

          <div className="ctrl-group">
            <label htmlFor="sound-swing" className="micro-label">
              Swing {props.swingPercent.toFixed(0)}%
            </label>
            <input
              id="sound-swing"
              type="range"
              className="studio-slider"
              min={50}
              max={65}
              step={1}
              value={props.swingPercent}
              onChange={(e) => props.onSwingChange(Number(e.target.value))}
            />
          </div>

          <div className="ctrl-group">
            <label htmlFor="sound-energy" className="micro-label">
              Energy {Math.round(props.energy * 100)}%
            </label>
            <input
              id="sound-energy"
              type="range"
              className="studio-slider"
              min={0.2}
              max={1.0}
              step={0.02}
              value={props.energy}
              onChange={(e) => props.onEnergyChange(Number(e.target.value))}
            />
          </div>

          <div className="ctrl-group">
            <label htmlFor="sound-seed" className="micro-label">
              Seed (再現ID)
            </label>
            <div className="seed-inline">
              <input
                id="sound-seed"
                type="number"
                className="studio-input"
                min={0}
                max={2147483647}
                value={props.seed}
                onChange={(e) =>
                  props.onSeedChange(Math.max(0, Math.round(Number(e.target.value) || 0)))
                }
              />
              <button
                type="button"
                className="touch-btn"
                onClick={() => props.onSeedChange(Math.floor(Math.random() * 999999) + 1)}
              >
                <span>↻ ランダム</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Compact Audio Input & Optional Local Bridge */}
      <section className="studio-card" aria-label="Local audio input and optional bridge">
        <div className="panel-head-row">
          <h2 className="panel-title cyan">オーディオ入力 &amp; オプションブリッジ</h2>
          <span className="chip chip-emerald">rawAudioBytesSent: 0</span>
        </div>

        <div className="input-bridge-grid">
          <div className="ctrl-group">
            <span className="micro-label">解析ソース</span>
            <div className="seg-3">
              {(["room-loop", "microphone", "audio-file"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`seg-sm ${props.sourceMode === m ? "active" : ""}`}
                  onClick={() => {
                    props.onSourceModeChange(m);
                    if (m === "audio-file" && !props.selectedFile) fileRef.current?.click();
                  }}
                >
                  <span>
                    {m === "room-loop" ? "Room" : m === "microphone" ? "Mic" : "File"}
                  </span>
                </button>
              ))}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="audio/*"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0] ?? null;
                props.onFileSelect(f);
                if (f) props.onSourceModeChange("audio-file");
              }}
            />
            <button
              type="button"
              data-testid="listen-toggle-btn"
              className={`btn-primary-a ${props.listening ? "listening" : ""}`}
              onClick={props.onToggleListening}
            >
              <span>{props.listening ? "解析を停止" : "リスニング解析を開始"}</span>
            </button>
            <div className="mini-bands">
              <span>LOW {Math.round(props.snapshot.bands.low * 100)}%</span>
              <span>MID {Math.round(props.snapshot.bands.mid * 100)}%</span>
              <span>HIGH {Math.round(props.snapshot.bands.high * 100)}%</span>
            </div>
          </div>

          <div className="ctrl-group">
            <span className="micro-label">ローカル :18791 MusicGen ブリッジ (任意)</span>
            <div className="bridge-status-card">
              <span
                className={`health-dot ${props.bridgeStatus === "online" ? "ok" : "err"}`}
                aria-hidden="true"
              />
              <span className="mono-val">
                {props.bridgeStatus === "online"
                  ? props.bridgeAllowExec
                    ? "ONLINE · LIVE"
                    : "ONLINE · DRY-RUN"
                  : "OFFLINE (既定・オフライン動作中)"}
              </span>
            </div>
            <label className="bridge-check-row" htmlFor="consent-bridge-toggle">
              <input
                id="consent-bridge-toggle"
                type="checkbox"
                checked={props.consentBridge}
                onChange={(e) => props.onToggleConsentBridge(e.target.checked)}
              />
              <span>127.0.0.1:18791 への明示的同意 (音声送信は常に 0 byte)</span>
            </label>
          </div>
        </div>
      </section>
    </div>
  );
}
