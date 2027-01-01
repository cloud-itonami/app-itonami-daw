import { useEffect, useRef } from "react";

interface WaveformCanvasProps {
  readonly peaks: readonly number[];
  readonly progress01: number;
  readonly playing: boolean;
  readonly accent?: string;
}

export function WaveformCanvas({
  peaks,
  progress01,
  playing,
  accent = "#34d399",
}: WaveformCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.clientWidth || 320;
    const height = canvas.clientHeight || 44;
    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const bars = peaks.length > 0 ? peaks : new Array<number>(96).fill(0.08);
    const step = width / bars.length;
    const barW = Math.max(1.5, step - 1);
    const midY = height / 2;

    for (let i = 0; i < bars.length; i++) {
      const p = Math.max(0.05, Math.min(1, bars[i]));
      const h = p * (height - 6);
      const x = i * step;
      const frac = i / bars.length;
      if (peaks.length === 0) {
        ctx.fillStyle = "rgba(100, 116, 139, 0.28)";
      } else if (playing && frac <= progress01) {
        ctx.fillStyle = accent;
      } else {
        ctx.fillStyle = "rgba(52, 211, 153, 0.45)";
      }
      ctx.fillRect(x, midY - h / 2, barW, h);
    }

    if (peaks.length > 0) {
      const px = Math.max(0, Math.min(width - 1, progress01 * width));
      ctx.fillStyle = playing ? "#f8fafc" : "rgba(248, 250, 252, 0.35)";
      ctx.fillRect(px, 0, 1.5, height);
    }
  }, [peaks, progress01, playing, accent]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: "100%", height: "44px", display: "block" }}
      aria-label="Deck B waveform preview"
    />
  );
}
