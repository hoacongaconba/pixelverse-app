import { NextResponse } from 'next/server';
import { prisma } from '@/lib/server/prisma';
import { hashPassword, setSessionCookie, signSessionToken } from '@/lib/server/auth';
import { authLimiter, getClientIp } from '@/lib/server/rate-limit';
import { assertSameOrigin, NO_STORE_HEADERS, readJsonWithLimit } from '@/lib/server/security';
import { registerSchema } from '@/lib/validation/schemas';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const csrfBlocked = assertSameOrigin(request);
  if (csrfBlocked) return csrfBlocked;

  const rl = authLimiter.check(`register:${getClientIp(request)}`);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Quá nhiều yêu cầu đăng ký. Vui lòng thử lại sau.' },
      { status: 429, headers: NO_STORE_HEADERS },
    );
  }

  const bodyResult = await readJsonWithLimit(request, 8_192);
  if (!bodyResult.ok) return bodyResult.response;
  const raw = bodyResult.data;

  const parsed = registerSchema.safeParse(raw);
  if (!parsed.success) {
    const firstErr = Object.values(parsed.error.flatten().fieldErrors).flat()[0];
    return NextResponse.json({ error: firstErr || 'Thông tin đăng ký chưa hợp lệ.' }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase();
  const username = parsed.data.username.toLowerCase();

  const existing = await prisma.user.findFirst({
    where: { OR: [{ email }, { username }] },
    select: { email: true, username: true },
  });
  if (existing) {
    const msg =
      existing.email === email ? 'Email này đã được sử dụng.' : 'Tên người dùng này đã tồn tại.';
    return NextResponse.json({ error: msg }, { status: 409 });
  }

  const user = await prisma.user.create({
    data: {
      email,
      username,
      displayName: parsed.data.displayName,
      passwordHash: hashPassword(parsed.data.password),
      role: 'USER',
      isDemo: false,
      preference: {
        create: {
          theme: 'dark',
          crtFilter: false,
          soundEnabled: true,
          soundVolume: 70,
          controlLayout: 'auto',
        },
      },
    },
    select: {
      id: true,
      email: true,
      username: true,
      displayName: true,
      role: true,
      isDemo: true,
      preference: true,
    },
  });

  const token = signSessionToken({ sub: user.id, role: user.role, isDemo: false });
  await setSessionCookie(token);

  return NextResponse.json({ user }, { status: 201 });
}
