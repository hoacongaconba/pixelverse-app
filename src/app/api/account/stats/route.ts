import { NextResponse } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { getAuthenticatedUser, resolveEquippedSprites } from '@/lib/server/auth';
import { NO_STORE_HEADERS } from '@/lib/server/security';
import { computeGlobalArcadeRp } from '@/lib/progression/achievements';
import { ALL_GAME_SLUGS } from '@/lib/games/registry';

export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: 'Vui lòng đăng nhập.' }, { status: 401, headers: NO_STORE_HEADERS });
  }

  const [scores, achievements, sprites, equipped] = await Promise.all([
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
    resolveEquippedSprites(user.id, user.preference),
  ]);

  const bestByGame: Record<string, number> = Object.fromEntries(
    ALL_GAME_SLUGS.map((slug) => [slug, 0]),
  );
  for (const s of scores) {
    if (s.score > (bestByGame[s.gameSlug] ?? 0)) {
      bestByGame[s.gameSlug] = s.score;
    }
  }

  const arcadeRp = computeGlobalArcadeRp(scores, achievements.length);

  return NextResponse.json(
    {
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
      preference: user.preference ?? null,
      equipped,
    },
    { headers: NO_STORE_HEADERS },
  );
}
