import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { prisma } from './prisma';
import { getSessionSecret, hashPassword } from './auth';

export type OAuthProviderId = 'google' | 'github' | 'discord' | 'facebook';

export interface PublicOAuthProvider {
  id: OAuthProviderId;
  label: string;
}

interface ProviderDefinition {
  id: OAuthProviderId;
  label: string;
  clientIdEnv: string;
  clientSecretEnv: string;
}

const PROVIDER_DEFINITIONS: readonly ProviderDefinition[] = [
  {
    id: 'google',
    label: 'Google',
    clientIdEnv: 'GOOGLE_CLIENT_ID',
    clientSecretEnv: 'GOOGLE_CLIENT_SECRET',
  },
  {
    id: 'github',
    label: 'GitHub',
    clientIdEnv: 'GITHUB_CLIENT_ID',
    clientSecretEnv: 'GITHUB_CLIENT_SECRET',
  },
  {
    id: 'discord',
    label: 'Discord',
    clientIdEnv: 'DISCORD_CLIENT_ID',
    clientSecretEnv: 'DISCORD_CLIENT_SECRET',
  },
  {
    id: 'facebook',
    label: 'Facebook',
    clientIdEnv: 'FACEBOOK_CLIENT_ID',
    clientSecretEnv: 'FACEBOOK_CLIENT_SECRET',
  },
];

const OAUTH_STATE_COOKIE = 'pv_oauth_state';
const OAUTH_STATE_TTL_SEC = 600; // 10 minutes

export function isOAuthProviderId(value: string): value is OAuthProviderId {
  return PROVIDER_DEFINITIONS.some((p) => p.id === value);
}

export function getProviderCredentials(
  provider: OAuthProviderId,
): { clientId: string; clientSecret: string } | null {
  const def = PROVIDER_DEFINITIONS.find((p) => p.id === provider);
  if (!def) return null;
  const clientId = process.env[def.clientIdEnv]?.trim() ?? '';
  const clientSecret = process.env[def.clientSecretEnv]?.trim() ?? '';
  if (!clientId || !clientSecret) return null;
  return { clientId, clientSecret };
}

/**
 * Returns only providers whose CLIENT_ID + CLIENT_SECRET are configured.
 * Unconfigured providers stay hidden from end-users automatically.
 */
export function getEnabledOAuthProviders(): PublicOAuthProvider[] {
  return PROVIDER_DEFINITIONS.filter((def) => getProviderCredentials(def.id) !== null).map((def) => ({
    id: def.id,
    label: def.label,
  }));
}

export function resolveAppOrigin(request: Request): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) {
    try {
      const parsed = new URL(configured);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.origin;
      }
    } catch {
      // Fall back to request URL origin
    }
  }
  return new URL(request.url).origin;
}

export function buildCallbackUrl(origin: string, provider: OAuthProviderId): string {
  return `${origin}/api/auth/oauth/${provider}/callback`;
}

function base64Url(buf: Buffer | string): string {
  return Buffer.from(buf)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function fromBase64Url(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64').toString('utf8');
}

export function createPkcePair(): { codeVerifier: string; codeChallenge: string } {
  const codeVerifier = base64Url(crypto.randomBytes(32));
  const codeChallenge = base64Url(crypto.createHash('sha256').update(codeVerifier).digest());
  return { codeVerifier, codeChallenge };
}

export function createOAuthNonce(): string {
  return crypto.randomBytes(24).toString('hex');
}

interface OAuthStatePayload {
  state: string;
  provider: OAuthProviderId;
  codeVerifier: string;
  exp: number;
}

export function signOAuthState(payload: Omit<OAuthStatePayload, 'exp'>, ttlSec = OAUTH_STATE_TTL_SEC): string {
  const secret = getSessionSecret();
  const body = base64Url(
    JSON.stringify({
      ...payload,
      exp: Math.floor(Date.now() / 1000) + ttlSec,
    }),
  );
  const sig = base64Url(crypto.createHmac('sha256', secret).update(body).digest());
  return `${body}.${sig}`;
}

export function verifyOAuthState(
  rawCookie: string | undefined,
  expectedProvider: OAuthProviderId,
  expectedState: string | null,
): { codeVerifier: string } | null {
  if (!rawCookie || !expectedState) return null;
  const parts = rawCookie.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const secret = getSessionSecret();
  const expectedSig = base64Url(crypto.createHmac('sha256', secret).update(body).digest());
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const decoded = JSON.parse(fromBase64Url(body)) as OAuthStatePayload;
    if (decoded.provider !== expectedProvider) return null;
    if (typeof decoded.exp !== 'number' || decoded.exp < Math.floor(Date.now() / 1000)) return null;
    const stateA = Buffer.from(decoded.state);
    const stateB = Buffer.from(expectedState);
    if (stateA.length !== stateB.length || !crypto.timingSafeEqual(stateA, stateB)) return null;
    if (!decoded.codeVerifier) return null;
    return { codeVerifier: decoded.codeVerifier };
  } catch {
    return null;
  }
}

export async function setOAuthStateCookie(token: string) {
  const store = await cookies();
  store.set(OAUTH_STATE_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/api/auth/oauth',
    maxAge: OAUTH_STATE_TTL_SEC,
  });
}

export async function consumeOAuthStateCookie(): Promise<string | undefined> {
  const store = await cookies();
  const value = store.get(OAUTH_STATE_COOKIE)?.value;
  store.set(OAUTH_STATE_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/api/auth/oauth',
    maxAge: 0,
  });
  return value;
}

export function buildAuthorizationUrl(
  provider: OAuthProviderId,
  params: { clientId: string; redirectUri: string; state: string; codeChallenge: string },
): string {
  switch (provider) {
    case 'google': {
      const qs = new URLSearchParams({
        client_id: params.clientId,
        redirect_uri: params.redirectUri,
        response_type: 'code',
        scope: 'openid email profile',
        state: params.state,
        code_challenge: params.codeChallenge,
        code_challenge_method: 'S256',
        prompt: 'select_account',
      });
      return `https://accounts.google.com/o/oauth2/v2/auth?${qs.toString()}`;
    }
    case 'github': {
      const qs = new URLSearchParams({
        client_id: params.clientId,
        redirect_uri: params.redirectUri,
        scope: 'read:user user:email',
        state: params.state,
      });
      return `https://github.com/login/oauth/authorize?${qs.toString()}`;
    }
    case 'discord': {
      const qs = new URLSearchParams({
        client_id: params.clientId,
        redirect_uri: params.redirectUri,
        response_type: 'code',
        scope: 'identify email',
        state: params.state,
        code_challenge: params.codeChallenge,
        code_challenge_method: 'S256',
      });
      return `https://discord.com/oauth2/authorize?${qs.toString()}`;
    }
    case 'facebook': {
      const qs = new URLSearchParams({
        client_id: params.clientId,
        redirect_uri: params.redirectUri,
        response_type: 'code',
        scope: 'public_profile,email',
        state: params.state,
      });
      return `https://www.facebook.com/v20.0/dialog/oauth?${qs.toString()}`;
    }
  }
}

export interface NormalizedOAuthProfile {
  providerAccountId: string;
  email: string | null;
  emailVerified: boolean;
  displayName: string;
  suggestedUsername: string;
}

export function sanitizeOAuthDisplayName(raw: string | null | undefined, fallback: string): string {
  const cleaned = (raw ?? '')
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 40);
  return cleaned.length >= 2 ? cleaned : fallback;
}

export function sanitizeOAuthUsernameBase(raw: string | null | undefined): string {
  const ascii = (raw ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
    .toLowerCase()
    .slice(0, 16);
  return ascii.length >= 3 ? ascii : 'pixel_player';
}

export async function exchangeOAuthProfile(
  provider: OAuthProviderId,
  params: {
    code: string;
    clientId: string;
    clientSecret: string;
    redirectUri: string;
    codeVerifier: string;
  },
): Promise<NormalizedOAuthProfile | null> {
  const timeout = AbortSignal.timeout(10_000);

  if (provider === 'google') {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code: params.code,
        client_id: params.clientId,
        client_secret: params.clientSecret,
        redirect_uri: params.redirectUri,
        code_verifier: params.codeVerifier,
      }),
      signal: timeout,
    });
    if (!tokenRes.ok) return null;
    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) return null;

    const userRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
      signal: timeout,
    });
    if (!userRes.ok) return null;
    const u = (await userRes.json()) as {
      sub?: string;
      email?: string;
      email_verified?: boolean;
      name?: string;
    };
    if (!u.sub) return null;
    return {
      providerAccountId: String(u.sub),
      email: u.email ? u.email.trim().toLowerCase() : null,
      emailVerified: Boolean(u.email_verified),
      displayName: sanitizeOAuthDisplayName(u.name, 'Người chơi Google'),
      suggestedUsername: sanitizeOAuthUsernameBase(u.email?.split('@')[0] || u.name),
    };
  }

  if (provider === 'github') {
    const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body: new URLSearchParams({
        code: params.code,
        client_id: params.clientId,
        client_secret: params.clientSecret,
        redirect_uri: params.redirectUri,
      }),
      signal: timeout,
    });
    if (!tokenRes.ok) return null;
    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) return null;

    const ghHeaders = {
      Authorization: `Bearer ${tokenData.access_token}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'PixelVerse-Arcade',
    };
    const [userRes, emailsRes] = await Promise.all([
      fetch('https://api.github.com/user', { headers: ghHeaders, signal: timeout }),
      fetch('https://api.github.com/user/emails', { headers: ghHeaders, signal: timeout }),
    ]);
    if (!userRes.ok) return null;
    const u = (await userRes.json()) as { id?: number; login?: string; name?: string; email?: string };
    if (!u.id) return null;

    let email: string | null = null;
    let emailVerified = false;
    if (emailsRes.ok) {
      const emails = (await emailsRes.json()) as {
        email: string;
        primary: boolean;
        verified: boolean;
      }[];
      const chosen = emails.find((e) => e.primary && e.verified) ?? emails.find((e) => e.verified);
      if (chosen) {
        email = chosen.email.trim().toLowerCase();
        emailVerified = true;
      }
    }
    if (!email && u.email) {
      email = u.email.trim().toLowerCase();
    }

    return {
      providerAccountId: String(u.id),
      email,
      emailVerified,
      displayName: sanitizeOAuthDisplayName(u.name || u.login, 'Người chơi GitHub'),
      suggestedUsername: sanitizeOAuthUsernameBase(u.login || u.name),
    };
  }

  if (provider === 'discord') {
    const tokenRes = await fetch('https://discord.com/api/oauth2/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code: params.code,
        client_id: params.clientId,
        client_secret: params.clientSecret,
        redirect_uri: params.redirectUri,
        code_verifier: params.codeVerifier,
      }),
      signal: timeout,
    });
    if (!tokenRes.ok) return null;
    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) return null;

    const userRes = await fetch('https://discord.com/api/users/@me', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
      signal: timeout,
    });
    if (!userRes.ok) return null;
    const u = (await userRes.json()) as {
      id?: string;
      username?: string;
      global_name?: string;
      email?: string;
      verified?: boolean;
    };
    if (!u.id) return null;
    return {
      providerAccountId: String(u.id),
      email: u.email ? u.email.trim().toLowerCase() : null,
      emailVerified: Boolean(u.verified),
      displayName: sanitizeOAuthDisplayName(u.global_name || u.username, 'Người chơi Discord'),
      suggestedUsername: sanitizeOAuthUsernameBase(u.username || u.global_name),
    };
  }

  // Facebook
  const tokenUrl = new URL('https://graph.facebook.com/v20.0/oauth/access_token');
  tokenUrl.searchParams.set('client_id', params.clientId);
  tokenUrl.searchParams.set('client_secret', params.clientSecret);
  tokenUrl.searchParams.set('redirect_uri', params.redirectUri);
  tokenUrl.searchParams.set('code', params.code);

  const tokenRes = await fetch(tokenUrl, { signal: timeout });
  if (!tokenRes.ok) return null;
  const tokenData = (await tokenRes.json()) as { access_token?: string };
  if (!tokenData.access_token) return null;

  const userUrl = new URL('https://graph.facebook.com/me');
  userUrl.searchParams.set('fields', 'id,name,email');
  userUrl.searchParams.set('access_token', tokenData.access_token);

  const userRes = await fetch(userUrl, { signal: timeout });
  if (!userRes.ok) return null;
  const u = (await userRes.json()) as { id?: string; name?: string; email?: string };
  if (!u.id) return null;
  return {
    providerAccountId: String(u.id),
    email: u.email ? u.email.trim().toLowerCase() : null,
    // Facebook Graph API only returns confirmed emails
    emailVerified: Boolean(u.email),
    displayName: sanitizeOAuthDisplayName(u.name, 'Người chơi Facebook'),
    suggestedUsername: sanitizeOAuthUsernameBase(u.email?.split('@')[0] || u.name),
  };
}

async function allocateUniqueUsername(base: string): Promise<string> {
  const cleanBase = sanitizeOAuthUsernameBase(base);
  const direct = await prisma.user.findUnique({ where: { username: cleanBase }, select: { id: true } });
  if (!direct) return cleanBase;
  for (let i = 0; i < 6; i++) {
    const suffix = crypto.randomBytes(2).toString('hex');
    const candidate = `${cleanBase.slice(0, 19)}_${suffix}`;
    const exists = await prisma.user.findUnique({ where: { username: candidate }, select: { id: true } });
    if (!exists) return candidate;
  }
  return `pv_${crypto.randomBytes(4).toString('hex')}`;
}

export async function findOrCreateOAuthUser(
  provider: OAuthProviderId,
  profile: NormalizedOAuthProfile,
) {
  const existingLink = await prisma.oAuthAccount.findUnique({
    where: {
      provider_providerAccountId: {
        provider,
        providerAccountId: profile.providerAccountId,
      },
    },
    include: { user: true },
  });
  if (existingLink) {
    return existingLink.user;
  }

  // Safely link to an existing non-demo account ONLY when provider verified the email
  if (profile.email && profile.emailVerified) {
    const existingUser = await prisma.user.findUnique({ where: { email: profile.email } });
    if (existingUser && !existingUser.isDemo) {
      await prisma.oAuthAccount.create({
        data: {
          userId: existingUser.id,
          provider,
          providerAccountId: profile.providerAccountId,
          email: profile.email,
        },
      });
      return existingUser;
    }
  }

  const username = await allocateUniqueUsername(profile.suggestedUsername);
  const safeEmail =
    profile.email && !(await prisma.user.findUnique({ where: { email: profile.email }, select: { id: true } }))
      ? profile.email
      : `${provider}_${crypto.randomBytes(6).toString('hex')}@oauth.pixelverse.local`;

  // Unguessable random scrypt hash so password-based login stays closed for pure OAuth accounts
  const unguessablePassword = crypto.randomBytes(36).toString('hex');

  return prisma.user.create({
    data: {
      email: safeEmail,
      username,
      displayName: profile.displayName,
      passwordHash: hashPassword(unguessablePassword),
      preference: { create: {} },
      oauthAccounts: {
        create: {
          provider,
          providerAccountId: profile.providerAccountId,
          email: profile.email,
        },
      },
    },
  });
}
