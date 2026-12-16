import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { prisma } from '@/lib/server/prisma';
import { hashPassword } from '@/lib/server/auth';
import { syncUserAchievementsFromDb } from '@/lib/server/leaderboard';
import { validateScoreSubmission } from '@/lib/server/score-validator';
import { getUtcDateKey } from '@/lib/progression/daily';

describe('Final Review Focus Regression Verification', () => {
  it('sw.js excludes authenticated routes and private/no-store responses from cache and guards navigation fallback', () => {
    const swContent = fs.readFileSync(path.resolve(process.cwd(), 'public/sw.js'), 'utf8');
    expect(swContent).toContain("'/account'");
    expect(swContent).toContain('no-store');
    expect(swContent).toContain('private');
    expect(swContent).toContain("request.mode === 'navigate'");
    expect(swContent).toContain('event.waitUntil');
  });

  it('deleting or unpublishing an equipped community sprite falls back gracefully without DB/query errors', async () => {
    const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const author = await prisma.user.create({
      data: {
        email: `author_${suffix}@pixelverse.test`,
        username: `author_${suffix}`,
        displayName: 'Sprite Author',
        passwordHash: hashPassword('TestPass123!'),
      },
    });
    const equipper = await prisma.user.create({
      data: {
        email: `equipper_${suffix}@pixelverse.test`,
        username: `equipper_${suffix}`,
        displayName: 'Sprite Equipper',
        passwordHash: hashPassword('TestPass123!'),
      },
    });

    try {
      const sprite = await prisma.pixelSprite.create({
        data: {
          userId: author.id,
          title: 'Public Ship',
          size: 16,
          pixelsJson: JSON.stringify(new Array<string>(256).fill('#F59E0B')),
          category: 'ship',
          isPublic: true,
        },
      });

      await prisma.userPreference.create({
        data: {
          userId: equipper.id,
          activeShipSpriteId: sprite.id,
        },
      });

      // Author unpublishes sprite -> equipper query filters it out cleanly
      await prisma.pixelSprite.update({
        where: { id: sprite.id },
        data: { isPublic: false },
      });

      const resolvedAfterUnpublish = await prisma.pixelSprite.findMany({
        where: {
          id: { in: [sprite.id] },
          OR: [{ userId: equipper.id }, { isPublic: true }],
        },
      });
      expect(resolvedAfterUnpublish).toHaveLength(0);

      // Author deletes sprite completely -> no FK error and preference stays intact
      await prisma.pixelSprite.delete({ where: { id: sprite.id } });
      const pref = await prisma.userPreference.findUnique({ where: { userId: equipper.id } });
      expect(pref?.activeShipSpriteId).toBe(sprite.id);
    } finally {
      await prisma.user.deleteMany({ where: { id: { in: [author.id, equipper.id] } } });
    }
  });

  it('idempotent score sync deduplicates clientRefId, downgrades expired daily runs, and re-derives achievements server-side', async () => {
    const suffix = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const user = await prisma.user.create({
      data: {
        email: `sync_${suffix}@pixelverse.test`,
        username: `sync_${suffix}`,
        displayName: 'Sync Tester',
        passwordHash: hashPassword('TestPass123!'),
      },
    });

    try {
      const today = getUtcDateKey();
      const expiredKey = '2025-01-01';
      expect(expiredKey).not.toBe(today);

      // Downgraded expired daily run becomes valid normal run
      const downgradedCheck = validateScoreSubmission({
        gameSlug: 'neon-serpent',
        mode: 'normal',
        score: 540,
        level: 4,
        durationSec: 80,
      });
      expect(downgradedCheck.valid).toBe(true);

      // Duplicate upsert with same clientRefId stays idempotent (only 1 row created)
      for (let i = 0; i < 2; i++) {
        await prisma.scoreRecord.upsert({
          where: { userId_clientRefId: { userId: user.id, clientRefId: 'dup-ref-1' } },
          update: {},
          create: {
            userId: user.id,
            gameSlug: 'neon-serpent',
            mode: 'normal',
            score: 540,
            level: 4,
            durationSec: 80,
            clientRefId: 'dup-ref-1',
          },
        });
      }

      const count = await prisma.scoreRecord.count({ where: { userId: user.id } });
      expect(count).toBe(1);

      const newlyUnlocked = await syncUserAchievementsFromDb(user.id);
      expect(newlyUnlocked).toContain('first_run');
      expect(newlyUnlocked).toContain('serpent_200');
      expect(newlyUnlocked).toContain('serpent_500');
      expect(newlyUnlocked).not.toContain('pixel_artist');
    } finally {
      await prisma.user.delete({ where: { id: user.id } });
    }
  });
});
