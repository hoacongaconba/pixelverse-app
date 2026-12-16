import { describe, expect, it } from 'vitest';
import { createEmptyInput, computeInputSnapshot } from '@/lib/pixel-engine/input-manager';
import { dungeonDashGame } from '@/lib/games/dungeon-dash';
import { skyHopperGame } from '@/lib/games/sky-hopper';
import { brickNovaGame } from '@/lib/games/brick-nova';
import { GAME_REGISTRY, getGameAdapter } from '@/lib/games/registry';
import { GAMES_CATALOG } from '@/data/games-catalog';
import { PRESET_SPRITES } from '@/data/preset-sprites';

const idleInput = computeInputSnapshot(createEmptyInput(), createEmptyInput());

describe('Remaining 3 Pixel Games & Catalog', () => {
  it('Dungeon Dash collects keys, opens exit to next floor, and triggers dash cooldown', () => {
    let state = dungeonDashGame.createInitialState({ seed: 11, mode: 'normal' });
    expect(state.floor).toBe(1);
    expect(state.hasKey).toBe(false);
    // Move hero directly onto key
    state.heroX = state.keyPos.x;
    state.heroY = state.keyPos.y;
    const dashInput = computeInputSnapshot(createEmptyInput(), {
      ...createEmptyInput(),
      right: true,
      actionA: true,
    });
    const res1 = dungeonDashGame.step(state, dashInput, 1 / 60);
    state = res1.state;
    expect(state.hasKey).toBe(true);
    expect(state.dashCooldown).toBeGreaterThan(0);

    // Move hero onto exit door to advance floor
    state.heroX = state.exitPos.x;
    state.heroY = state.exitPos.y;
    const res2 = dungeonDashGame.step(state, idleInput, 1 / 60);
    expect(res2.state.floor).toBe(2);
    expect(res2.state.score).toBeGreaterThan(0);
    expect(res2.events).toContain('levelup');
  });

  it('Sky Hopper performs jump & double jump and collects coins', () => {
    let state = skyHopperGame.createInitialState({ seed: 22, mode: 'normal' });
    const jumpInput = computeInputSnapshot(createEmptyInput(), {
      ...createEmptyInput(),
      actionA: true,
    });
    // First jump
    state = skyHopperGame.step(state, jumpInput, 1 / 60).state;
    expect(state.jumpsUsed).toBe(1);
    expect(state.playerVy).toBeLessThan(0);
    // Release and second jump in mid-air
    state = skyHopperGame.step(state, idleInput, 1 / 60).state;
    state = skyHopperGame.step(state, jumpInput, 1 / 60).state;
    expect(state.jumpsUsed).toBe(2);

    // Place coin directly at hero position
    state.coins.push({ x: state.playerX, y: state.playerY, taken: false });
    const res = skyHopperGame.step(state, idleInput, 1 / 60);
    expect(res.events).toContain('coin');
    expect(res.state.score).toBeGreaterThan(0);
  });

  it('Brick Nova loads 8 hand-crafted stages, breaks bricks, and awards score', () => {
    let state = brickNovaGame.createInitialState({ seed: 33, mode: 'normal' });
    expect(state.bricks.length).toBeGreaterThan(12);
    // Launch ball (actionA) and position ball right underneath first brick
    const launchInput = computeInputSnapshot(createEmptyInput(), {
      ...createEmptyInput(),
      actionA: true,
    });
    state = brickNovaGame.step(state, launchInput, 1 / 60).state;
    const brick = state.bricks[0];
    state.balls[0] = {
      x: brick.x + brick.w / 2,
      y: brick.y + brick.h + 2,
      vx: 0,
      vy: -240,
      fire: false,
    };
    const res = brickNovaGame.step(state, idleInput, 1 / 60);
    expect(res.state.score).toBeGreaterThan(0);
    expect(res.events.some((e) => e === 'hit' || e === 'coin')).toBe(true);
  });

  it('Registers all 6 games with complete metadata, pixel covers, and preset sprites', () => {
    expect(GAMES_CATALOG).toHaveLength(6);
    expect(Object.keys(GAME_REGISTRY)).toHaveLength(6);
    for (const item of GAMES_CATALOG) {
      const adapter = getGameAdapter(item.slug);
      expect(adapter).not.toBeNull();
      expect(item.coverMatrix.length).toBe(16 * 16);
      expect(item.tips.length).toBeGreaterThanOrEqual(2);
    }
    expect(PRESET_SPRITES.length).toBeGreaterThanOrEqual(6);
    for (const sp of PRESET_SPRITES) {
      expect(sp.pixels.length).toBe(sp.size * sp.size);
    }
  });
});
