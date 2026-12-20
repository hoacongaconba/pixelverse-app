'use client';

import { useEffect, useRef } from 'react';
import { drawPixelMatrix } from '@/lib/pixel-engine/sprite-renderer';

interface PixelCoverArtProps {
  matrix: readonly string[];
  accentHex: string;
  size?: number;
  className?: string;
  ariaLabel: string;
}

export function PixelCoverArt({
  matrix,
  accentHex,
  size = 16,
  className = '',
  ariaLabel,
}: PixelCoverArtProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.imageSmoothingEnabled = false;

    // Deep arcade cabinet base
    ctx.fillStyle = '#080B16';
    ctx.fillRect(0, 0, w, h);

    // Subtle tinted ambient radial glow behind the pixel art
    const glow = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.56);
    glow.addColorStop(0, `${accentHex}34`);
    glow.addColorStop(0.6, `${accentHex}10`);
    glow.addColorStop(1, 'rgba(8, 11, 22, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Crisp pixel grid lines
    ctx.fillStyle = `${accentHex}18`;
    for (let y = 0; y < h; y += 16) {
      ctx.fillRect(0, y, w, 1);
    }
    for (let x = 0; x < w; x += 16) {
      ctx.fillRect(x, 0, 1, h);
    }

    // Minimal arcade corner brackets (4px pixel ticks)
    ctx.fillStyle = `${accentHex}88`;
    const m = 8;
    const len = 10;
    const t = 2;
    // Top-left
    ctx.fillRect(m, m, len, t);
    ctx.fillRect(m, m, t, len);
    // Top-right
    ctx.fillRect(w - m - len, m, len, t);
    ctx.fillRect(w - m - t, m, t, len);
    // Bottom-left
    ctx.fillRect(m, h - m - t, len, t);
    ctx.fillRect(m, h - m - len, t, len);
    // Bottom-right
    ctx.fillRect(w - m - len, h - m - t, len, t);
    ctx.fillRect(w - m - t, h - m - len, t, len);

    const pad = 22;
    drawPixelMatrix(ctx, matrix, size, pad, pad, w - pad * 2, h - pad * 2);
  }, [matrix, accentHex, size]);

  return (
    <canvas
      ref={canvasRef}
      width={208}
      height={208}
      role="img"
      aria-label={ariaLabel}
      className={`pv-pixel-canvas block ${className}`}
    />
  );
}
