import { isValidHexColor, normalizePixelMatrix } from '@/lib/pixel-engine/sprite-renderer';

export const MAX_UNDO_HISTORY = 40;

export interface StudioDocument {
  size: 16 | 32;
  pixels: string[];
  past: string[][];
  future: string[][];
}

export interface StrokeOptions {
  mirrorX: boolean;
  mirrorY: boolean;
}

export const RETRO_PALETTE: string[] = [
  '#07080F',
  '#1E293B',
  '#475569',
  '#94A3B8',
  '#F8FAFC',
  '#EF4444',
  '#F97316',
  '#F59E0B',
  '#FACC15',
  '#84CC16',
  '#10B981',
  '#14B8A6',
  '#38BDF8',
  '#3B82F6',
  '#6366F1',
  '#A855F7',
  '#EC4899',
  '#FB7185',
  '#FEF3C7',
  '#92400E',
];

export function createStudioDocument(size: 16 | 32 = 16, initialPixels?: string[]): StudioDocument {
  const pixels = initialPixels
    ? normalizePixelMatrix(initialPixels, size)
    : new Array<string>(size * size).fill('');
  return {
    size,
    pixels,
    past: [],
    future: [],
  };
}

function pushHistory(past: string[][], snapshot: string[]): string[][] {
  const next = [...past, snapshot];
  if (next.length > MAX_UNDO_HISTORY) {
    return next.slice(next.length - MAX_UNDO_HISTORY);
  }
  return next;
}

export function applyStrokePoint(
  doc: StudioDocument,
  x: number,
  y: number,
  color: string,
  options: StrokeOptions,
): StudioDocument {
  if (!isValidHexColor(color)) return doc;
  if (x < 0 || x >= doc.size || y < 0 || y >= doc.size) return doc;

  const targets: [number, number][] = [[x, y]];
  if (options.mirrorX) targets.push([doc.size - 1 - x, y]);
  if (options.mirrorY) targets.push([x, doc.size - 1 - y]);
  if (options.mirrorX && options.mirrorY) targets.push([doc.size - 1 - x, doc.size - 1 - y]);

  let changed = false;
  const nextPixels = [...doc.pixels];
  for (const [tx, ty] of targets) {
    const idx = ty * doc.size + tx;
    if (nextPixels[idx] !== color) {
      nextPixels[idx] = color;
      changed = true;
    }
  }
  if (!changed) return doc;

  return {
    ...doc,
    pixels: nextPixels,
    past: pushHistory(doc.past, doc.pixels),
    future: [],
  };
}

export function floodFillDocument(
  doc: StudioDocument,
  startX: number,
  startY: number,
  fillColor: string,
): StudioDocument {
  if (!isValidHexColor(fillColor)) return doc;
  if (startX < 0 || startX >= doc.size || startY < 0 || startY >= doc.size) return doc;

  const startIdx = startY * doc.size + startX;
  const targetColor = doc.pixels[startIdx];
  if (targetColor === fillColor) return doc;

  const nextPixels = [...doc.pixels];
  const visited = new Uint8Array(doc.size * doc.size);
  const queue: number[] = [startIdx];
  visited[startIdx] = 1;

  while (queue.length > 0) {
    const idx = queue.shift()!;
    nextPixels[idx] = fillColor;
    const cx = idx % doc.size;
    const cy = Math.floor(idx / doc.size);

    const neighbors: [number, number][] = [
      [cx - 1, cy],
      [cx + 1, cy],
      [cx, cy - 1],
      [cx, cy + 1],
    ];
    for (const [nx, ny] of neighbors) {
      if (nx < 0 || nx >= doc.size || ny < 0 || ny >= doc.size) continue;
      const nIdx = ny * doc.size + nx;
      if (!visited[nIdx] && nextPixels[nIdx] === targetColor) {
        visited[nIdx] = 1;
        queue.push(nIdx);
      }
    }
  }

  return {
    ...doc,
    pixels: nextPixels,
    past: pushHistory(doc.past, doc.pixels),
    future: [],
  };
}

export function clearStudioDocument(doc: StudioDocument): StudioDocument {
  if (doc.pixels.every((p) => p === '')) return doc;
  return {
    ...doc,
    pixels: new Array<string>(doc.size * doc.size).fill(''),
    past: pushHistory(doc.past, doc.pixels),
    future: [],
  };
}

export function undoDocument(doc: StudioDocument): StudioDocument {
  if (doc.past.length === 0) return doc;
  const previous = doc.past[doc.past.length - 1];
  return {
    ...doc,
    pixels: previous,
    past: doc.past.slice(0, -1),
    future: [doc.pixels, ...doc.future].slice(0, MAX_UNDO_HISTORY),
  };
}

export function redoDocument(doc: StudioDocument): StudioDocument {
  if (doc.future.length === 0) return doc;
  const next = doc.future[0];
  return {
    ...doc,
    pixels: next,
    past: pushHistory(doc.past, doc.pixels),
    future: doc.future.slice(1),
  };
}

export function exportSpriteToPngDataUrl(pixels: readonly string[], size: number, scale = 16): string | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size * scale;
  canvas.height = size * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const color = pixels[r * size + c];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(c * scale, r * scale, scale, scale);
    }
  }
  return canvas.toDataURL('image/png');
}
