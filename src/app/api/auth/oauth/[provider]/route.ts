import { NextResponse } from 'next/server';
import { authLimiter, getClientIp } from '@/lib/server/rate-limit';
import { NO_STORE_HEADERS } from '@/lib/server/security';
import {
  buildAuthorizationUrl,
  buildCallbackUrl,
  createOAuthNonce,
  createPkcePair,
  getProviderCredentials,
  isOAuthProviderId,
  resolveAppOrigin,
  setOAuthStateCookie,
  signOAuthState,
} from '@/lib/server/oauth';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  context: { params: Promise<{ provider: string }> },
) {
  const origin = resolveAppOrigin(request);
  const rl = authLimiter.check(`oauth:${getClientIp(request)}`);
  if (!rl.allowed) {
    return NextResponse.redirect(`${origin}/login?oauthError=rate_limited`, {
      status: 302,
      headers: NO_STORE_HEADERS,
    });
  }

  const { provider } = await context.params;
  if (!isOAuthProviderId(provider)) {
    return NextResponse.redirect(`${origin}/login?oauthError=invalid_provider`, {
      status: 302,
      headers: NO_STORE_HEADERS,
    });
  }

  const creds = getProviderCredentials(provider);
  if (!creds) {
    return NextResponse.redirect(`${origin}/login?oauthError=provider_unavailable`, {
      status: 302,
      headers: NO_STORE_HEADERS,
    });
  }

  const state = createOAuthNonce();
  const { codeVerifier, codeChallenge } = createPkcePair();
  const signedState = signOAuthState({ state, provider, codeVerifier });
  await setOAuthStateCookie(signedState);

  const authUrl = buildAuthorizationUrl(provider, {
    clientId: creds.clientId,
    redirectUri: buildCallbackUrl(origin, provider),
    state,
    codeChallenge,
  });

  return NextResponse.redirect(authUrl, { status: 302, headers: NO_STORE_HEADERS });
}
