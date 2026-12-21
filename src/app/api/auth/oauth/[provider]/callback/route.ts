import { NextResponse } from 'next/server';
import { authLimiter, getClientIp } from '@/lib/server/rate-limit';
import { NO_STORE_HEADERS } from '@/lib/server/security';
import { setSessionCookie, signSessionToken } from '@/lib/server/auth';
import {
  buildCallbackUrl,
  consumeOAuthStateCookie,
  exchangeOAuthProfile,
  findOrCreateOAuthUser,
  getProviderCredentials,
  isOAuthProviderId,
  resolveAppOrigin,
  verifyOAuthState,
} from '@/lib/server/oauth';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  context: { params: Promise<{ provider: string }> },
) {
  const origin = resolveAppOrigin(request);
  const redirectError = (code: string) =>
    NextResponse.redirect(`${origin}/login?oauthError=${encodeURIComponent(code)}`, {
      status: 302,
      headers: NO_STORE_HEADERS,
    });

  const rl = authLimiter.check(`oauth-cb:${getClientIp(request)}`);
  if (!rl.allowed) return redirectError('rate_limited');

  const { provider } = await context.params;
  if (!isOAuthProviderId(provider)) return redirectError('invalid_provider');

  const creds = getProviderCredentials(provider);
  if (!creds) return redirectError('provider_unavailable');

  const url = new URL(request.url);
  if (url.searchParams.get('error')) {
    await consumeOAuthStateCookie();
    return redirectError('cancelled');
  }

  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const stateCookie = await consumeOAuthStateCookie();
  const verifiedState = verifyOAuthState(stateCookie, provider, state);
  if (!code || !verifiedState) {
    return redirectError('invalid_state');
  }

  try {
    const profile = await exchangeOAuthProfile(provider, {
      code,
      clientId: creds.clientId,
      clientSecret: creds.clientSecret,
      redirectUri: buildCallbackUrl(origin, provider),
      codeVerifier: verifiedState.codeVerifier,
    });
    if (!profile) return redirectError('exchange_failed');

    const user = await findOrCreateOAuthUser(provider, profile);
    const token = signSessionToken({ sub: user.id, role: user.role, isDemo: user.isDemo });
    await setSessionCookie(token);

    return NextResponse.redirect(`${origin}/account?oauth=${provider}`, {
      status: 302,
      headers: NO_STORE_HEADERS,
    });
  } catch {
    return redirectError('exchange_failed');
  }
}
