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
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#090C18';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle crisp pixel grid
    ctx.fillStyle = `${accentHex}1A`;
    for (let y = 0; y < canvas.height; y += 16) {
      ctx.fillRect(0, y, canvas.width, 1);
    }
    for (let x = 0; x < canvas.width; x += 16) {
      ctx.fillRect(x, 0, 1, canvas.height);
    }

    const pad = 16;
    drawPixelMatrix(ctx, matrix, size, pad, pad, canvas.width - pad * 2, canvas.height - pad * 2);
  }, [matrix, accentHex, size]);

  return (
    <canvas
      ref={canvasRef}
      width={192}
      height={192}
      role="img"
      aria-label={ariaLabel}
      className={`pv-pixel-canvas block ${className}`}
    />
  );
}
