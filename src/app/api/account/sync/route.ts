import { NextResponse } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { getAuthenticatedUser } from '@/lib/server/auth';
import { accountLimiter, getClientIp } from '@/lib/server/rate-limit';
import { assertSameOrigin, NO_STORE_HEADERS, readJsonWithLimit } from '@/lib/server/security';
import { syncPayloadSchema } from '@/lib/validation/schemas';
import { validateScoreSubmission } from '@/lib/server/score-validator';
import { getUtcDateKey } from '@/lib/progression/daily';
import { syncUserAchievementsFromDb } from '@/lib/server/leaderboard';
import { serverCache } from '@/lib/server/cache';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const csrfBlocked = assertSameOrigin(request);
  if (csrfBlocked) return csrfBlocked;

  const rl = accountLimiter.check(`sync:${getClientIp(request)}`);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Đồng bộ quá nhanh.' }, { status: 429, headers: NO_STORE_HEADERS });
  }

  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: 'Vui lòng đăng nhập để đồng bộ.' }, { status: 401, headers: NO_STORE_HEADERS });
  }
  if (user.isDemo) {
    return NextResponse.json(
      { error: 'Tài khoản Demo dùng chung không cho phép đồng bộ dữ liệu khách.' },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  const bodyResult = await readJsonWithLimit(request, 262_144);
  if (!bodyResult.ok) return bodyResult.response;
  const raw = bodyResult.data;

  const parsed = syncPayloadSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Định dạng gói đồng bộ không hợp lệ.' }, { status: 400 });
  }

  const today = getUtcDateKey();
  let syncedScores = 0;
  let downgradedDailyScores = 0;
  let skippedInvalidScores = 0;

  for (const item of parsed.data.scores) {
    let mode = item.mode;
    let dailyKey = item.dailyKey;
    if (mode === 'daily' && dailyKey !== today) {
      // Downgrade expired offline daily score to normal so historical daily boards stay untampered
      mode = 'normal';
      dailyKey = undefined;
      downgradedDailyScores += 1;
    }

    const check = validateScoreSubmission({
      gameSlug: item.gameSlug,
      mode,
      score: item.score,
      level: item.level,
      durationSec: item.durationSec,
      dailyKey,
    });
    if (!check.valid) {
      skippedInvalidScores += 1;
      continue;
    }

    const refId = item.clientRefId ?? `sync-${item.gameSlug}-${item.score}-${item.durationSec}`;
    await prisma.scoreRecord.upsert({
      where: { userId_clientRefId: { userId: user.id, clientRefId: refId } },
      update: {},
      create: {
        userId: user.id,
        gameSlug: item.gameSlug,
        mode,
        score: item.score,
        level: item.level,
        durationSec: item.durationSec,
        dailyKey: mode === 'daily' ? dailyKey ?? null : null,
        clientRefId: refId,
      },
    });
    syncedScores += 1;
  }

  let syncedSprites = 0;
  for (const sp of parsed.data.sprites) {
    const refId = sp.clientRefId ?? `sync-sprite-${sp.title}-${sp.size}`;
    await prisma.pixelSprite.upsert({
      where: { userId_clientRefId: { userId: user.id, clientRefId: refId } },
      update: {},
      create: {
        userId: user.id,
        title: sp.title,
        size: sp.size,
        pixelsJson: JSON.stringify(sp.pixels),
        category: sp.category,
        isPublic: sp.isPublic,
        clientRefId: refId,
      },
    });
    syncedSprites += 1;
  }

  // Strictly re-derive achievements server-side from validated DB records
  const newAchievements = await syncUserAchievementsFromDb(user.id);
  serverCache.invalidatePrefix('lb:');

  return NextResponse.json({
    syncedScores,
    downgradedDailyScores,
    skippedInvalidScores,
    syncedSprites,
    newAchievements,
  });
}
