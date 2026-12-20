import { NextResponse } from 'next/server';
import { clearSessionCookie } from '@/lib/server/auth';
import { assertSameOrigin, NO_STORE_HEADERS } from '@/lib/server/security';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const csrfBlocked = assertSameOrigin(request);
  if (csrfBlocked) return csrfBlocked;

  await clearSessionCookie();
  return NextResponse.json({ ok: true }, { headers: NO_STORE_HEADERS });
}
