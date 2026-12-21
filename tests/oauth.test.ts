import { afterEach, describe, expect, it } from 'vitest';
import {
  buildAuthorizationUrl,
  buildCallbackUrl,
  createOAuthNonce,
  createPkcePair,
  findOrCreateOAuthUser,
  getEnabledOAuthProviders,
  isOAuthProviderId,
  sanitizeOAuthDisplayName,
  sanitizeOAuthUsernameBase,
  signOAuthState,
  verifyOAuthState,
} from '@/lib/server/oauth';
import { GET as getProviders } from '@/app/api/auth/providers/route';
import { prisma } from '@/lib/server/prisma';

const ENV_KEYS = [
  'GOOGLE_CLIENT_ID',
  'GOOGLE_CLIENT_SECRET',
  'GITHUB_CLIENT_ID',
  'GITHUB_CLIENT_SECRET',
  'DISCORD_CLIENT_ID',
  'DISCORD_CLIENT_SECRET',
  'FACEBOOK_CLIENT_ID',
  'FACEBOOK_CLIENT_SECRET',
] as const;

const savedEnv: Record<string, string | undefined> = {};
for (const k of ENV_KEYS) savedEnv[k] = process.env[k];

function clearOAuthEnv() {
  for (const k of ENV_KEYS) delete process.env[k];
}

afterEach(() => {
  for (const k of ENV_KEYS) {
    if (savedEnv[k] === undefined) delete process.env[k];
    else process.env[k] = savedEnv[k];
  }
});

describe('OAuth 2.0 Social Auth (Auto-Hide, PKCE, State, Account Linking)', () => {
  it('auto-hides unconfigured and partially configured providers', async () => {
    clearOAuthEnv();
    expect(getEnabledOAuthProviders()).toEqual([]);

    // Partial key must stay hidden
    process.env.GOOGLE_CLIENT_ID = 'only-id-no-secret';
    expect(getEnabledOAuthProviders()).toEqual([]);

    // Adding both keys automatically enables the provider
    process.env.GOOGLE_CLIENT_SECRET = 'google-secret';
    process.env.GITHUB_CLIENT_ID = 'gh-id';
    process.env.GITHUB_CLIENT_SECRET = 'gh-secret';
    process.env.DISCORD_CLIENT_ID = 'dc-id';
    process.env.DISCORD_CLIENT_SECRET = 'dc-secret';
    process.env.FACEBOOK_CLIENT_ID = 'fb-id';
    process.env.FACEBOOK_CLIENT_SECRET = 'fb-secret';

    const enabled = getEnabledOAuthProviders();
    expect(enabled.map((p) => p.id)).toEqual(['google', 'github', 'discord', 'facebook']);

    const res = await getProviders();
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toContain('no-store');
    const json = (await res.json()) as { providers: { id: string; label: string }[] };
    expect(json.providers.length).toBe(4);
  });

  it('signs and verifies OAuth CSRF state + PKCE and rejects tampering/expiry', () => {
    const state = createOAuthNonce();
    const { codeVerifier, codeChallenge } = createPkcePair();
    expect(codeVerifier.length).toBeGreaterThanOrEqual(32);
    expect(codeChallenge).not.toBe(codeVerifier);

    const token = signOAuthState({ state, provider: 'google', codeVerifier });
    expect(verifyOAuthState(token, 'google', state)).toEqual({ codeVerifier });

    // Reject wrong provider, wrong state, tampered signature, or expired token
    expect(verifyOAuthState(token, 'github', state)).toBeNull();
    expect(verifyOAuthState(token, 'google', 'wrong-state')).toBeNull();
    expect(verifyOAuthState(`${token}tampered`, 'google', state)).toBeNull();

    const expired = signOAuthState({ state, provider: 'google', codeVerifier }, -10);
    expect(verifyOAuthState(expired, 'google', state)).toBeNull();
  });

  it('builds valid authorization URLs for all 4 providers and sanitizes profile text', () => {
    expect(isOAuthProviderId('google')).toBe(true);
    expect(isOAuthProviderId('unknown')).toBe(false);

    const origin = 'https://pixelverse-arcade.vercel.app';
    const googleUrl = new URL(
      buildAuthorizationUrl('google', {
        clientId: 'gid',
        redirectUri: buildCallbackUrl(origin, 'google'),
        state: 'st1',
        codeChallenge: 'cc1',
      }),
    );
    expect(googleUrl.hostname).toBe('accounts.google.com');
    expect(googleUrl.searchParams.get('code_challenge_method')).toBe('S256');
    expect(googleUrl.searchParams.get('redirect_uri')).toBe(
      'https://pixelverse-arcade.vercel.app/api/auth/oauth/google/callback',
    );

    const fbUrl = new URL(
      buildAuthorizationUrl('facebook', {
        clientId: 'fid',
        redirectUri: buildCallbackUrl(origin, 'facebook'),
        state: 'st2',
        codeChallenge: 'cc2',
      }),
    );
    expect(fbUrl.hostname).toBe('www.facebook.com');

    expect(sanitizeOAuthDisplayName('<script>Minh</script>', 'Fallback')).toBe('scriptMinh/script');
    expect(sanitizeOAuthUsernameBase('Trọng Hòa 99!')).toBe('trong_hoa_99');
  });

  it('creates an OAuth user, reuses the link on repeat sign-in, and cleans up cleanly', async () => {
    const providerAccountId = `test-sub-${Date.now()}`;
    const email = `oauth_test_${Date.now()}@example.com`;
    let createdUserId: string | null = null;

    try {
      const first = await findOrCreateOAuthUser('google', {
        providerAccountId,
        email,
        emailVerified: true,
        displayName: 'OAuth Tester',
        suggestedUsername: 'oauth_tester',
      });
      createdUserId = first.id;
      expect(first.email).toBe(email);
      expect(first.isDemo).toBe(false);

      // Repeat sign-in returns the exact same user
      const second = await findOrCreateOAuthUser('google', {
        providerAccountId,
        email,
        emailVerified: true,
        displayName: 'OAuth Tester',
        suggestedUsername: 'oauth_tester',
      });
      expect(second.id).toBe(first.id);

      // Linking a second provider with the same verified email links to the same User
      const linked = await findOrCreateOAuthUser('discord', {
        providerAccountId: `dc-${providerAccountId}`,
        email,
        emailVerified: true,
        displayName: 'OAuth Discord',
        suggestedUsername: 'oauth_discord',
      });
      expect(linked.id).toBe(first.id);
    } finally {
      if (createdUserId) {
        await prisma.user.delete({ where: { id: createdUserId } }).catch(() => {});
      }
    }
  });
});
