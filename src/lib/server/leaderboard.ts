import { prisma } from './prisma';
import { computeGlobalArcadeRp, evaluateUnlockedAchievements } from '@/lib/progression/achievements';
import { serverCache } from './cache';

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  username: string;
  displayName: string;
  score: number;
  level: number;
  gameSlug: string;
  mode: string;
  createdAt: string;
}

export async function getPerGameLeaderboard(params: {
  gameSlug: string;
  mode: 'normal' | 'hard' | 'daily';
  dailyKey?: string;
  limit: number;
}): Promise<LeaderboardEntry[]> {
  const cacheKey = `lb:${params.gameSlug}:${params.mode}:${params.dailyKey ?? ''}:${params.limit}`;
  return serverCache.getOrFetch(cacheKey, 15_000, async () => {
    const rows = await prisma.scoreRecord.findMany({
      where: {
        gameSlug: params.gameSlug,
        mode: params.mode,
        ...(params.mode === 'daily' && params.dailyKey ? { dailyKey: params.dailyKey } : {}),
      },
      orderBy: [{ score: 'desc' }, { createdAt: 'asc' }],
      take: 300,
      include: {
        user: { select: { id: true, username: true, displayName: true } },
      },
    });

    // Deduplicate: keep only 1 best run per user
    const bestByUser = new Map<string, (typeof rows)[number]>();
    for (const row of rows) {
      if (!bestByUser.has(row.userId)) {
        bestByUser.set(row.userId, row);
      }
      if (bestByUser.size >= params.limit) break;
    }

    return Array.from(bestByUser.values()).map((row, idx) => ({
      rank: idx + 1,
      userId: row.userId,
      username: row.user.username,
      displayName: row.user.displayName,
      score: row.score,
      level: row.level,
      gameSlug: row.gameSlug,
      mode: row.mode,
      createdAt: row.createdAt.toISOString(),
    }));
  });
}

export async function getGlobalLeaderboard(limit: number): Promise<LeaderboardEntry[]> {
  const cacheKey = `lb:global:${limit}`;
  return serverCache.getOrFetch(cacheKey, 20_000, async () => {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        username: true,
        displayName: true,
        createdAt: true,
        scores: {
          select: { gameSlug: true, mode: true, score: true, level: true },
        },
        _count: { select: { achievements: true } },
      },
    });

    const ranked = users
      .map((u) => {
        const rp = computeGlobalArcadeRp(u.scores, u._count.achievements);
        return {
          userId: u.id,
          username: u.username,
          displayName: u.displayName,
          score: rp,
          level: u._count.achievements,
          gameSlug: 'global',
          mode: 'normal',
          createdAt: u.createdAt.toISOString(),
        };
      })
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);

    return ranked.map((entry, idx) => ({ rank: idx + 1, ...entry }));
  });
}

export async function syncUserAchievementsFromDb(userId: string): Promise<string[]> {
  const [scores, spriteCount, existing] = await Promise.all([
    prisma.scoreRecord.findMany({
      where: { userId },
      select: { gameSlug: true, mode: true, score: true, level: true },
    }),
    prisma.pixelSprite.count({ where: { userId } }),
    prisma.achievementUnlock.findMany({
      where: { userId },
      select: { achievementCode: true },
    }),
  ]);

  const existingSet = new Set(existing.map((e) => e.achievementCode));
  const qualified = evaluateUnlockedAchievements({ scores, spriteCount });
  const newlyUnlocked = qualified.filter((code) => !existingSet.has(code));

  await Promise.all(
    newlyUnlocked.map((code) =>
      prisma.achievementUnlock
        .create({ data: { userId, achievementCode: code } })
        .catch(() => {}),
    ),
  );

  return newlyUnlocked;
}
