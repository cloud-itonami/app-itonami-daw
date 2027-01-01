import { useCallback, useRef, useState } from "react";

export interface XyPadProps {
  readonly x: number; // 0..1 (LPF < 0.46, center bypass, HPF > 0.54)
  readonly y: number; // 0..1 (Resonance + Echo send)
  readonly onChange: (x: number, y: number) => void;
  readonly onReset: () => void;
}

function formatFilterLabel(x: number): string {
  if (x < 0.46) {
    const hz = Math.round(220 * Math.pow(16000 / 220, x / 0.46));
    return hz >= 1000 ? `LPF ${(hz / 1000).toFixed(1)}k` : `LPF ${hz}Hz`;
  }
  if (x > 0.54) {
    const hz = Math.round(20 * Math.pow(4200 / 20, (x - 0.54) / 0.46));
    return hz >= 1000 ? `HPF ${(hz / 1000).toFixed(1)}k` : `HPF ${hz}Hz`;
  }
  return "BYPASS";
}

export function XyPad({ x, y, onChange, onReset }: XyPadProps) {
  const padRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);

  const updateFromClient = useCallback(
    (clientX: number, clientY: number) => {
      const el = padRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const nx = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
      const ny = Math.max(0, Math.min(1, 1 - (clientY - rect.top) / Math.max(1, rect.height)));
      onChange(Math.round(nx * 1000) / 1000, Math.round(ny * 1000) / 1000);
    },
    [onChange],
  );

  return (
    <div className="xy-widget">
      <div className="xy-head">
        <span className="micro-label">XY FX PAD · {formatFilterLabel(x)}</span>
        <div className="xy-head-right">
          <span className="xy-readout">
            FX {Math.round(y * 100)}%
          </span>
          <button
            type="button"
            className="mini-chip-btn"
            onClick={onReset}
            aria-label="Reset XY FX pad to bypass"
          >
            <span>Center</span>
          </button>
        </div>
      </div>

      <div
        ref={padRef}
        role="application"
        aria-label="Touch XY Filter and Echo Pad. Use arrow keys to adjust cutoff and echo."
        tabIndex={0}
        data-testid="xy-fx-pad"
        className={`xy-pad ${dragging ? "active" : ""}`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          setDragging(true);
          updateFromClient(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (!dragging && e.buttons === 0) return;
          updateFromClient(e.clientX, e.clientY);
        }}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
        onDoubleClick={onReset}
        onKeyDown={(e) => {
          const step = e.shiftKey ? 0.1 : 0.04;
          if (e.key === "ArrowLeft") {
            e.preventDefault();
            onChange(Math.max(0, x - step), y);
          } else if (e.key === "ArrowRight") {
            e.preventDefault();
            onChange(Math.min(1, x + step), y);
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            onChange(x, Math.min(1, y + step));
          } else if (e.key === "ArrowDown") {
            e.preventDefault();
            onChange(x, Math.max(0, y - step));
          } else if (e.key === "0" || e.key === "Home") {
            e.preventDefault();
            onReset();
          }
        }}
      >
        <div className="xy-zone xy-zone-lp" aria-hidden="true">LPF</div>
        <div className="xy-zone xy-zone-hp" aria-hidden="true">HPF</div>
        <div className="xy-zone xy-zone-top" aria-hidden="true">RES + ECHO</div>
        <div className="xy-grid-lines" aria-hidden="true" />
        <div
          className="xy-cross-x"
          style={{ left: `${x * 100}%` }}
          aria-hidden="true"
        />
        <div
          className="xy-cross-y"
          style={{ bottom: `${y * 100}%` }}
          aria-hidden="true"
        />
        <div
          className="xy-puck"
          style={{ left: `${x * 100}%`, bottom: `${y * 100}%` }}
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
