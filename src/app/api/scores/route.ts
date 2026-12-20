import { NextResponse } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { getAuthenticatedUser } from '@/lib/server/auth';
import { scoreLimiter, getClientIp } from '@/lib/server/rate-limit';
import { assertSameOrigin, NO_STORE_HEADERS, readJsonWithLimit } from '@/lib/server/security';
import { scoreSubmitSchema } from '@/lib/validation/schemas';
import { validateScoreSubmission } from '@/lib/server/score-validator';
import {
  getGlobalLeaderboard,
  getPerGameLeaderboard,
  syncUserAchievementsFromDb,
} from '@/lib/server/leaderboard';
import { serverCache } from '@/lib/server/cache';
import { ALL_GAME_SLUGS } from '@/lib/games/registry';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const game = searchParams.get('game') || 'global';
  const modeParam = searchParams.get('mode') || 'normal';
  const dailyKey = searchParams.get('dailyKey') || undefined;
  const limitRaw = Number(searchParams.get('limit') || '20');
  const limit = Math.max(1, Math.min(50, Number.isFinite(limitRaw) ? Math.floor(limitRaw) : 20));

  try {
    if (game === 'global') {
      const entries = await getGlobalLeaderboard(limit);
      return NextResponse.json({ game: 'global', mode: 'normal', entries });
    }

    if (!ALL_GAME_SLUGS.includes(game as (typeof ALL_GAME_SLUGS)[number])) {
      return NextResponse.json({ error: 'Tựa game không hợp lệ.' }, { status: 400 });
    }

    const mode = modeParam === 'hard' || modeParam === 'daily' ? modeParam : 'normal';
    const entries = await getPerGameLeaderboard({
      gameSlug: game,
      mode,
      dailyKey,
      limit,
    });
    return NextResponse.json({ game, mode, dailyKey: dailyKey ?? null, entries });
  } catch {
    return NextResponse.json(
      { error: 'Không thể tải bảng xếp hạng lúc này.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}

export async function POST(request: Request) {
  const csrfBlocked = assertSameOrigin(request);
  if (csrfBlocked) return csrfBlocked;

  const rl = scoreLimiter.check(`score:${getClientIp(request)}`);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Gửi điểm quá nhanh. Vui lòng đợi vài giây.' },
      { status: 429, headers: NO_STORE_HEADERS },
    );
  }

  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json(
      { error: 'Vui lòng đăng nhập để lưu điểm lên bảng xếp hạng.' },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  const bodyResult = await readJsonWithLimit(request, 8_192);
  if (!bodyResult.ok) return bodyResult.response;
  const raw = bodyResult.data;

  const parsed = scoreSubmitSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Dữ liệu điểm số không hợp lệ.' }, { status: 400 });
  }

  const sanity = validateScoreSubmission(parsed.data);
  if (!sanity.valid) {
    return NextResponse.json({ error: sanity.reason || 'Điểm số bị từ chối.' }, { status: 400 });
  }

  let record;
  if (parsed.data.clientRefId) {
    record = await prisma.scoreRecord.upsert({
      where: {
        userId_clientRefId: { userId: user.id, clientRefId: parsed.data.clientRefId },
      },
      update: {},
      create: {
        userId: user.id,
        gameSlug: parsed.data.gameSlug,
        mode: parsed.data.mode,
        score: parsed.data.score,
        level: parsed.data.level,
        durationSec: parsed.data.durationSec,
        dailyKey: parsed.data.mode === 'daily' ? parsed.data.dailyKey ?? null : null,
        clientRefId: parsed.data.clientRefId,
      },
    });
  } else {
    record = await prisma.scoreRecord.create({
      data: {
        userId: user.id,
        gameSlug: parsed.data.gameSlug,
        mode: parsed.data.mode,
        score: parsed.data.score,
        level: parsed.data.level,
        durationSec: parsed.data.durationSec,
        dailyKey: parsed.data.mode === 'daily' ? parsed.data.dailyKey ?? null : null,
      },
    });
  }

  const newAchievements = await syncUserAchievementsFromDb(user.id);
  serverCache.invalidatePrefix('lb:');

  return NextResponse.json({ record, newAchievements }, { status: 201 });
}
