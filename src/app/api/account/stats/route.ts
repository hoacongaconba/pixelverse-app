import { NextResponse } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { getAuthenticatedUser } from '@/lib/server/auth';
import { NO_STORE_HEADERS } from '@/lib/server/security';
import { computeGlobalArcadeRp } from '@/lib/progression/achievements';
import { ALL_GAME_SLUGS } from '@/lib/games/registry';

export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: 'Vui lòng đăng nhập.' }, { status: 401, headers: NO_STORE_HEADERS });
  }

  const [scores, achievements, sprites, preference] = await Promise.all([
    prisma.scoreRecord.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),
    prisma.achievementUnlock.findMany({
      where: { userId: user.id },
      orderBy: { unlockedAt: 'desc' },
    }),
    prisma.pixelSprite.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 40,
    }),
    prisma.userPreference.findUnique({ where: { userId: user.id } }),
  ]);

  const bestByGame: Record<string, number> = {};
  for (const slug of ALL_GAME_SLUGS) {
    bestByGame[slug] = scores
      .filter((s) => s.gameSlug === slug)
      .reduce((m, s) => Math.max(m, s.score), 0);
  }

  const arcadeRp = computeGlobalArcadeRp(scores, achievements.length);

  // Resolve equipped sprite pixels gracefully (returns null if deleted or made private by another author)
  const equippedIds = [
    preference?.activeAvatarSpriteId,
    preference?.activeShipSpriteId,
    preference?.activeHeroSpriteId,
  ].filter((id): id is string => Boolean(id));

  const equippedRows =
    equippedIds.length > 0
      ? await prisma.pixelSprite.findMany({
          where: {
            id: { in: equippedIds },
            OR: [{ userId: user.id }, { isPublic: true }],
          },
        })
      : [];

  const equippedMap = new Map(
    equippedRows.map((s) => [s.id, { id: s.id, size: s.size, pixels: JSON.parse(s.pixelsJson) as string[] }]),
  );

  return NextResponse.json({
    summary: {
      totalRuns: scores.length,
      arcadeRp,
      achievementsCount: achievements.length,
      spritesCount: sprites.length,
    },
    bestByGame,
    recentScores: scores.slice(0, 20).map((s) => ({
      id: s.id,
      gameSlug: s.gameSlug,
      mode: s.mode,
      score: s.score,
      level: s.level,
      durationSec: s.durationSec,
      createdAt: s.createdAt.toISOString(),
    })),
    achievements: achievements.map((a) => ({
      code: a.achievementCode,
      unlockedAt: a.unlockedAt.toISOString(),
    })),
    sprites: sprites.map((s) => ({
      id: s.id,
      title: s.title,
      size: s.size,
      pixels: JSON.parse(s.pixelsJson) as string[],
      category: s.category,
      isPublic: s.isPublic,
    })),
    preference,
    equipped: {
      avatar: preference?.activeAvatarSpriteId
        ? equippedMap.get(preference.activeAvatarSpriteId) ?? null
        : null,
      ship: preference?.activeShipSpriteId
        ? equippedMap.get(preference.activeShipSpriteId) ?? null
        : null,
      hero: preference?.activeHeroSpriteId
        ? equippedMap.get(preference.activeHeroSpriteId) ?? null
        : null,
    },
  }, { headers: NO_STORE_HEADERS });
}
