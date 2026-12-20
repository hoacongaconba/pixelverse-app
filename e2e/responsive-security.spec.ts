import { expect, test } from '@playwright/test';

const ROUTES = [
  '/',
  '/play/neon-serpent',
  '/play/astro-blaster',
  '/studio',
  '/daily',
  '/leaderboard',
  '/achievements',
  '/login',
  '/register',
];

test.describe('Multi-Screen Responsive & Security Verification', () => {
  test('verifies full OWASP security headers, no-store on auth, CSRF 403, and 413 payload cap', async ({
    request,
    baseURL,
  }) => {
    const homeRes = await request.get('/');
    expect(homeRes.status()).toBe(200);
    const h = homeRes.headers();
    expect(h['content-security-policy']).toContain("default-src 'self'");
    expect(h['content-security-policy']).toContain("object-src 'none'");
    expect(h['cross-origin-opener-policy']).toBe('same-origin');
    expect(h['cross-origin-resource-policy']).toBe('same-origin');
    expect(h['strict-transport-security']).toContain('max-age=');
    expect(h['x-frame-options']).toBe('SAMEORIGIN');
    expect(h['x-content-type-options']).toBe('nosniff');
    expect(h['permissions-policy']).toContain('camera=()');
    expect(h['x-powered-by']).toBeUndefined();

    const meRes = await request.get('/api/auth/me');
    expect(meRes.status()).toBe(200);
    expect(meRes.headers()['cache-control']).toContain('no-store');

    // Cross-site Origin must be rejected with 403
    const csrfRes = await request.post(`${baseURL}/api/ai/coach`, {
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://evil-attacker.example',
      },
      data: { message: 'hello' },
    });
    expect(csrfRes.status()).toBe(403);

    // Oversized JSON body must be rejected with 413
    const hugeRes = await request.post(`${baseURL}/api/ai/coach`, {
      headers: { 'Content-Type': 'application/json' },
      data: { message: 'a'.repeat(12_000) },
    });
    expect(hugeRes.status()).toBe(413);
  });

  test('all 9 routes have zero horizontal overflow and zero page errors across current viewport', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    for (const route of ROUTES) {
      const res = await page.goto(route);
      expect(res?.status(), `Route ${route} should return 200`).toBe(200);

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `Horizontal overflow detected on ${route}`).toBeLessThanOrEqual(2);
    }

    expect(errors).toEqual([]);
  });

  test('small phone (360x740), mobile landscape (667x375), and ultrawide (1920x1080) fit cleanly', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    const viewports = [
      { name: 'small-phone', width: 360, height: 740 },
      { name: 'mobile-landscape', width: 667, height: 375 },
      { name: 'ultrawide', width: 1920, height: 1080 },
    ];

    for (const vp of viewports) {
      await page.setViewportSize({ width: vp.width, height: vp.height });

      for (const route of ['/', '/play/neon-serpent', '/studio', '/leaderboard']) {
        await page.goto(route);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow, `Overflow on ${route} at ${vp.name} (${vp.width}x${vp.height})`).toBeLessThanOrEqual(2);

        if (route === '/play/neon-serpent') {
          const canvas = page.getByRole('main').getByTestId('pixel-game-canvas');
          await expect(canvas).toBeVisible();
          const box = await canvas.boundingBox();
          expect(box?.width ?? 0).toBeGreaterThan(180);
          expect(box?.width ?? 0).toBeLessThanOrEqual(vp.width);
        }
      }
    }

    // Verify touch targets on 360px small phone Studio swatches >= 40px
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/studio');
    const firstSwatch = page.getByRole('button', { name: 'Chọn màu #F59E0B' });
    const swatchBox = await firstSwatch.boundingBox();
    expect(swatchBox?.height ?? 0).toBeGreaterThanOrEqual(42);
    expect(swatchBox?.width ?? 0).toBeGreaterThanOrEqual(42);

    // Verify VirtualGamepad touch toggle & button size on 360px phone
    await page.goto('/play/neon-serpent', { waitUntil: 'networkidle' });
    const padToggle = page.getByRole('button', { name: 'Ẩn hiện tay cầm cảm ứng' });
    const gamepad = page.getByLabel('Tay cầm điều khiển cảm ứng');
    if ((await padToggle.getAttribute('aria-pressed')) !== 'true') {
      await padToggle.click();
    }
    await expect(gamepad).toBeVisible();
    const upBtnBox = await gamepad.getByRole('button', { name: 'Lên' }).boundingBox();
    expect(upBtnBox?.height ?? 0).toBeGreaterThanOrEqual(44);
    expect(upBtnBox?.width ?? 0).toBeGreaterThanOrEqual(44);

    expect(errors).toEqual([]);
  });
});
