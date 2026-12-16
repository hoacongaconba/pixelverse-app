import { describe, expect, it } from 'vitest';
import { prisma } from '@/lib/server/prisma';
import { ensureDemoUser } from '@/lib/server/demo';
import { getPerGameLeaderboard, getGlobalLeaderboard } from '@/lib/server/leaderboard';
import { POST as coachPost } from '@/app/api/ai/coach/route';
import { GET as dailyGet } from '@/app/api/daily/route';
import { GET as scoresGet } from '@/app/api/scores/route';

describe('API Routes & DB Integration', () => {
  it('seeds demo user idempotently and populates per-game (1 best per user) & global leaderboards', async () => {
    const demo = await ensureDemoUser();
    expect(demo.email).toBe('demo@pixelverse.local');
    expect(demo.isDemo).toBe(true);

    // Insert a second lower score for the same user to verify 1-best-per-user dedup
    await prisma.scoreRecord.upsert({
      where: { userId_clientRefId: { userId: demo.id, clientRefId: 'test-lower-serpent' } },
      update: {},
      create: {
        userId: demo.id,
        gameSlug: 'neon-serpent',
        mode: 'normal',
        score: 120,
        level: 1,
        durationSec: 20,
        clientRefId: 'test-lower-serpent',
      },
    });

    const serpentBoard = await getPerGameLeaderboard({
      gameSlug: 'neon-serpent',
      mode: 'normal',
      limit: 20,
    });
    const demoEntries = serpentBoard.filter((e) => e.userId === demo.id);
    expect(demoEntries).toHaveLength(1);
    expect(demoEntries[0].score).toBeGreaterThanOrEqual(640);

    const globalBoard = await getGlobalLeaderboard(10);
    expect(globalBoard.length).toBeGreaterThanOrEqual(1);
    expect(globalBoard[0].score).toBeGreaterThan(0);

    const scoresRes = await scoresGet(new Request('http://localhost:3000/api/scores?game=global&limit=10'));
    expect(scoresRes.status).toBe(200);
    const dailyRes = await dailyGet();
    expect(dailyRes.status).toBe(200);
  });

  it('POST /api/ai/coach rejects empty and oversized (>400 chars) payloads with 400 and answers valid queries', async () => {
    const emptyRes = await coachPost(
      new Request('http://localhost:3000/api/ai/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: '   ' }),
      }),
    );
    expect(emptyRes.status).toBe(400);

    const longRes = await coachPost(
      new Request('http://localhost:3000/api/ai/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'a'.repeat(405) }),
      }),
    );
    expect(longRes.status).toBe(400);

    const okRes = await coachPost(
      new Request('http://localhost:3000/api/ai/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'Mẹo chơi Block Forge đạt điểm cao?', activeGameSlug: 'block-forge' }),
      }),
    );
    expect(okRes.status).toBe(200);
    const body = (await okRes.json()) as { reply: string; mode: string };
    expect(body.reply).toContain('Block Forge');
    expect(body.mode).toBe('grounded');
  });
});
