import { describe, expect, it } from 'vitest';
import nextConfig from '../next.config';
import {
  assertSameOrigin,
  readJsonWithLimit,
  NO_STORE_HEADERS,
} from '@/lib/server/security';
import { registerSchema, createSpriteSchema } from '@/lib/validation/schemas';

describe('OWASP Security Hardening (CSP, CSRF Origin, Payload Limit, Input Sanitization)', () => {
  it('ships full OWASP security headers including CSP, COOP, and CORP in next.config.ts', async () => {
    expect(nextConfig.poweredByHeader).toBe(false);
    const rules = await nextConfig.headers?.();
    expect(rules?.length).toBeGreaterThan(0);
    const headersMap = new Map(rules![0].headers.map((h) => [h.key.toLowerCase(), h.value]));

    expect(headersMap.get('content-security-policy')).toContain("default-src 'self'");
    expect(headersMap.get('content-security-policy')).toContain("object-src 'none'");
    expect(headersMap.get('content-security-policy')).toContain("frame-ancestors 'self'");
    expect(headersMap.get('cross-origin-opener-policy')).toBe('same-origin');
    expect(headersMap.get('cross-origin-resource-policy')).toBe('same-origin');
    expect(headersMap.get('strict-transport-security')).toContain('max-age=');
    expect(headersMap.get('x-frame-options')).toBe('SAMEORIGIN');
    expect(headersMap.get('x-content-type-options')).toBe('nosniff');
  });

  it('blocks cross-site mutating requests via CSRF Origin check while allowing same-origin', () => {
    const evilReq = new Request('https://pixelverse-app-pearl.vercel.app/api/scores', {
      method: 'POST',
      headers: {
        host: 'pixelverse-app-pearl.vercel.app',
        origin: 'https://evil-phishing.example',
      },
    });
    const blocked = assertSameOrigin(evilReq);
    expect(blocked).not.toBeNull();
    expect(blocked?.status).toBe(403);

    const sameOriginReq = new Request('https://pixelverse-app-pearl.vercel.app/api/scores', {
      method: 'POST',
      headers: {
        host: 'pixelverse-app-pearl.vercel.app',
        origin: 'https://pixelverse-app-pearl.vercel.app',
      },
    });
    expect(assertSameOrigin(sameOriginReq)).toBeNull();

    const noOriginReq = new Request('http://localhost:3000/api/scores', { method: 'POST' });
    expect(assertSameOrigin(noOriginReq)).toBeNull();
  });

  it('rejects oversized JSON bodies with 413 Payload Too Large and malformed JSON with 400', async () => {
    const hugeBody = JSON.stringify({ message: 'x'.repeat(20_000) });
    const hugeReq = new Request('http://localhost:3000/api/ai/coach', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: hugeBody,
    });
    const tooLarge = await readJsonWithLimit(hugeReq, 4096);
    expect(tooLarge.ok).toBe(false);
    if (!tooLarge.ok) {
      expect(tooLarge.response.status).toBe(413);
    }

    const badReq = new Request('http://localhost:3000/api/ai/coach', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{not-valid-json',
    });
    const malformed = await readJsonWithLimit(badReq, 4096);
    expect(malformed.ok).toBe(false);
    if (!malformed.ok) {
      expect(malformed.response.status).toBe(400);
    }

    expect(NO_STORE_HEADERS['Cache-Control']).toContain('no-store');
  });

  it('rejects HTML/script angle brackets in displayName and sprite titles', () => {
    const badUser = registerSchema.safeParse({
      email: 'safe@example.com',
      username: 'safe_user',
      displayName: '<script>alert(1)</script>',
      password: 'Password123',
    });
    expect(badUser.success).toBe(false);

    const badSprite = createSpriteSchema.safeParse({
      title: '<img src=x onerror=alert(1)>',
      size: 16,
      pixels: new Array<string>(256).fill(''),
      category: 'art',
      isPublic: true,
    });
    expect(badSprite.success).toBe(false);
  });
});
