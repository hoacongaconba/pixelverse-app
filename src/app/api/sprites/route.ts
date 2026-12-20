import { NextResponse } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { getAuthenticatedUser } from '@/lib/server/auth';
import { spriteLimiter, getClientIp } from '@/lib/server/rate-limit';
import { assertSameOrigin, NO_STORE_HEADERS, readJsonWithLimit } from '@/lib/server/security';
import { createSpriteSchema } from '@/lib/validation/schemas';
import { syncUserAchievementsFromDb } from '@/lib/server/leaderboard';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const scope = searchParams.get('scope') || 'community';
  const category = searchParams.get('category') || 'all';
  const user = await getAuthenticatedUser();

  const categoryFilter =
    category === 'avatar' || category === 'ship' || category === 'hero' || category === 'art'
      ? { category }
      : {};

  if (scope === 'mine') {
    if (!user) {
      return NextResponse.json({ sprites: [] });
    }
    const sprites = await prisma.pixelSprite.findMany({
      where: { userId: user.id, ...categoryFilter },
      orderBy: { createdAt: 'desc' },
      take: 60,
      include: { user: { select: { username: true, displayName: true } } },
    });
    return NextResponse.json({
      sprites: sprites.map((s) => ({
        id: s.id,
        userId: s.userId,
        title: s.title,
        size: s.size,
        pixels: JSON.parse(s.pixelsJson) as string[],
        category: s.category,
        isPublic: s.isPublic,
        authorName: s.user.displayName,
        createdAt: s.createdAt.toISOString(),
      })),
    });
  }

  const sprites = await prisma.pixelSprite.findMany({
    where: { isPublic: true, ...categoryFilter },
    orderBy: { createdAt: 'desc' },
    take: 48,
    include: { user: { select: { username: true, displayName: true } } },
  });

  return NextResponse.json({
    sprites: sprites.map((s) => ({
      id: s.id,
      userId: s.userId,
      title: s.title,
      size: s.size,
      pixels: JSON.parse(s.pixelsJson) as string[],
      category: s.category,
      isPublic: s.isPublic,
      authorName: s.user.displayName,
      createdAt: s.createdAt.toISOString(),
    })),
  });
}

export async function POST(request: Request) {
  const csrfBlocked = assertSameOrigin(request);
  if (csrfBlocked) return csrfBlocked;

  const rl = spriteLimiter.check(`sprite:${getClientIp(request)}`);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Lưu quá nhanh. Vui lòng thử lại sau.' },
      { status: 429, headers: NO_STORE_HEADERS },
    );
  }

  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json(
      { error: 'Vui lòng đăng nhập để lưu Sprite lên Cloud.' },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  const bodyResult = await readJsonWithLimit(request, 65_536);
  if (!bodyResult.ok) return bodyResult.response;
  const raw = bodyResult.data;

  const parsed = createSpriteSchema.safeParse(raw);
  if (!parsed.success) {
    const firstErr = Object.values(parsed.error.flatten().fieldErrors).flat()[0];
    return NextResponse.json({ error: firstErr || 'Dữ liệu Sprite không hợp lệ.' }, { status: 400 });
  }

  const created = parsed.data.clientRefId
    ? await prisma.pixelSprite.upsert({
        where: {
          userId_clientRefId: { userId: user.id, clientRefId: parsed.data.clientRefId },
        },
        update: {
          title: parsed.data.title,
          pixelsJson: JSON.stringify(parsed.data.pixels),
          category: parsed.data.category,
          isPublic: parsed.data.isPublic,
        },
        create: {
          userId: user.id,
          title: parsed.data.title,
          size: parsed.data.size,
          pixelsJson: JSON.stringify(parsed.data.pixels),
          category: parsed.data.category,
          isPublic: parsed.data.isPublic,
          clientRefId: parsed.data.clientRefId,
        },
      })
    : await prisma.pixelSprite.create({
        data: {
          userId: user.id,
          title: parsed.data.title,
          size: parsed.data.size,
          pixelsJson: JSON.stringify(parsed.data.pixels),
          category: parsed.data.category,
          isPublic: parsed.data.isPublic,
        },
      });

  const newAchievements = await syncUserAchievementsFromDb(user.id);

  return NextResponse.json(
    {
      sprite: {
        id: created.id,
        userId: created.userId,
        title: created.title,
        size: created.size,
        pixels: JSON.parse(created.pixelsJson) as string[],
        category: created.category,
        isPublic: created.isPublic,
        createdAt: created.createdAt.toISOString(),
      },
      newAchievements,
    },
    { status: 201 },
  );
}
