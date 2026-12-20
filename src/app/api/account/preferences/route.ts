import { NextResponse } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { getAuthenticatedUser } from '@/lib/server/auth';
import { accountLimiter, getClientIp } from '@/lib/server/rate-limit';
import { assertSameOrigin, NO_STORE_HEADERS, readJsonWithLimit } from '@/lib/server/security';
import { updatePreferencesSchema } from '@/lib/validation/schemas';

export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: 'Vui lòng đăng nhập.' }, { status: 401, headers: NO_STORE_HEADERS });
  }
  const preference = await prisma.userPreference.findUnique({ where: { userId: user.id } });
  return NextResponse.json({ preference }, { headers: NO_STORE_HEADERS });
}

export async function PATCH(request: Request) {
  const csrfBlocked = assertSameOrigin(request);
  if (csrfBlocked) return csrfBlocked;

  const rl = accountLimiter.check(`pref:${getClientIp(request)}`);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Cập nhật quá nhanh.' }, { status: 429, headers: NO_STORE_HEADERS });
  }

  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: 'Vui lòng đăng nhập.' }, { status: 401, headers: NO_STORE_HEADERS });
  }

  const bodyResult = await readJsonWithLimit(request, 8_192);
  if (!bodyResult.ok) return bodyResult.response;
  const raw = bodyResult.data;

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
