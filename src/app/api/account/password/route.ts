import { NextResponse } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { getAuthenticatedUser, hashPassword, verifyPassword } from '@/lib/server/auth';
import { changePasswordSchema } from '@/lib/validation/schemas';
import { authLimiter, getClientIp } from '@/lib/server/rate-limit';
import { assertSameOrigin, NO_STORE_HEADERS, readJsonWithLimit } from '@/lib/server/security';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const csrfBlocked = assertSameOrigin(request);
  if (csrfBlocked) return csrfBlocked;

  const rl = authLimiter.check(`pw:${getClientIp(request)}`);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Vui lòng thử lại sau ít phút.' }, { status: 429, headers: NO_STORE_HEADERS });
  }

  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: 'Vui lòng đăng nhập.' }, { status: 401, headers: NO_STORE_HEADERS });
  }
  if (user.isDemo) {
    return NextResponse.json(
      { error: 'Tài khoản Demo dùng chung không cho phép đổi mật khẩu.' },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  const bodyResult = await readJsonWithLimit(request, 4_096);
  if (!bodyResult.ok) return bodyResult.response;
  const raw = bodyResult.data;

  const parsed = changePasswordSchema.safeParse(raw);
  if (!parsed.success) {
    const firstErr = Object.values(parsed.error.flatten().fieldErrors).flat()[0];
    return NextResponse.json({ error: firstErr || 'Mật khẩu mới chưa hợp lệ.' }, { status: 400 });
  }

  const fullUser = await prisma.user.findUnique({ where: { id: user.id } });
  if (!fullUser || !verifyPassword(parsed.data.currentPassword, fullUser.passwordHash)) {
    return NextResponse.json({ error: 'Mật khẩu hiện tại không chính xác.' }, { status: 400 });
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: hashPassword(parsed.data.newPassword) },
  });

  return NextResponse.json({ ok: true });
}
