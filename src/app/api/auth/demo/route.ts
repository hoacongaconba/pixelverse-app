import { NextResponse } from 'next/server';
import { setSessionCookie, signSessionToken } from '@/lib/server/auth';
import { ensureDemoUser } from '@/lib/server/demo';
import { authLimiter, getClientIp } from '@/lib/server/rate-limit';
import { assertSameOrigin, NO_STORE_HEADERS } from '@/lib/server/security';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const csrfBlocked = assertSameOrigin(request);
  if (csrfBlocked) return csrfBlocked;

  const rl = authLimiter.check(`demo:${getClientIp(request)}`);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Vui lòng thử lại sau.' }, { status: 429, headers: NO_STORE_HEADERS });
  }

  const user = await ensureDemoUser();
  const token = signSessionToken({ sub: user.id, role: user.role, isDemo: true });
  await setSessionCookie(token);

  return NextResponse.json({ user }, { headers: NO_STORE_HEADERS });
}
