import { NextResponse } from 'next/server';
import {
  EMPTY_EQUIPPED_SPRITES,
  getAuthenticatedUser,
  resolveEquippedSprites,
} from '@/lib/server/auth';
import { NO_STORE_HEADERS } from '@/lib/server/security';

export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getAuthenticatedUser();
  const equipped = user
    ? await resolveEquippedSprites(user.id, user.preference)
    : EMPTY_EQUIPPED_SPRITES;
  return NextResponse.json({ user: user ?? null, equipped }, { headers: NO_STORE_HEADERS });
}
