import { useEffect, useRef } from "react";

export interface WaveformSceneSpan {
  readonly start01: number;
  readonly end01: number;
  readonly color: string;
}

interface WaveformCanvasProps {
  readonly peaks: readonly number[];
  readonly progress01: number;
  readonly playing: boolean;
  readonly accent?: string;
  readonly height?: number;
  readonly spans?: readonly WaveformSceneSpan[];
  readonly label?: string;
  readonly onSeek?: (progress01: number) => void;
}

export function WaveformCanvas({
  peaks,
  progress01,
  playing,
  accent = "#34d399",
  height = 56,
  spans,
  label = "Track waveform",
  onSeek,
}: WaveformCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(120, canvas.clientWidth || 320);
    const h = height;
    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, h);

    if (spans && spans.length > 0) {
      for (const sp of spans) {
        ctx.fillStyle = sp.color;
        ctx.globalAlpha = 0.14;
        ctx.fillRect(sp.start01 * width, 0, Math.max(1, (sp.end01 - sp.start01) * width - 1), h);
      }
      ctx.globalAlpha = 1;
    }

    const bars = peaks.length > 0 ? peaks : new Array<number>(96).fill(0.08);
    const step = width / bars.length;
    const barW = Math.max(1.5, step - 1);
    const midY = h / 2;

    for (let i = 0; i < bars.length; i++) {
      const p = Math.max(0.06, Math.min(1, bars[i]));
      const barH = p * (h - 10);
      const x = i * step;
      const frac = i / bars.length;
      if (peaks.length === 0) {
        ctx.fillStyle = "rgba(132, 150, 173, 0.28)";
      } else if (frac <= progress01 && (playing || progress01 > 0)) {
        ctx.fillStyle = accent;
      } else {
        ctx.fillStyle = `${accent}66`;
      }
      ctx.fillRect(x, midY - barH / 2, barW, barH);
    }

    if (peaks.length > 0) {
      const px = Math.max(0, Math.min(width - 2, progress01 * width));
      ctx.fillStyle = playing ? "#f8fafc" : "rgba(248, 250, 252, 0.5)";
      ctx.fillRect(px, 0, 2, h);
    }
  }, [peaks, progress01, playing, accent, height, spans]);

  const handleSeek = (clientX: number) => {
    if (!onSeek || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const frac = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    onSeek(frac);
  };

  return (
    <canvas
      ref={canvasRef}
      style={{
        width: "100%",
        height: `${height}px`,
        display: "block",
        cursor: onSeek ? "pointer" : "default",
        touchAction: onSeek ? "pan-y" : "auto",
      }}
      role={onSeek ? "slider" : "img"}
      aria-label={label}
      aria-valuemin={onSeek ? 0 : undefined}
      aria-valuemax={onSeek ? 100 : undefined}
      aria-valuenow={onSeek ? Math.round(progress01 * 100) : undefined}
      tabIndex={onSeek ? 0 : undefined}
      onClick={(e) => handleSeek(e.clientX)}
      onKeyDown={
        onSeek
          ? (e) => {
              if (e.key === "ArrowLeft") onSeek(Math.max(0, progress01 - 0.05));
              else if (e.key === "ArrowRight") onSeek(Math.min(1, progress01 + 0.05));
            }
          : undefined
      }
    />
  );
}
