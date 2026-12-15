const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export function isValidHexColor(color: string): boolean {
  return color === '' || HEX_COLOR_RE.test(color);
}

export function normalizePixelMatrix(pixels: readonly string[], size: number): string[] {
  const total = size * size;
  const out = new Array<string>(total).fill('');
  const limit = Math.min(total, pixels.length);
  for (let i = 0; i < limit; i++) {
    const val = pixels[i];
    out[i] = typeof val === 'string' && HEX_COLOR_RE.test(val) ? val : '';
  }
  return out;
}

export function drawPixelMatrix(
  ctx: CanvasRenderingContext2D,
  pixels: readonly string[],
  size: number,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  if (size <= 0 || pixels.length < size * size) return;
  const cellW = width / size;
  const cellH = height / size;
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const color = pixels[row * size + col];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(
        Math.floor(x + col * cellW),
        Math.floor(y + row * cellH),
        Math.ceil(cellW),
        Math.ceil(cellH),
      );
    }
  }
}
