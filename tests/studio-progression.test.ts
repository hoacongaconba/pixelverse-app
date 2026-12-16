import { describe, expect, it } from 'vitest';
import {
  createStudioDocument,
  applyStrokePoint,
  floodFillDocument,
  undoDocument,
  redoDocument,
  MAX_UNDO_HISTORY,
} from '@/lib/studio/pixel-canvas';
import { ACHIEVEMENTS_CATALOG } from '@/data/achievements-catalog';
import { evaluateUnlockedAchievements, computeGlobalArcadeRp } from '@/lib/progression/achievements';
import { getDailyChallengeInfo, getUtcDateKey } from '@/lib/progression/daily';

describe('Pixel Sprite Studio & Progression', () => {
  it('supports drawing, mirror X/Y, BFS flood fill, and undo/redo capped at 40 steps', () => {
    let doc = createStudioDocument(16);
    expect(doc.pixels.length).toBe(256);

    doc = applyStrokePoint(doc, 0, 0, '#F59E0B', { mirrorX: true, mirrorY: false });
    expect(doc.pixels[0]).toBe('#F59E0B');
    expect(doc.pixels[15]).toBe('#F59E0B');

    // Flood fill empty area
    doc = floodFillDocument(doc, 5, 5, '#10B981');
    expect(doc.pixels[5 * 16 + 5]).toBe('#10B981');
    expect(doc.pixels[0]).toBe('#F59E0B');

    // Undo & redo
    const undone = undoDocument(doc);
    expect(undone.pixels[5 * 16 + 5]).toBe('');
    const redone = redoDocument(undone);
    expect(redone.pixels[5 * 16 + 5]).toBe('#10B981');

    // History cap at MAX_UNDO_HISTORY (40)
    let many = createStudioDocument(16);
    for (let i = 0; i < 55; i++) {
      many = applyStrokePoint(many, i % 16, Math.floor(i / 16) % 16, '#F59E0B', {
        mirrorX: false,
        mirrorY: false,
      });
    }
    expect(many.past.length).toBeLessThanOrEqual(MAX_UNDO_HISTORY);
  });

  it('provides 18 real achievements and computes unlocks + normalized Arcade RP accurately', () => {
    expect(ACHIEVEMENTS_CATALOG).toHaveLength(18);
    const unlocked = evaluateUnlockedAchievements({
      scores: [
        { gameSlug: 'neon-serpent', mode: 'normal', score: 650, level: 4 },
        { gameSlug: 'astro-blaster', mode: 'hard', score: 2500, level: 5 },
        { gameSlug: 'block-forge', mode: 'daily', score: 1800, level: 4 },
      ],
      spriteCount: 2,
    });
    expect(unlocked).toContain('first_run');
    expect(unlocked).toContain('serpent_500');
    expect(unlocked).toContain('astro_boss');
    expect(unlocked).toContain('hard_survivor');
    expect(unlocked).toContain('daily_challenger');
    expect(unlocked).toContain('pixel_artist');

    const rp = computeGlobalArcadeRp(
      [
        { gameSlug: 'neon-serpent', mode: 'normal', score: 1200, level: 5 },
        { gameSlug: 'astro-blaster', mode: 'normal', score: 1500, level: 3 },
      ],
      4,
    );
    // neon-serpent 1200/1200 = 1000 RP, astro-blaster 1500/3000 = 500 RP, 4 achievements = 200 RP -> 1700 RP
    expect(rp).toBe(1700);
  });

  it('computes deterministic UTC daily game & seed with next midnight reset', () => {
    const fixedDate = new Date('2026-12-15T14:20:00Z');
    expect(getUtcDateKey(fixedDate)).toBe('2026-12-15');
    const infoA = getDailyChallengeInfo(fixedDate);
    const infoB = getDailyChallengeInfo(new Date('2026-12-15T23:59:59Z'));
    expect(infoA.dailyKey).toBe('2026-12-15');
    expect(infoA.gameSlug).toBe(infoB.gameSlug);
    expect(infoA.seed).toBe(infoB.seed);
    expect(infoA.resetsAtIso).toBe('2026-12-16T00:00:00.000Z');
  });
});
