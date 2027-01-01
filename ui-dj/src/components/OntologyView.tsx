import { Component, type ErrorInfo, type ReactNode, useState } from "react";
import { ObjectTable } from "@osdk/react-components/object-table";
import {
  ArrangementScene,
  AudioFeatureSnapshot,
  DeckTransitionPlan,
  GenerationProposal,
  ListeningSession,
  SongArrangement,
  StemMixState,
  StepPatternOverride,
  StructuralStylePreset,
} from "@kami-daw/osdk-sdk";
import {
  TRACKED_OBJECT_TYPES,
  type LocalOntologyRecord,
  type LocalStoreSnapshot,
  type TrackedObjectType,
} from "../osdk/localClient";

interface BoundaryState {
  hasError: boolean;
  message: string;
}

class TableErrorBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, BoundaryState> {
  state: BoundaryState = { hasError: false, message: "" };

  static getDerivedStateFromError(error: Error): BoundaryState {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Handled cleanly via fallback view.
  }

  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

const OBJECT_DEFS = {
  StructuralStylePreset,
  SongArrangement,
  ArrangementScene,
  StemMixState,
  StepPatternOverride,
  ListeningSession,
  AudioFeatureSnapshot,
  GenerationProposal,
  DeckTransitionPlan,
} as const;

export interface OntologyViewProps {
  readonly ontologyRid: string;
  readonly storeSnapshot: LocalStoreSnapshot;
  readonly selectedRecord: LocalOntologyRecord | null;
  readonly onSelectRecord: (record: LocalOntologyRecord) => void;
}

export function OntologyView({
  ontologyRid,
  storeSnapshot,
  selectedRecord,
  onSelectRecord,
}: OntologyViewProps) {
  const [activeType, setActiveType] = useState<TrackedObjectType>("GenerationProposal");
  const [showOsdkTable, setShowOsdkTable] = useState(true);
  const rows = storeSnapshot.recordsByType[activeType];

  const fallbackTable = (
    <table className="osdk-grid-table">
      <thead>
        <tr>
          <th>entityId</th>
          <th>stylePresetId</th>
          <th>section / swing</th>
          <th>rightsStatus</th>
          <th>rawAudioBytesSent</th>
          <th>updatedAt</th>
        </tr>
      </thead>
      <tbody>
        {rows.length === 0 ? (
          <tr>
            <td colSpan={6} style={{ color: "var(--ink-muted)" }}>
              No {activeType} records yet — generate a preset or start Listening.
            </td>
          </tr>
        ) : (
          rows.map((rec) => (
            <tr key={rec.__primaryKey} onClick={() => onSelectRecord(rec)}>
              <td>{rec.__primaryKey}</td>
              <td>{String(rec.stylePresetId ?? rec.presetId ?? "—")}</td>
              <td>
                {rec.section ? `${String(rec.section)} / ` : ""}
                {rec.swingPercent !== undefined ? `${String(rec.swingPercent)}%` : "—"}
              </td>
              <td>{String(rec.rightsStatus ?? "—")}</td>
              <td>{String(rec.rawAudioBytesSent ?? 0)}</td>
              <td>{String(rec.updatedAt ?? rec.createdAt ?? "—")}</td>
            </tr>
          ))
        )}
      </tbody>
    </table>
  );

  const objectDef = OBJECT_DEFS[activeType];

  return (
    <div className="ontology-view">
      <div className="ontology-summary-row">
        {TRACKED_OBJECT_TYPES.map((typeName) => {
          const count = storeSnapshot.recordsByType[typeName].length;
          const active = activeType === typeName;
          return (
            <button
              key={typeName}
              type="button"
              className={`ontology-card ${active ? "active" : ""}`}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-start",
                gap: 4,
                borderColor: active ? "var(--accent-a)" : "var(--border-bright)",
                background: active ? "rgba(56, 189, 248, 0.1)" : "var(--surface)",
              }}
              onClick={() => setActiveType(typeName)}
            >
              <span style={{ fontSize: 10, color: "var(--ink-dim)", fontFamily: "var(--mono)" }}>
                {typeName}
              </span>
              <span style={{ fontSize: 22, fontWeight: 800, fontFamily: "var(--mono)" }}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      <div className="bridge-row">
        <span style={{ color: "var(--ink-dim)" }}>
          Local Foundry v2 adapter · <strong>{ontologyRid}</strong> · zero external server URL
        </span>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <span className="chip chip-emerald">rawAudioBytesSent === 0</span>
          <span className="chip chip-amber">original-structural-preset</span>
          <span className="chip chip-cyan">usesCopyrightedSamplesOrMelodies: false</span>
          <span className="chip chip-cyan">officialEndorsement: false</span>
          <button
            type="button"
            className="chip-btn"
            onClick={() => setShowOsdkTable((v) => !v)}
          >
            <span>{showOsdkTable ? "Hide @osdk ObjectTable" : "Show @osdk ObjectTable"}</span>
          </button>
        </div>
      </div>

      {showOsdkTable && (
        <div className="ontology-table-wrap" aria-label={`${activeType} OSDK ObjectTable`}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
            <strong style={{ fontFamily: "var(--mono)", fontSize: 12 }}>
              @osdk/react-components ObjectTable · {activeType} ({rows.length})
            </strong>
            <span style={{ fontSize: 11, color: "var(--ink-dim)" }}>
              Click any row in audit list below to inspect full JSON receipt
            </span>
          </div>
          <div style={{ height: 220, width: "100%", overflow: "hidden" }}>
            <TableErrorBoundary key={`${activeType}-${storeSnapshot.version}`} fallback={fallbackTable}>
              <ObjectTable
                key={`${activeType}-${storeSnapshot.version}`}
                objectType={objectDef as never}
                dedupeIntervalMs={0}
                pageSize={50}
                enableColumnConfig={false}
                enableColumnPinning={false}
                enableColumnResizing={true}
              />
            </TableErrorBoundary>
          </div>
        </div>
      )}

      <div className="ontology-detail-grid">
        <div className="ontology-table-wrap" style={{ minHeight: 200 }}>
          <div style={{ fontWeight: 700, fontSize: 12, marginBottom: 8, fontFamily: "var(--mono)" }}>
            VALIDATE_ONLY → VALIDATE_AND_EXECUTE Action Receipts ({storeSnapshot.receipts.length})
          </div>
          <table className="osdk-grid-table">
            <thead>
              <tr>
                <th>action</th>
                <th>objectType</th>
                <th>primaryKey</th>
                <th>mode</th>
                <th>rawBytes</th>
                <th>digest</th>
              </tr>
            </thead>
            <tbody>
              {storeSnapshot.receipts.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ color: "var(--ink-muted)" }}>
                    No action receipts yet.
                  </td>
                </tr>
              ) : (
                storeSnapshot.receipts.slice(0, 24).map((r) => (
                  <tr
                    key={`${r.actionApiName}-${r.primaryKeyValue}-${r.recordedAt}`}
                    onClick={() => {
                      const match = storeSnapshot.recordsByType[r.objectType].find(
                        (item) => item.__primaryKey === r.primaryKeyValue,
                      );
                      if (match) onSelectRecord(match);
                    }}
                  >
                    <td>{r.actionApiName}</td>
                    <td>{r.objectType}</td>
                    <td>{r.primaryKeyValue}</td>
                    <td>{r.executionMode}</td>
                    <td>{r.rawAudioBytesSent}</td>
                    <td>{r.validationDigest.slice(0, 12)}…</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="ontology-table-wrap" style={{ minHeight: 200 }}>
          <div style={{ fontWeight: 700, fontSize: 12, marginBottom: 8, fontFamily: "var(--mono)" }}>
            Object Inspector {selectedRecord ? `· ${selectedRecord.__apiName}` : ""}
          </div>
          {selectedRecord ? (
            <div>
              {Object.entries(selectedRecord).map(([k, v]) => (
                <div key={k} className="inspector-kv">
                  <span className="inspector-k">{k}</span>
                  <span className="inspector-v">{String(v ?? "null")}</span>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: "var(--ink-muted)", fontFamily: "var(--mono)", fontSize: 11 }}>
              Select a node in Ontology Graph or click a receipt row to inspect fields.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
