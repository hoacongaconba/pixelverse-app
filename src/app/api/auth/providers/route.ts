import { NextResponse } from 'next/server';
import { getEnabledOAuthProviders } from '@/lib/server/oauth';
import { NO_STORE_HEADERS } from '@/lib/server/security';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json(
    { providers: getEnabledOAuthProviders() },
    { headers: NO_STORE_HEADERS },
  );
}
