import { NextResponse } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { getAuthenticatedUser } from '@/lib/server/auth';
import { updatePreferencesSchema } from '@/lib/validation/schemas';

export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: 'Vui lòng đăng nhập.' }, { status: 401 });
  }
  const preference = await prisma.userPreference.findUnique({ where: { userId: user.id } });
  return NextResponse.json({ preference });
}

export async function PATCH(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: 'Vui lòng đăng nhập.' }, { status: 401 });
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: 'Dữ liệu JSON không hợp lệ.' }, { status: 400 });
  }

  const parsed = updatePreferencesSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Cài đặt không hợp lệ.' }, { status: 400 });
  }

  // Verify equipped sprite ownership or public visibility
  const spriteFields = [
    parsed.data.activeAvatarSpriteId,
    parsed.data.activeShipSpriteId,
    parsed.data.activeHeroSpriteId,
  ].filter((id): id is string => typeof id === 'string' && id.length > 0);

  if (spriteFields.length > 0) {
    const allowed = await prisma.pixelSprite.findMany({
      where: {
        id: { in: spriteFields },
        OR: [{ userId: user.id }, { isPublic: true }],
      },
      select: { id: true },
    });
    const allowedIds = new Set(allowed.map((s) => s.id));
    for (const reqId of spriteFields) {
      if (!allowedIds.has(reqId)) {
        return NextResponse.json(
          { error: 'Sprite không tồn tại hoặc không phải công khai.' },
          { status: 403 },
        );
      }
    }
  }

  const preference = await prisma.userPreference.upsert({
    where: { userId: user.id },
    update: parsed.data,
    create: {
      userId: user.id,
      theme: parsed.data.theme ?? 'dark',
      crtFilter: parsed.data.crtFilter ?? false,
      soundEnabled: parsed.data.soundEnabled ?? true,
      soundVolume: parsed.data.soundVolume ?? 70,
      controlLayout: parsed.data.controlLayout ?? 'auto',
      activeAvatarSpriteId: parsed.data.activeAvatarSpriteId ?? null,
      activeShipSpriteId: parsed.data.activeShipSpriteId ?? null,
      activeHeroSpriteId: parsed.data.activeHeroSpriteId ?? null,
    },
  });

  return NextResponse.json({ preference });
}
