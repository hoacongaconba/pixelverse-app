import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/server/auth';
import { NO_STORE_HEADERS } from '@/lib/server/security';

export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getAuthenticatedUser();
  return NextResponse.json({ user: user ?? null }, { headers: NO_STORE_HEADERS });
}
