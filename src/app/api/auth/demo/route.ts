import { NextResponse } from 'next/server';
import { setSessionCookie, signSessionToken } from '@/lib/server/auth';
import { ensureDemoUser } from '@/lib/server/demo';
import { authLimiter, getClientIp } from '@/lib/server/rate-limit';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const rl = authLimiter.check(`demo:${getClientIp(request)}`);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Vui lòng thử lại sau.' }, { status: 429 });
  }

  const user = await ensureDemoUser();
  const token = signSessionToken({ sub: user.id, role: user.role, isDemo: true });
  await setSessionCookie(token);

  return NextResponse.json({ user });
}
