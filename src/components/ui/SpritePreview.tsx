'use client';

import { useEffect, useRef } from 'react';
import { drawPixelMatrix } from '@/lib/pixel-engine/sprite-renderer';

interface SpritePreviewProps {
  pixels: readonly string[];
  size: number;
  displaySize?: number;
  className?: string;
  label?: string;
}

export function SpritePreview({
  pixels,
  size,
  displaySize = 48,
  className = '',
  label = 'Pixel sprite',
}: SpritePreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = false;
    drawPixelMatrix(ctx, pixels, size, 0, 0, canvas.width, canvas.height);
  }, [pixels, size]);

  return (
    <canvas
      ref={canvasRef}
      width={size * 4}
      height={size * 4}
      style={{ width: displaySize, height: displaySize }}
      role="img"
      aria-label={label}
      className={`pv-pixel-canvas shrink-0 ${className}`}
    />
  );
}
