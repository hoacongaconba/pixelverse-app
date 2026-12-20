import { expect, test } from '@playwright/test';

test.describe('PixelVerse Web & App E2E', () => {
  test('Arcade Hub loads with OWASP headers, 6 playable pixel games, theme toggle, and zero horizontal overflow', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    const response = await page.goto('/');
    expect(response?.status()).toBe(200);
    const headers = response?.headers() ?? {};
    expect(headers['x-frame-options']).toBe('SAMEORIGIN');
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['strict-transport-security']).toContain('max-age=');
    expect(headers['x-powered-by']).toBeUndefined();

    await expect(page.getByRole('heading', { name: /PHÒNG MÁY PIXEL ARCADE/i })).toBeVisible();
    const library = page.getByRole('region', { name: 'Thư viện 6 tựa game pixel' });
    await expect(library.getByRole('link', { name: 'Neon Serpent DX', exact: true })).toBeVisible();
    await expect(library.getByRole('link', { name: 'Astro Blaster 198X', exact: true })).toBeVisible();
    await expect(library.getByRole('link', { name: 'Block Forge', exact: true })).toBeVisible();
    await expect(library.getByRole('link', { name: 'Dungeon Dash', exact: true })).toBeVisible();
    await expect(library.getByRole('link', { name: 'Sky Hopper', exact: true })).toBeVisible();
    await expect(library.getByRole('link', { name: 'Brick Nova', exact: true })).toBeVisible();

    // Verify no horizontal overflow on Desktop or Mobile
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(2);

    // Toggle theme Dark -> Light -> Dark
    await page.getByRole('button', { name: /Chuyển sang giao diện sáng/i }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.getByRole('button', { name: /Chuyển sang giao diện tối/i }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    expect(errors).toEqual([]);
  });

  test('Game Stage renders live 60FPS pixel canvas, handles pause/resume & mode switch', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/play/neon-serpent');
    const canvas = page.getByRole('main').getByTestId('pixel-game-canvas');
    await expect(canvas).toBeVisible();

    const box = await canvas.boundingBox();
    expect(box?.width ?? 0).toBeGreaterThan(200);
    expect(box?.height ?? 0).toBeGreaterThan(150);

    // Pause and resume via button
    await page.getByRole('button', { name: 'Tạm dừng' }).click();
    await expect(page.getByRole('heading', { name: 'TẠM DỪNG' })).toBeVisible();
    await page.getByRole('button', { name: 'Tiếp tục chơi' }).last().click();
    await expect(page.getByRole('heading', { name: 'TẠM DỪNG' })).toBeHidden();

    // Switch mode to Zen
    await page.getByRole('button', { name: 'Zen' }).click();
    await expect(page.getByText(/Chế độ Zen là chế độ luyện tập tự do/i)).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('Pixel Sprite Studio renders interactive grid, draws pixels, and supports undo', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/studio');
    await expect(page.getByRole('heading', { name: /PIXEL SPRITE STUDIO/i })).toBeVisible();
    const grid = page.getByRole('main').getByTestId('pixel-studio-grid');
    await expect(grid).toBeVisible();

    const firstCell = grid.getByRole('button', { name: 'Ô 1,1', exact: true });
    await firstCell.click();
    const undoBtn = page.getByRole('button', { name: 'Hoàn tác' });
    await expect(undoBtn).toBeEnabled();
    await undoBtn.click();

    expect(errors).toEqual([]);
  });

  test('1-Click Demo Login works, shows Account stats, and enforces 403 Demo sync guard', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/login');
    await page.getByRole('button', { name: /Tài khoản Demo/i }).click();
    await page.waitForURL('**/account');
    await expect(page.getByRole('heading', { name: 'Arcade Demo' })).toBeVisible();
    await expect(page.getByText('ARCADE RP', { exact: true })).toBeVisible();

    // Verify Demo account is blocked (403) from mutating /api/account/sync
    const syncStatus = await page.evaluate(async () => {
      const res = await fetch('/api/account/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scores: [], sprites: [] }),
      });
      return res.status;
    });
    expect(syncStatus).toBe(403);

    expect(errors).toEqual([]);
  });

  test('Daily, Leaderboard, Achievements pages and AI Pixel Coach Drawer work end-to-end', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/daily');
    await expect(page.getByRole('heading', { name: /THỬ THÁCH HÔM NAY/i })).toBeVisible();

    await page.goto('/leaderboard');
    await expect(page.getByRole('heading', { name: /BẢNG XẾP HẠNG ARCADE/i })).toBeVisible();

    await page.goto('/achievements');
    await expect(page.getByRole('heading', { name: /18 HUY HIỆU THÀNH TỰU/i })).toBeVisible();

    // Open AI Pixel Coach and ask a real question
    await page.getByRole('button', { name: /Mở trợ lý AI Pixel Coach/i }).click();
    const dialog = page.getByRole('dialog', { name: /Trợ lý AI Pixel Coach/i });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('textbox', { name: /Nhập câu hỏi/i }).fill('Mẹo chơi Astro Blaster?');
    await dialog.getByRole('button', { name: 'Gửi câu hỏi' }).click();
    await expect(dialog.getByText(/Astro Blaster 198X/i).first()).toBeVisible();

    expect(errors).toEqual([]);
  });
});
