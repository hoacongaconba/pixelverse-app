import { NextResponse } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { getAuthenticatedUser } from '@/lib/server/auth';
import { spriteLimiter, getClientIp } from '@/lib/server/rate-limit';
import { assertSameOrigin, NO_STORE_HEADERS, readJsonWithLimit } from '@/lib/server/security';
import { updateSpriteSchema } from '@/lib/validation/schemas';

export const dynamic = 'force-dynamic';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const csrfBlocked = assertSameOrigin(request);
  if (csrfBlocked) return csrfBlocked;

  const rl = spriteLimiter.check(`sprite-mut:${getClientIp(request)}`);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Thao tác quá nhanh.' }, { status: 429, headers: NO_STORE_HEADERS });
  }

  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: 'Vui lòng đăng nhập.' }, { status: 401, headers: NO_STORE_HEADERS });
  }

  const { id } = await context.params;
  const existing = await prisma.pixelSprite.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: 'Không tìm thấy Sprite.' }, { status: 404, headers: NO_STORE_HEADERS });
  }
  if (existing.userId !== user.id && user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Bạn không có quyền chỉnh sửa Sprite này.' }, { status: 403, headers: NO_STORE_HEADERS });
  }

  const bodyResult = await readJsonWithLimit(request, 65_536);
  if (!bodyResult.ok) return bodyResult.response;
  const raw = bodyResult.data;

  const parsed = updateSpriteSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Thông tin cập nhật không hợp lệ.' }, { status: 400 });
  }

  if (parsed.data.pixels && parsed.data.pixels.length !== existing.size * existing.size) {
    return NextResponse.json({ error: 'Kích thước mảng pixel không khớp.' }, { status: 400 });
  }

  const updated = await prisma.pixelSprite.update({
    where: { id },
    data: {
      ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
      ...(parsed.data.pixels !== undefined ? { pixelsJson: JSON.stringify(parsed.data.pixels) } : {}),
      ...(parsed.data.category !== undefined ? { category: parsed.data.category } : {}),
      ...(parsed.data.isPublic !== undefined ? { isPublic: parsed.data.isPublic } : {}),
    },
  });

  return NextResponse.json({
    sprite: {
      id: updated.id,
      userId: updated.userId,
      title: updated.title,
      size: updated.size,
      pixels: JSON.parse(updated.pixelsJson) as string[],
      category: updated.category,
      isPublic: updated.isPublic,
    },
  });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const csrfBlocked = assertSameOrigin(request);
  if (csrfBlocked) return csrfBlocked;

  const rl = spriteLimiter.check(`sprite-mut:${getClientIp(request)}`);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Thao tác quá nhanh.' }, { status: 429, headers: NO_STORE_HEADERS });
  }

  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: 'Vui lòng đăng nhập.' }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await prisma.pixelSprite.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: 'Không tìm thấy Sprite.' }, { status: 404 });
  }
  if (existing.userId !== user.id && user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Bạn không có quyền xóa Sprite này.' }, { status: 403 });
  }

  await prisma.pixelSprite.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
