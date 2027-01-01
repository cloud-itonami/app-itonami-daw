import {
  STEM_IDS,
  STEM_META,
  STEP_ROW_META,
  type StemId,
  type StemMixStateMap,
  type StepPatternOverride,
  type StepRowId,
} from "../audio/arrangement";

export interface BeatViewProps {
  readonly stemMix: StemMixStateMap;
  readonly stemMeters: Readonly<Record<StemId, number>>;
  readonly onStemGainChange: (stemId: StemId, gain: number) => void;
  readonly onStemToggleMute: (stemId: StemId) => void;
  readonly onStemToggleSolo: (stemId: StemId) => void;
  readonly onResetStemMix: () => void;
  readonly pattern: StepPatternOverride;
  readonly playheadStep: number;
  readonly playing: boolean;
  readonly onToggleStep: (row: StepRowId, stepIdx: number) => void;
  readonly onResetPattern: () => void;
  readonly onRandomizePattern: () => void;
  readonly onEuclideanFill: () => void;
  readonly stepDirty: boolean;
  readonly onApplyStepsToSong: () => void;
  readonly rendering: boolean;
}

export function BeatView(props: BeatViewProps) {
  const anySolo = STEM_IDS.some((id) => props.stemMix[id].solo);
  const steps = props.pattern.stepsPerBar;
  const beatGroup = steps === 12 ? 3 : 4;

  return (
    <div className="beat-view" data-testid="beat-view">
      {/* Real-Time 5-Stem Live Mixer */}
      <section className="studio-card" aria-label="Real-time 5-stem live mixer">
        <div className="panel-head-row">
          <div>
            <h2 className="panel-title amber">5ステム・ライブミキサー</h2>
            <p className="card-sub">
              M（ミュート）/ S（ソロ）/ 音量は再生中にゼロ遅延で即座に反映
            </p>
          </div>
          <button type="button" className="mini-chip-btn" onClick={props.onResetStemMix}>
            <span>Reset</span>
          </button>
        </div>

        <div className="stem-mixer-list">
          {STEM_IDS.map((stemId) => {
            const meta = STEM_META[stemId];
            const ch = props.stemMix[stemId];
            const meter = Math.min(1, props.stemMeters[stemId] ?? 0);
            const silenced = ch.muted || (anySolo && !ch.solo);
            return (
              <div
                key={stemId}
                className={`stem-strip ${silenced ? "silenced" : ""}`}
                style={{ ["--stem-color" as string]: meta.color }}
              >
                <div className="stem-id-col">
                  <span className="stem-name">{meta.label}</span>
                  <span className="stem-ja">{meta.labelJa}</span>
                </div>

                <div className="stem-fader-col">
                  <div className="stem-meter-track" aria-hidden="true">
                    <div
                      className="stem-meter-fill"
                      style={{ width: `${Math.round((silenced ? 0 : meter) * 100)}%` }}
                    />
                  </div>
                  <input
                    type="range"
                    className="studio-slider stem-slider"
                    aria-label={`${meta.label} stem volume`}
                    min={0}
                    max={1.25}
                    step={0.01}
                    value={ch.gain}
                    onChange={(e) => props.onStemGainChange(stemId, Number(e.target.value))}
                  />
                </div>

                <span className="stem-gain-val">{Math.round(ch.gain * 100)}%</span>

                <div className="stem-ms-col">
                  <button
                    type="button"
                    data-testid={`stem-mute-${stemId}`}
                    className={`ms-btn mute ${ch.muted ? "active" : ""}`}
                    aria-pressed={ch.muted}
                    aria-label={`Mute ${meta.label}`}
                    onClick={() => props.onStemToggleMute(stemId)}
                  >
                    <span>M</span>
                  </button>
                  <button
                    type="button"
                    data-testid={`stem-solo-${stemId}`}
                    className={`ms-btn solo ${ch.solo ? "active" : ""}`}
                    aria-pressed={ch.solo}
                    aria-label={`Solo ${meta.label}`}
                    onClick={() => props.onStemToggleSolo(stemId)}
                  >
                    <span>S</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Interactive Step Sequencer */}
      <section className="studio-card" aria-label="Interactive drum step sequencer">
        <div className="panel-head-row">
          <div>
            <h2 className="panel-title cyan">
              ステップ・シーケンサー ({steps}ステップ · {steps === 12 ? "3/4" : "4/4"})
            </h2>
            <p className="card-sub">パッドをタップしてパターン編集 → 反映で即アップデート</p>
          </div>
          {props.stepDirty && (
            <button
              type="button"
              data-testid="apply-steps-btn"
              className="perf-chip-btn sync-on"
              disabled={props.rendering}
              onClick={props.onApplyStepsToSong}
            >
              <span>{props.rendering ? "反映中…" : "曲に反映"}</span>
            </button>
          )}
        </div>

        <div className="seq-actions-row">
          <button type="button" className="touch-btn" onClick={props.onResetPattern}>
            <span>Reset</span>
          </button>
          <button type="button" className="touch-btn" onClick={props.onRandomizePattern}>
            <span>Shuffle</span>
          </button>
          <button type="button" className="touch-btn" onClick={props.onEuclideanFill}>
            <span>Euclidean Fill</span>
          </button>
        </div>

        <div className="seq-rows">
          {STEP_ROW_META.map((rowMeta) => {
            const values = props.pattern[rowMeta.id];
            return (
              <div
                key={rowMeta.id}
                className="seq-row"
                style={{ ["--row-color" as string]: rowMeta.color }}
              >
                <div className="seq-row-label">{rowMeta.label}</div>
                <div
                  className={`seq-pads ${steps === 12 ? "steps-12" : "steps-16"}`}
                  role="group"
                  aria-label={`${rowMeta.label} steps`}
                >
                  {values.map((vel, idx) => {
                    const isOn = vel > 0;
                    const isHead = props.playing && props.playheadStep === idx;
                    const isBeat = idx % beatGroup === 0;
                    return (
                      <button
                        key={idx}
                        type="button"
                        data-testid={`seq-pad-${rowMeta.id}-${idx}`}
                        className={`seq-pad ${isOn ? "on" : ""} ${isHead ? "head" : ""} ${isBeat ? "beat" : ""}`}
                        style={isOn ? { ["--pad-alpha" as string]: Math.max(0.48, vel) } : undefined}
                        aria-pressed={isOn}
                        aria-label={`${rowMeta.label} step ${idx + 1} ${isOn ? "on" : "off"}`}
                        onClick={() => props.onToggleStep(rowMeta.id, idx)}
                      >
                        <span className="seq-num">{idx + 1}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
