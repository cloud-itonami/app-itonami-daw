import {
  getStylePreset,
  SECTION_IDS,
  STYLE_PRESETS,
  type SectionId,
  type StylePresetId,
} from "@kami-daw/osdk-presets";
import { CAMELOT_WHEEL, keyToCamelot } from "../audio/dsp";

export interface StylePresetPanelProps {
  readonly presetId: StylePresetId;
  readonly onPresetChange: (presetId: StylePresetId) => void;
  readonly section: SectionId;
  readonly onSectionChange: (section: SectionId) => void;
  readonly bpm: number;
  readonly onBpmChange: (bpm: number) => void;
  readonly selectedKey: string;
  readonly onKeyChange: (keyLabel: string) => void;
  readonly swingPercent: number;
  readonly onSwingChange: (swing: number) => void;
  readonly energy: number;
  readonly onEnergyChange: (energy: number) => void;
  readonly bars: 4 | 8 | 16;
  readonly onBarsChange: (bars: 4 | 8 | 16) => void;
  readonly targetDeck: "A" | "B";
  readonly onTargetDeckChange: (deck: "A" | "B") => void;
  readonly seed: number;
  readonly onSeedChange: (seed: number) => void;
  readonly generating: boolean;
  readonly genElapsed: number;
  readonly onGenerateAndLoad: () => void;
}

export function StylePresetPanel(props: StylePresetPanelProps) {
  const preset = getStylePreset(props.presetId);
  const sectionCfg = preset.sectionPlan[props.section];
  const acousticPresets = STYLE_PRESETS.filter((p) => p.family === "acoustic-chamber");
  const clubPresets = STYLE_PRESETS.filter((p) => p.family === "club-house");
  const preferredSet = new Set(preset.preferredCamelotKeys);
  const activeCamelot = keyToCamelot(props.selectedKey);

  return (
    <section className="preset-panel" aria-label="Original Structural Style Presets">
      <div className="preset-panel-head">
        <div className="preset-title-wrap">
          <h2 className="panel-title cyan">Style &amp; Structure Presets · スタイル＆構成プリセット</h2>
          <span className="chip chip-emerald" data-testid="default-synth-mode-badge">
            ローカル手続き型シンセ生成（オフライン対応・外部送信ゼロ）
          </span>
        </div>
        <div className="provenance-badges">
          <span className="chip chip-amber" data-testid="provenance-badge">
            original-structural-preset · samples=false · endorsement=false
          </span>
        </div>
      </div>

      <p className="provenance-note">
        ※ いずれも一般的な音楽構造（BPM・拍子・スウィング・和声度数・リズム格子・楽器編成・フィルター曲線）から独自に手続き合成するオリジナル・プリセットです。既存楽曲の録音・メロディ・歌詞・ステム・公式提携は一切含みません（原盤利用は別途許諾が必要）。
        {" / "}
        Original procedural musical structures only — zero copyrighted recordings, melodies, or endorsements.
      </p>

      <div className="preset-families">
        <div className="preset-family-group">
          <div className="preset-family-label">室内楽・アコースティック / Acoustic Chamber</div>
          <div className="preset-grid-2">
            {acousticPresets.map((p) => {
              const active = p.presetId === props.presetId;
              return (
                <button
                  key={p.presetId}
                  type="button"
                  data-testid={`preset-btn-${p.presetId}`}
                  className={`preset-card-btn ${active ? "active" : ""}`}
                  onClick={() => props.onPresetChange(p.presetId)}
                >
                  <span className="preset-card-top">
                    <span className="preset-card-ja">{p.labelJa}</span>
                    <span className="preset-card-meter">{p.timeSignature}</span>
                  </span>
                  <span className="preset-card-en">{p.labelEn}</span>
                  <span className="preset-card-meta">
                    {p.bpmRange[0]}–{p.bpmRange[1]} BPM · Swing {p.swingPercent}% · {p.preferredCamelotKeys.slice(0, 2).join("/")}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="preset-family-group">
          <div className="preset-family-label">クラブハウス・ラウンジ / Club House &amp; Lounge</div>
          <div className="preset-grid-4">
            {clubPresets.map((p) => {
              const active = p.presetId === props.presetId;
              return (
                <button
                  key={p.presetId}
                  type="button"
                  data-testid={`preset-btn-${p.presetId}`}
                  className={`preset-card-btn ${active ? "active" : ""}`}
                  onClick={() => props.onPresetChange(p.presetId)}
                >
                  <span className="preset-card-top">
                    <span className="preset-card-ja">{p.labelJa}</span>
                    <span className="preset-card-meter">{p.timeSignature}</span>
                  </span>
                  <span className="preset-card-en">{p.labelEn}</span>
                  <span className="preset-card-meta">
                    {p.bpmRange[0]}–{p.bpmRange[1]} BPM · {p.swingPercent}%
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Controls Row */}
      <div className="preset-controls-grid">
        <div className="preset-ctrl-block preset-ctrl-section">
          <span className="field-micro-label">Section / セクション構成</span>
          <div className="section-pills" role="group" aria-label="Musical section">
            {SECTION_IDS.map((secId) => {
              const cfg = preset.sectionPlan[secId];
              const active = secId === props.section;
              return (
                <button
                  key={secId}
                  type="button"
                  data-testid={`section-btn-${secId}`}
                  className={`seg-btn ${active ? "active" : ""}`}
                  onClick={() => props.onSectionChange(secId)}
                >
                  <span>{cfg.labelEn}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="field-box">
          <label htmlFor="preset-bpm">BPM ({preset.bpmRange[0]}–{preset.bpmRange[1]})</label>
          <input
            id="preset-bpm"
            type="number"
            min={60}
            max={190}
            step={1}
            value={props.bpm}
            onChange={(e) => {
              const next = Number(e.target.value);
              if (Number.isFinite(next)) props.onBpmChange(Math.max(60, Math.min(190, next)));
            }}
          />
        </div>

        <div className="field-box">
          <label htmlFor="preset-key">Key / Camelot (★推奨)</label>
          <select
            id="preset-key"
            className="preset-select"
            value={props.selectedKey}
            onChange={(e) => props.onKeyChange(e.target.value)}
          >
            {CAMELOT_WHEEL.map((entry) => {
              const preferred = preferredSet.has(entry.code);
              return (
                <option key={entry.code} value={entry.keyLabel}>
                  {preferred ? "★ " : ""}
                  {entry.code} · {entry.keyLabel}
                </option>
              );
            })}
          </select>
        </div>

        <div className="field-box">
          <label htmlFor="preset-swing">Swing {props.swingPercent.toFixed(0)}%</label>
          <input
            id="preset-swing"
            type="range"
            min={50}
            max={65}
            step={1}
            value={props.swingPercent}
            onChange={(e) => props.onSwingChange(Number(e.target.value))}
          />
        </div>

        <div className="field-box">
          <label htmlFor="preset-energy">Energy / Filter {Math.round(props.energy * 100)}%</label>
          <input
            id="preset-energy"
            type="range"
            min={0.1}
            max={1.0}
            step={0.02}
            value={props.energy}
            onChange={(e) => props.onEnergyChange(Number(e.target.value))}
          />
        </div>

        <div className="preset-ctrl-block">
          <span className="field-micro-label">Bars</span>
          <div className="segmented-inline" role="group" aria-label="Loop bar count">
            {([4, 8, 16] as const).map((b) => (
              <button
                key={b}
                type="button"
                className={`seg-btn ${props.bars === b ? "active" : ""}`}
                onClick={() => props.onBarsChange(b)}
              >
                <span>{b}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="preset-ctrl-block">
          <span className="field-micro-label">Target</span>
          <div className="segmented-inline" role="group" aria-label="Target DJ deck">
            {(["A", "B"] as const).map((deck) => (
              <button
                key={deck}
                type="button"
                data-testid={`target-deck-${deck.toLowerCase()}-btn`}
                className={`seg-btn ${props.targetDeck === deck ? "active" : ""}`}
                onClick={() => props.onTargetDeckChange(deck)}
              >
                <span>Deck {deck}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="field-box">
          <label htmlFor="preset-seed">Seed</label>
          <div className="seed-wrap">
            <input
              id="preset-seed"
              type="number"
              min={0}
              max={2147483647}
              value={props.seed}
              onChange={(e) =>
                props.onSeedChange(Math.max(0, Math.round(Number(e.target.value) || 0)))
              }
            />
            <button
              type="button"
              className="chip-btn"
              onClick={() => props.onSeedChange(Math.floor(Math.random() * 999999) + 1)}
              title="Randomize seed"
            >
              <span>↻</span>
            </button>
          </div>
        </div>

        <button
          type="button"
          data-testid="generate-and-load-btn"
          className="btn-primary-b preset-generate-cta"
          disabled={props.generating}
          onClick={props.onGenerateAndLoad}
        >
          <span>
            {props.generating
              ? `Synthesizing… ${props.genElapsed.toFixed(1)}s`
              : `Generate & Load → Deck ${props.targetDeck}`}
          </span>
        </button>
      </div>

      {/* Structured Preset Inspector Strip */}
      <div className="preset-inspector-strip">
        <div className="preset-info-col">
          <div className="field-micro-label">Harmony &amp; Roles / 和声度数・編成</div>
          <div className="preset-info-val">
            {preset.chordProgressionDegrees.map((c) => c.roman).join(" → ")}
          </div>
          <div className="preset-info-sub">{preset.instrumentRoles.summaryJa}</div>
          <div className="preset-keys-row">
            <span className="field-micro-label">Camelot:</span>
            {preset.preferredCamelotKeys.map((code) => (
              <span
                key={code}
                className={`chip ${activeCamelot?.code === code ? "chip-emerald" : "chip-cyan"}`}
              >
                {code}
              </span>
            ))}
          </div>
        </div>

        <div className="preset-info-col">
          <div className="field-micro-label">
            Drum Grid ({preset.drumPattern.stepsPerBar}-step · {preset.timeSignature})
          </div>
          <div className="drum-grid-wrap" aria-label="Step sequencer preview">
            {(
              [
                { name: "KICK", vals: preset.drumPattern.kick, cls: "kick" },
                { name: "RIM", vals: preset.drumPattern.snareRim, cls: "rim" },
                { name: "HAT", vals: preset.drumPattern.hatShaker, cls: "hat" },
              ] as const
            ).map((row) => (
              <div key={row.name} className="drum-grid-row">
                <span className="drum-row-label">{row.name}</span>
                <div
                  className="drum-cells"
                  style={{
                    gridTemplateColumns: `repeat(${preset.drumPattern.stepsPerBar}, minmax(0, 1fr))`,
                  }}
                >
                  {row.vals.map((v, idx) => (
                    <span
                      key={idx}
                      className={`drum-cell ${v > 0 ? `on ${row.cls}` : ""} ${idx % (preset.timeSignature === "3/4" ? 3 : 4) === 0 ? "beat-start" : ""}`}
                      style={v > 0 ? { opacity: Math.max(0.35, v) } : undefined}
                      title={`Step ${idx + 1}: ${Math.round(v * 100)}%`}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="preset-info-col">
          <div className="field-micro-label">
            Section Curve ({sectionCfg.labelJa} / {sectionCfg.labelEn})
          </div>
          <div className="preset-info-val">
            LPF {sectionCfg.filterCutoffStartHz} → {sectionCfg.filterCutoffEndHz} Hz
          </div>
          <div className="preset-info-sub">
            HPF {sectionCfg.hpfCutoffHz} Hz · Gain {Math.round(sectionCfg.energyGain * 100)}% · Kick{" "}
            {sectionCfg.kickEnabled ? "ON" : "OFF"} · SC {Math.round(sectionCfg.sidechainDepth * 100)}%
          </div>
          <div className="preset-info-sub">
            Prompt: {preset.generationPromptTemplate.slice(0, 74)}…
          </div>
        </div>
      </div>
    </section>
  );
}
