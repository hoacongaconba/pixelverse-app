import { NextResponse } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { getAuthenticatedUser } from '@/lib/server/auth';
import { updateSpriteSchema } from '@/lib/validation/schemas';

export const dynamic = 'force-dynamic';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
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
    return NextResponse.json({ error: 'Bạn không có quyền chỉnh sửa Sprite này.' }, { status: 403 });
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: 'Dữ liệu JSON không hợp lệ.' }, { status: 400 });
  }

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
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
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
