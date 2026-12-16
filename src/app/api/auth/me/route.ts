import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/server/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getAuthenticatedUser();
  return NextResponse.json({ user: user ?? null });
}
