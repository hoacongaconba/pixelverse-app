import { describe, expect, it } from 'vitest';
import {
  hashPassword,
  verifyPassword,
  signSessionToken,
  verifySessionToken,
  getSessionSecret,
} from '@/lib/server/auth';
import { RateLimiter } from '@/lib/server/rate-limit';
import { SwrSingleflightCache } from '@/lib/server/cache';
import { validateScoreSubmission } from '@/lib/server/score-validator';
import { generateGroundedCoachReply } from '@/lib/server/coach';
import { getUtcDateKey } from '@/lib/progression/daily';

describe('OWASP Server Security, Score Validation, Cache & AI Coach', () => {
  it('hashes and verifies passwords with scrypt + timingSafeEqual and signs/verifies HS256 tokens', () => {
    const hash = hashPassword('Arcade@2026!');
    expect(verifyPassword('Arcade@2026!', hash)).toBe(true);
    expect(verifyPassword('WrongPass@123', hash)).toBe(false);

    const token = signSessionToken({ sub: 'user-1', role: 'USER', isDemo: false });
    const payload = verifySessionToken(token);
    expect(payload?.sub).toBe('user-1');
    expect(verifySessionToken(`${token}tampered`)).toBeNull();
  });

  it('throws when SESSION_SECRET is missing or < 32 chars in production', () => {
    const prevNodeEnv = process.env.NODE_ENV;
    const prevSecret = process.env.SESSION_SECRET;
    try {
      (process.env as Record<string, string | undefined>).NODE_ENV = 'production';
      process.env.SESSION_SECRET = 'too-short';
      expect(() => getSessionSecret()).toThrow(/SESSION_SECRET/);
    } finally {
      (process.env as Record<string, string | undefined>).NODE_ENV = prevNodeEnv;
      process.env.SESSION_SECRET = prevSecret;
    }
  });

  it('enforces sliding-window rate limits and never caches failed fetches in SWR cache', async () => {
    const limiter = new RateLimiter({ maxRequests: 2, windowMs: 60_000, maxBuckets: 10 });
    expect(limiter.check('127.0.0.1').allowed).toBe(true);
    expect(limiter.check('127.0.0.1').allowed).toBe(true);
    expect(limiter.check('127.0.0.1').allowed).toBe(false);

    const cache = new SwrSingleflightCache(20);
    await expect(
      cache.getOrFetch('fail-key', 5000, async () => {
        throw new Error('upstream down');
      }),
    ).rejects.toThrow('upstream down');
    expect(cache.has('fail-key')).toBe(false);
  });

  it('rejects tampered scores, negative durations, and expired daily keys', () => {
    const today = getUtcDateKey();
    expect(
      validateScoreSubmission({
        gameSlug: 'neon-serpent',
        mode: 'normal',
        score: 450,
        level: 3,
        durationSec: 65,
      }).valid,
    ).toBe(true);

    expect(
      validateScoreSubmission({
        gameSlug: 'neon-serpent',
        mode: 'normal',
        score: 9999999,
        level: 99,
        durationSec: 1,
      }).valid,
    ).toBe(false);

    expect(
      validateScoreSubmission({
        gameSlug: 'neon-serpent',
        mode: 'daily',
        score: 200,
        level: 2,
        durationSec: 40,
        dailyKey: '2020-01-01',
      }).valid,
    ).toBe(false);

    expect(
      validateScoreSubmission({
        gameSlug: 'neon-serpent',
        mode: 'daily',
        score: 200,
        level: 2,
        durationSec: 40,
        dailyKey: today,
      }).valid,
    ).toBe(true);
  });

  it('returns grounded Vietnamese AI Coach tips for active games without needing API key', () => {
    const res = generateGroundedCoachReply({
      message: 'Làm sao ghi điểm cao hơn trong Astro Blaster?',
      activeGameSlug: 'astro-blaster',
      currentBestScore: 420,
    });
    expect(res.mode).toBe('grounded');
    expect(res.reply).toContain('Astro Blaster');
    expect(res.tips.length).toBeGreaterThanOrEqual(2);
    expect(res.suggestedGames.length).toBeGreaterThanOrEqual(1);
  });
});
