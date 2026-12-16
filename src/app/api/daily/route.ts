import { NextResponse } from 'next/server';
import { getDailyChallengeInfo } from '@/lib/progression/daily';
import { getPerGameLeaderboard } from '@/lib/server/leaderboard';
import { getGameCatalogItem } from '@/data/games-catalog';

export const dynamic = 'force-dynamic';

export async function GET() {
  const daily = getDailyChallengeInfo();
  const game = getGameCatalogItem(daily.gameSlug);
  let leaderboard: Awaited<ReturnType<typeof getPerGameLeaderboard>> = [];
  try {
    leaderboard = await getPerGameLeaderboard({
      gameSlug: daily.gameSlug,
      mode: 'daily',
      dailyKey: daily.dailyKey,
      limit: 20,
    });
  } catch {
    leaderboard = [];
  }

  return NextResponse.json({
    ...daily,
    gameTitle: game?.title ?? daily.gameSlug,
    leaderboard,
  });
}
