import { NextResponse } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { setSessionCookie, signSessionToken, verifyPassword } from '@/lib/server/auth';
import { authLimiter, getClientIp } from '@/lib/server/rate-limit';
import { assertSameOrigin, NO_STORE_HEADERS, readJsonWithLimit } from '@/lib/server/security';
import { loginSchema } from '@/lib/validation/schemas';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const csrfBlocked = assertSameOrigin(request);
  if (csrfBlocked) return csrfBlocked;

  const rl = authLimiter.check(`login:${getClientIp(request)}`);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Quá nhiều lần đăng nhập. Vui lòng thử lại sau ít phút.' },
      { status: 429, headers: NO_STORE_HEADERS },
    );
  }

  const bodyResult = await readJsonWithLimit(request, 8_192);
  if (!bodyResult.ok) return bodyResult.response;
  const raw = bodyResult.data;

  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Vui lòng nhập đúng email và mật khẩu.' }, { status: 400 });
  }

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email.toLowerCase() },
    include: { preference: true },
  });

  if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
    return NextResponse.json({ error: 'Email hoặc mật khẩu không chính xác.' }, { status: 401 });
  }

  const token = signSessionToken({ sub: user.id, role: user.role, isDemo: user.isDemo });
  await setSessionCookie(token);

  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      username: user.username,
      displayName: user.displayName,
      role: user.role,
      isDemo: user.isDemo,
      preference: user.preference,
    },
  });
}
