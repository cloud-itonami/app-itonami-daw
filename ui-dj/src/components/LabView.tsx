import type { FeatureSnapshot } from "../audio/dsp";
import type { LocalOntologyRecord, LocalStoreSnapshot } from "../osdk/localClient";
import { DeckStage, type StageMode } from "./DeckStage";
import { OntologyView } from "./OntologyView";

export interface LabViewProps {
  readonly stageMode: StageMode;
  readonly onStageModeChange: (mode: StageMode) => void;
  readonly snapshot: FeatureSnapshot;
  readonly trajectory: readonly { readonly centroidNorm: number; readonly rms: number }[];
  readonly beatPhase: number;
  readonly crossfade: number;
  readonly filterHz: number;
  readonly listening: boolean;
  readonly deckBPlaying: boolean;
  readonly proposedKey: string;
  readonly preferredCamelotKeys: readonly string[];
  readonly keyHistory: readonly string[];
  readonly ontologyRid: string;
  readonly storeSnapshot: LocalStoreSnapshot;
  readonly selectedRecord: LocalOntologyRecord | null;
  readonly onSelectRecord: (rec: LocalOntologyRecord) => void;
  readonly resolvedTheme: "dark" | "light";
  readonly onToggleTheme: () => void;
}

export function LabView(props: LabViewProps) {
  return (
    <div className="lab-view" data-testid="lab-view">
      <div className="lab-top-actions">
        <div className="badge-row">
          <span className="chip chip-emerald">rawAudioBytesSent: 0</span>
          <span className="chip chip-amber">JUN-1837 original-structural-preset</span>
        </div>
        <div className="lab-btn-row">
          <button type="button" className="touch-btn" onClick={props.onToggleTheme}>
            <span>{props.resolvedTheme === "dark" ? "Light テーマ" : "Dark テーマ"}</span>
          </button>
          <a className="legacy-link-lg" href="./daw/">
            Legacy DAW ↗
          </a>
        </div>
      </div>

      <DeckStage
        mode={props.stageMode}
        onModeChange={props.onStageModeChange}
        snapshot={props.snapshot}
        trajectory={props.trajectory}
        beatPhase={props.beatPhase}
        crossfade={props.crossfade}
        filterHz={props.filterHz}
        listening={props.listening}
        deckBPlaying={props.deckBPlaying}
        proposedKey={props.proposedKey}
        preferredCamelotKeys={props.preferredCamelotKeys}
        keyHistory={props.keyHistory}
        storeSnapshot={props.storeSnapshot}
        selectedRecordId={props.selectedRecord?.__primaryKey ?? null}
        onSelectRecord={props.onSelectRecord}
      />

      <OntologyView
        ontologyRid={props.ontologyRid}
        storeSnapshot={props.storeSnapshot}
        selectedRecord={props.selectedRecord}
        onSelectRecord={props.onSelectRecord}
      />
    </div>
  );
}
