import { NextResponse } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { getAuthenticatedUser } from '@/lib/server/auth';
import { accountLimiter, getClientIp } from '@/lib/server/rate-limit';
import { assertSameOrigin, NO_STORE_HEADERS, readJsonWithLimit } from '@/lib/server/security';
import { updateProfileSchema } from '@/lib/validation/schemas';

export const dynamic = 'force-dynamic';

export async function PATCH(request: Request) {
  const csrfBlocked = assertSameOrigin(request);
  if (csrfBlocked) return csrfBlocked;

  const rl = accountLimiter.check(`profile:${getClientIp(request)}`);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Thao tác quá nhanh.' }, { status: 429, headers: NO_STORE_HEADERS });
  }

  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: 'Vui lòng đăng nhập.' }, { status: 401, headers: NO_STORE_HEADERS });
  }
  if (user.isDemo) {
    return NextResponse.json(
      { error: 'Tài khoản Demo dùng chung không cho phép chỉnh sửa hồ sơ.' },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  const bodyResult = await readJsonWithLimit(request, 4_096);
  if (!bodyResult.ok) return bodyResult.response;
  const raw = bodyResult.data;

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
