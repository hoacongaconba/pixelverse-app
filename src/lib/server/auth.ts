import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { prisma } from './prisma';

const SESSION_COOKIE_NAME = 'pv_session';
const SESSION_TTL_SEC = 60 * 60 * 24 * 7; // 7 days
const DEV_FALLBACK_SECRET = 'pixelverse-dev-only-secret-do-not-use-in-production-64ch';

export interface SessionPayload {
  sub: string;
  role: string;
  isDemo: boolean;
  exp: number;
}

export function getSessionSecret(): string {
  const raw = process.env.SESSION_SECRET?.trim() ?? '';
  if (process.env.NODE_ENV === 'production') {
    if (raw.length < 32) {
      throw new Error('SESSION_SECRET must be configured with at least 32 characters in production.');
    }
    return raw;
  }
  return raw.length >= 32 ? raw : DEV_FALLBACK_SECRET;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const actualBuf = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function base64UrlDecode(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64').toString('utf8');
}

export function signSessionToken(data: Omit<SessionPayload, 'exp'>): string {
  const secret = getSessionSecret();
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = base64UrlEncode(
    JSON.stringify({
      ...data,
      exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SEC,
    }),
  );
  const signature = base64UrlEncode(
    crypto.createHmac('sha256', secret).update(`${header}.${payload}`).digest(),
  );
  return `${header}.${payload}.${signature}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, payload, signature] = parts;
    const secret = getSessionSecret();
    const expectedSig = base64UrlEncode(
      crypto.createHmac('sha256', secret).update(`${header}.${payload}`).digest(),
    );
    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    const decoded = JSON.parse(base64UrlDecode(payload)) as SessionPayload;
    if (!decoded.sub || typeof decoded.exp !== 'number') return null;
    if (decoded.exp < Math.floor(Date.now() / 1000)) return null;
    return decoded;
  } catch {
    return null;
  }
}

export async function setSessionCookie(token: string) {
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_TTL_SEC,
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
}

export async function getAuthenticatedUser() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  const payload = verifySessionToken(token);
  if (!payload) return null;
  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: {
      id: true,
      email: true,
      username: true,
      displayName: true,
      role: true,
      isDemo: true,
      createdAt: true,
      preference: true,
    },
  });
  return user;
}

export interface EquippedSpriteSnapshot {
  id: string;
  size: number;
  pixels: string[];
}

export interface ResolvedEquippedSprites {
  avatar: EquippedSpriteSnapshot | null;
  ship: EquippedSpriteSnapshot | null;
  hero: EquippedSpriteSnapshot | null;
}

export const EMPTY_EQUIPPED_SPRITES: ResolvedEquippedSprites = {
  avatar: null,
  ship: null,
  hero: null,
};

export async function resolveEquippedSprites(
  userId: string,
  preference?: {
    activeAvatarSpriteId: string | null;
    activeShipSpriteId: string | null;
    activeHeroSpriteId: string | null;
  } | null,
): Promise<ResolvedEquippedSprites> {
  if (!preference) return EMPTY_EQUIPPED_SPRITES;
  const equippedIds = [
    preference.activeAvatarSpriteId,
    preference.activeShipSpriteId,
    preference.activeHeroSpriteId,
  ].filter((id): id is string => Boolean(id));

  if (equippedIds.length === 0) return EMPTY_EQUIPPED_SPRITES;

  const rows = await prisma.pixelSprite.findMany({
    where: {
      id: { in: equippedIds },
      OR: [{ userId }, { isPublic: true }],
    },
    select: { id: true, size: true, pixelsJson: true },
  });

  const map = new Map<string, EquippedSpriteSnapshot>(
    rows.map((s) => [s.id, { id: s.id, size: s.size, pixels: JSON.parse(s.pixelsJson) as string[] }]),
  );

  return {
    avatar: preference.activeAvatarSpriteId ? map.get(preference.activeAvatarSpriteId) ?? null : null,
    ship: preference.activeShipSpriteId ? map.get(preference.activeShipSpriteId) ?? null : null,
    hero: preference.activeHeroSpriteId ? map.get(preference.activeHeroSpriteId) ?? null : null,
  };
}
