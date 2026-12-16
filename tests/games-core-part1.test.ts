import { describe, expect, it } from 'vitest';
import { createEmptyInput, computeInputSnapshot } from '@/lib/pixel-engine/input-manager';
import { neonSerpentGame } from '@/lib/games/neon-serpent';
import { astroBlasterGame } from '@/lib/games/astro-blaster';
import { blockForgeGame } from '@/lib/games/block-forge';

const idleInput = computeInputSnapshot(createEmptyInput(), createEmptyInput());

describe('First 3 Pixel Games (Neon Serpent DX, Astro Blaster 198X, Block Forge)', () => {
  it('Neon Serpent DX moves, eats food for score/growth, and wraps walls in zen mode', () => {
    let state = neonSerpentGame.createInitialState({ seed: 42, mode: 'normal' });
    expect(state.status).toBe('playing');
    const initialHead = { ...state.segments[0] };
    // Place food directly ahead of the snake head
    state.food = { x: initialHead.x + 1, y: initialHead.y, bonus: false };
    let ate = false;
    for (let i = 0; i < 30; i++) {
      const res = neonSerpentGame.step(state, idleInput, 1 / 60);
      state = res.state;
      if (res.events.includes('coin')) {
        ate = true;
        break;
      }
    }
    expect(ate).toBe(true);
    expect(state.score).toBeGreaterThan(0);
    expect(state.segments.length).toBeGreaterThan(3);

    // Zen mode wraps across right boundary instead of dying
    let zenState = neonSerpentGame.createInitialState({ seed: 42, mode: 'zen' });
    zenState.segments = [
      { x: zenState.cols - 1, y: 5 },
      { x: zenState.cols - 2, y: 5 },
      { x: zenState.cols - 3, y: 5 },
    ];
    zenState.dir = { x: 1, y: 0 };
    zenState.nextDir = { x: 1, y: 0 };
    for (let i = 0; i < 30; i++) {
      zenState = neonSerpentGame.step(zenState, idleInput, 1 / 60).state;
    }
    expect(zenState.status).toBe('playing');
  });

  it('Astro Blaster 198X fires bullets, destroys enemies for score, and accepts custom ship skin', () => {
    const customSkin = new Array<string>(256).fill('#10B981');
    let state = astroBlasterGame.createInitialState({
      seed: 100,
      mode: 'normal',
      customSkinPixels: customSkin,
      customSkinSize: 16,
    });
    expect(state.customSkinPixels?.length).toBe(256);
    expect(state.enemies.length).toBeGreaterThan(0);
    // Align player directly beneath a stationary target enemy to test bullet hit & scoring
    const target = state.enemies[0];
    target.vx = 0;
    target.y = state.playerY - 80;
    state.playerX = target.x;

    const shootInput = computeInputSnapshot(createEmptyInput(), {
      ...createEmptyInput(),
      actionA: true,
    });
    let hitEnemy = false;
    for (let i = 0; i < 90; i++) {
      const res = astroBlasterGame.step(state, i === 0 ? shootInput : idleInput, 1 / 60);
      state = res.state;
      if (res.events.includes('explosion') || res.events.includes('hit')) {
        hitEnemy = true;
        break;
      }
    }
    expect(hitEnemy).toBe(true);
    expect(state.score).toBeGreaterThan(0);
  });

  it('Block Forge supports hard drop, hold piece, and full-row line clearing', () => {
    let state = blockForgeGame.createInitialState({ seed: 77, mode: 'normal' });
    const firstKind = state.active.kind;

    // Hold piece (actionB)
    const holdInput = computeInputSnapshot(createEmptyInput(), {
      ...createEmptyInput(),
      actionB: true,
    });
    state = blockForgeGame.step(state, holdInput, 1 / 60).state;
    expect(state.heldKind).toBe(firstKind);

    // Fill bottom row except 1 column and drop an I-piece or check clearLine behavior directly
    const bottomY = state.rows - 1;
    for (let x = 0; x < state.cols; x++) {
      state.board[bottomY][x] = '#F59E0B';
    }
    // Hard drop current piece (actionA) to trigger lock & line clear sweep
    const dropInput = computeInputSnapshot(createEmptyInput(), {
      ...createEmptyInput(),
      actionA: true,
    });
    const res = blockForgeGame.step(state, dropInput, 1 / 60);
    expect(res.state.linesCleared).toBeGreaterThanOrEqual(1);
    expect(res.state.score).toBeGreaterThan(0);
    expect(res.events).toContain('lineclear');
  });
});
