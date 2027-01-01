import { useEffect, useRef } from "react";
import { RIGHTS_STATUS_ORIGINAL } from "@kami-daw/osdk-presets";

export interface ProvenanceDrawerProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly resolvedTheme: "dark" | "light";
  readonly onToggleTheme: () => void;
  readonly egressMode: "egress-off" | "loopback-bridge";
  readonly ctxState: AudioContextState | "closed";
  readonly receiptCount: number;
}

export function ProvenanceDrawer({
  open,
  onClose,
  resolvedTheme,
  onToggleTheme,
  egressMode,
  ctxState,
  receiptCount,
}: ProvenanceDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className="kami-dialog"
      aria-labelledby="provenance-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      <div className="dialog-card">
        <div className="dialog-head">
          <h2 id="provenance-dialog-title" className="panel-title cyan">
            KAMI DJ · Rights &amp; Runtime
          </h2>
          <button type="button" className="touch-btn" onClick={onClose} aria-label="Close info drawer">
            <span>閉じる</span>
          </button>
        </div>

        <div className="dialog-section">
          <div className="badge-row">
            <span className="chip chip-amber" data-testid="provenance-badge">
              {RIGHTS_STATUS_ORIGINAL}
            </span>
            <span className="chip chip-emerald" data-testid="privacy-pill">
              rawAudioBytesSent: 0 · {egressMode}
            </span>
            <span className="chip chip-cyan">CTX: {ctxState}</span>
          </div>

          <p className="dialog-prose">
            すべてのプリセットとアレンジは一般的な音楽構造（BPM・拍子・スウィング・和声度数・リズム格子・楽器編成・フィルター曲線）からブラウザ内で独自に手続き合成しています。既存楽曲の録音・メロディ・歌詞・サンプル・公式提携は一切含みません。
          </p>
          <p className="dialog-prose muted">
            All 6 presets and multi-section arrangements are original procedural structures generated locally offline (JUN-1837 compliant). Zero copyrighted audio, melodies, samples, or external network egress.
          </p>
        </div>

        <div className="dialog-kv-grid">
          <div className="kv-cell">
            <span className="micro-label">Copyrighted Samples / Melodies</span>
            <strong className="mono-val">false</strong>
          </div>
          <div className="kv-cell">
            <span className="micro-label">Official Endorsement</span>
            <strong className="mono-val">false</strong>
          </div>
          <div className="kv-cell">
            <span className="micro-label">OSDK Action Receipts</span>
            <strong className="mono-val">{receiptCount}</strong>
          </div>
          <div className="kv-cell">
            <span className="micro-label">Theme / Display</span>
            <button type="button" className="touch-btn" onClick={onToggleTheme}>
              <span>{resolvedTheme === "dark" ? "Light に切替" : "Dark に切替"}</span>
            </button>
          </div>
        </div>

        <div className="dialog-footer">
          <a className="legacy-link-lg" href="./daw/">
            Legacy CLJS DAW (./daw/) ↗
          </a>
          <button type="button" className="btn-primary-a" onClick={onClose}>
            <span>OK</span>
          </button>
        </div>
      </div>
    </dialog>
  );
}
