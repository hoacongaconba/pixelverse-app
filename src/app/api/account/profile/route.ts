import { NextResponse } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { getAuthenticatedUser } from '@/lib/server/auth';
import { updateProfileSchema } from '@/lib/validation/schemas';

export const dynamic = 'force-dynamic';

export async function PATCH(request: Request) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: 'Vui lòng đăng nhập.' }, { status: 401 });
  }
  if (user.isDemo) {
    return NextResponse.json(
      { error: 'Tài khoản Demo dùng chung không cho phép chỉnh sửa hồ sơ.' },
      { status: 403 },
    );
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ error: 'Dữ liệu JSON không hợp lệ.' }, { status: 400 });
  }

  const parsed = updateProfileSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Tên hiển thị từ 2 đến 40 ký tự.' }, { status: 400 });
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { displayName: parsed.data.displayName },
    select: {
      id: true,
      email: true,
      username: true,
      displayName: true,
      role: true,
      isDemo: true,
    },
  });

  return NextResponse.json({ user: updated });
}
