import { describe, expect, it } from 'vitest';
import { createSeededRng, hashStringToSeed } from '@/lib/pixel-engine/seeded-rng';
import { FixedTimestepStepper } from '@/lib/pixel-engine/game-loop';
import {
  createEmptyInput,
  computeInputSnapshot,
  type RawButtons,
} from '@/lib/pixel-engine/input-manager';
import { isValidHexColor, normalizePixelMatrix } from '@/lib/pixel-engine/sprite-renderer';

describe('Pixel Engine core', () => {
  it('generates identical deterministic sequences for the same seed', () => {
    const rngA = createSeededRng(20261215);
    const rngB = createSeededRng(20261215);
    const seqA = [rngA(), rngA(), rngA(), rngA(), rngA()];
    const seqB = [rngB(), rngB(), rngB(), rngB(), rngB()];
    expect(seqA).toEqual(seqB);
    expect(seqA.every((n) => n >= 0 && n < 1)).toBe(true);
    expect(hashStringToSeed('2026-12-15:neon-serpent')).toBe(
      hashStringToSeed('2026-12-15:neon-serpent'),
    );
  });

  it('clamps huge frame deltas and runs fixed 60Hz ticks safely', () => {
    const stepper = new FixedTimestepStepper(1 / 60, 0.05);
    let ticks = 0;
    // Simulate 5-second tab sleep -> clamped to 0.05s => 3 ticks at 60Hz
    stepper.advance(5.0, () => {
      ticks += 1;
    });
    expect(ticks).toBe(3);
  });

  it('detects edge-triggered justPressed inputs cleanly', () => {
    const prev: RawButtons = createEmptyInput();
    const curr: RawButtons = { ...createEmptyInput(), up: true, actionA: true };
    const snap1 = computeInputSnapshot(prev, curr);
    expect(snap1.held.up).toBe(true);
    expect(snap1.justPressed.up).toBe(true);
    expect(snap1.justPressed.actionA).toBe(true);

    const snap2 = computeInputSnapshot(curr, curr);
    expect(snap2.held.up).toBe(true);
    expect(snap2.justPressed.up).toBe(false);
  });

  it('validates hex colors and normalizes pixel sprite grids safely', () => {
    expect(isValidHexColor('#F59E0B')).toBe(true);
    expect(isValidHexColor('')).toBe(true);
    expect(isValidHexColor('javascript:alert(1)')).toBe(false);
    const grid = normalizePixelMatrix(['#ff0000', 'bad', '#00ff00'], 2);
    expect(grid).toEqual(['#ff0000', '', '#00ff00', '']);
  });
});
