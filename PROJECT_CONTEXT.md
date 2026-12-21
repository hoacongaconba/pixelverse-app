# PixelVerse — Living Project Context & Timeline (Single Source of Truth)

> **Hướng dẫn cho Agent / Dev ở mọi phiên làm việc mới:**
> Đọc file này đầu tiên (cùng [DESIGN.md](./DESIGN.md)) để nắm trọn 100% kiến trúc, quy định bắt buộc, lịch sử thay đổi theo thời gian và lệnh kiểm thử. **Mỗi khi hoàn thành một đợt thay đổi lớn, hãy cập nhật mục `6. Nhật ký thay đổi theo thời gian` ở cuối file này.**

---

## 1. Thông tin triển khai & Định danh dự án

- **Tên sản phẩm:** PixelVerse — Web & App Chơi Game Pixel Arcade All-in-One
- **Thư mục cục bộ:** `D:\Projects\pixelverse-app`
- **GitHub Repository (Public):** https://github.com/hoacongaconba/pixelverse-app (nhánh chính `main`, auto-deploy lên Vercel)
- **Live Production URL:** https://pixelverse-arcade.vercel.app
  - Domain cũ `https://pixelverse-app-pearl.vercel.app` đã cấu hình **308 Permanent Redirect** về domain chính thức trên.
- **Database Production:** Neon PostgreSQL (`pixelverse` / `soft-water-77440746`, AWS Asia Pacific Singapore, Free tier, dùng direct non-pooled `DATABASE_URL` cấu hình trong Vercel Env Vars — **không bao giờ lưu secret trong git**).
- **Database Local / CI:** SQLite (`prisma/schema.prisma`, `file:./dev.db`).
- **Tài khoản Demo dùng chung:** `demo@pixelverse.local` (1-Click Demo Login, tự động seed khi nhấn nút, bị khóa `403` các thao tác ghi đè hồ sơ/mật khẩu/sync).

---

## 2. Quy định bất di bất dịch (Hard Invariants — KHÔNG ĐƯỢC PHÁ VỠ)

### A. Kiến trúc & Next.js 15 / TypeScript
- **Strict TypeScript (`tsconfig.json`):** `strict: true`, `noUnusedLocals: true`, `noUnusedParameters: true`. Không để lại biến/import/tham số thừa, không dùng `any`, `@ts-ignore`, `console.log` trong `src/`.
- **Next.js 15 App Router:** Không bao giờ export helper từ file `src/app/api/**/route.ts` (chỉ export `GET/POST/PATCH/DELETE` và `dynamic`).
- **Dual-Schema Prisma:**
  - Local / CI: `prisma/schema.prisma` (SQLite)
  - Vercel Production: `prisma/schema.postgres.prisma` (PostgreSQL, có `binaryTargets = ["native", "rhel-openssl-3.0.x"]`, chạy tự động qua `npm run vercel-build`).
  - Mọi thay đổi model DB **bắt buộc đồng bộ cả 2 file schema**.
- **Tối giản dependency (Ponytail):** Giữ `dependencies` tối giản (hiện 8 gói runtime), ưu tiên API chuẩn Web/Node/Tailwind thay vì cài thư viện nặng.

### B. Bảo mật OWASP
- **Headers toàn cục (`next.config.ts`):** `Content-Security-Policy` (`default-src 'self'`, `object-src 'none'`, `frame-ancestors 'self'`), `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-origin`, `Strict-Transport-Security`, `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `poweredByHeader: false`.
- **Auth & Session (`src/lib/server/auth.ts`):** Mật khẩu hash bằng `crypto.scryptSync` + `timingSafeEqual`; cookie `HttpOnly`, `SameSite=Lax`, `Secure` (production), HS256 JWT; `SESSION_SECRET >= 32 ký tự` bắt buộc trong production.
- **API Guards (`src/lib/server/security.ts`):**
  - `assertSameOrigin(request)` chống CSRF (`403` nếu cross-origin) trên mọi route ghi (`POST/PATCH/DELETE`).
  - `readJsonWithLimit(request, maxBytes)` chống payload DoS (`413`).
  - `NO_STORE_HEADERS` (`Cache-Control: no-store`) trên toàn bộ endpoint auth/account/mutating.
  - Từ chối ký tự HTML `<`/`>` trong Zod schema (`displayName`, `sprite.title`).
- **Rate Limiter (`src/lib/server/rate-limit.ts`):** `authLimiter`, `scoreLimiter`, `spriteLimiter`, `coachLimiter`, `accountLimiter`.
- **Score Anti-Cheat (`src/lib/server/score-validator.ts`):** Xác thực điểm hợp lý theo từng game & thời lượng chơi trước khi ghi DB.
- **Demo Account Guard:** `isDemo === true` bị chặn `403` ở `/api/account/profile`, `/api/account/password`, `/api/account/sync`.

### C. UI/UX & Craft Floor (Neo-Arcade Midnight v2.0 — chi tiết ở [DESIGN.md](./DESIGN.md))
- **Tách font bắt buộc:**
  - `.pv-heading` (`Be Vietnam Pro` ExtraBold `800`) cho **mọi tiêu đề tiếng Việt** — vì `Silkscreen` không có glyph dấu tiếng Việt (tránh lỗi vỡ chữ `Ò, Á, Ú, Ạ, Ử, Ả, Ế`).
  - `.pv-display` (`Silkscreen`) chỉ dùng cho **chữ ASCII/tiếng Anh** (`PIXELVERSE`, tên 6 game, `PIXEL SPRITE STUDIO`, `GAME OVER`, nút `A/B`).
  - `.pv-tabular` (`JetBrains Mono`, `tabular-nums`) chỉ dùng cho **con số/điểm/giờ/FPS/hex**, không dùng cho chữ thường.
- **Phân cấp nút (One Primary CTA):** Chỉ 1–2 `.pv-btn-primary` nổi bật trên mỗi màn hình; tab active / bộ lọc / công cụ đang chọn dùng `.pv-btn-tonal`; nút phụ dùng `.pv-btn-secondary`.
- **Cấm tuyệt đối:** Không gradient text, không đặt nhãn eyebrow/kicker phía trên `<h1>`, không viền kẻ 1 cạnh trên hộp bo tròn, không dùng emoji làm icon UI (chỉ dùng `lucide-react` hoặc pixel SVG/Canvas), không đặt `html { scroll-behavior: smooth }` toàn cục.
- **Không dùng `content-visibility: auto` trên 6 thẻ `GameCard`** (từng làm mất hiển thị thẻ 4–6 khi cuộn nhanh/chụp full-page trên mobile).
- **Mobile & Responsive:**
  - Vùng chạm `>= 44×44px` trên toàn bộ nút/swatch/gamepad (`VirtualGamepad` có `setPointerCapture` & `onLostPointerCapture`).
  - `Navbar` desktop chuyển từ `lg:flex`; `MobileBottomNav` hiển thị ở `< lg` (cả Mobile lẫn Tablet dọc `768px`) có vạch chỉ báo active phía trên.
  - `ToastProvider` neo ở `top-20 right-4`; Footer desktop chừa `pr-48` tránh đè nút `Pixel Coach`.
  - Hỗ trợ cả Dark Mode (mặc định) và Light Mode đạt WCAG AA `>= 4.5:1`.

### D. Hiệu năng & Service Worker / PWA
- `next.config.ts` bật `experimental.optimizePackageImports: ['lucide-react']`.
- `/api/auth/me` trả sẵn `{ user, equipped }` trong 1 request duy nhất (không tạo waterfall sang `/api/account/stats`).
- `SwrSingleflightCache` (`src/lib/server/cache.ts`): **Không bao giờ cache lỗi hoặc dữ liệu fallback**.
- `public/sw.js`: Loại trừ `/api/`, `/account`, `/login`, `/register` khỏi cache HTML; chỉ fallback sang `/offline.html` khi `request.mode === 'navigate'`.
- Không dùng `Date.now()` trực tiếp làm initial state của React render (tránh lỗi hydration `#418`; luôn khởi tạo `null` và set trong `useEffect`).

---

## 3. Cấu trúc dự án hiện tại

```text
D:\Projects\pixelverse-app\
├── DESIGN.md                        # Hệ thống thiết kế Neo-Arcade Midnight v2.0
├── PROJECT_CONTEXT.md               # File này — bộ nhớ trung tâm & nhật ký dự án
├── README.md                        # Giới thiệu & Quick Start
├── next.config.ts                   # OWASP headers + optimizePackageImports
├── tsconfig.json                    # strict + noUnusedLocals + noUnusedParameters
├── vercel.json                      # Cấu hình build Vercel
├── capacitor.config.ts              # Cấu hình Mobile App (Capacitor 7)
├── playwright.config.ts             # E2E Desktop (1280), Tablet (768), Mobile (375)
├── prisma/
│   ├── schema.prisma                # SQLite (local/CI)
│   ├── schema.postgres.prisma       # Neon PostgreSQL (production)
│   └── seed.ts                      # Seed tài khoản Arcade Demo + dữ liệu mẫu
├── public/
│   ├── manifest.webmanifest         # PWA manifest
│   ├── sw.js                        # Offline Service Worker (an toàn auth)
│   ├── offline.html                 # Trang fallback ngoại tuyến
│   └── icons/{icon-192,icon-512}.svg
├── src/
│   ├── app/
│   │   ├── layout.tsx, globals.css, loading.tsx, icon.svg, page.tsx
│   │   ├── play/[slug]/page.tsx     # Sân chơi Canvas 60 FPS
│   │   ├── studio/page.tsx          # Pixel Sprite Studio 16×16 / 32×32
│   │   ├── daily/page.tsx           # Thử thách hạt giống UTC hàng ngày
│   │   ├── leaderboard/page.tsx     # BXH Tổng Arcade RP & từng game
│   │   ├── achievements/page.tsx    # 18 huy hiệu thành tựu (+50 RP mỗi huy hiệu)
│   │   ├── account/page.tsx         # Hồ sơ, thống kê, đồng bộ Cloud
│   │   ├── login/page.tsx, register/page.tsx
│   │   └── api/                     # 16 route handlers (health, auth/*, account/*, scores, sprites/*, daily, ai/coach)
│   ├── components/
│   │   ├── layout/                  # AppShell, Navbar, MobileBottomNav, CommandSearch, ThemeToggle, PwaInstallBanner, ScrollToTop
│   │   ├── arcade/                  # GameCard, GameCanvasStage, VirtualGamepad
│   │   ├── ai/                      # AiCoachDrawer (0 API key grounded coach)
│   │   ├── features/                # HomeClient, PlayClient, StudioClient, DailyClient, LeaderboardClient, AchievementsClient, AccountClient, LoginClient, RegisterClient
│   │   └── ui/                      # PixelCoverArt, SpritePreview, ScoreSparklineSvg, ConfirmDialog, ToastProvider, rank-badge.ts
│   ├── data/                        # games-catalog.ts (6 game), achievements-catalog.ts (18), preset-sprites.ts (6)
│   ├── hooks/                       # useAuth, useLocalArcadeStore, useTheme, useGameContext
│   └── lib/
│       ├── pixel-engine/            # types, seeded-rng, game-loop, input-manager, chiptune, sprite-renderer
│       ├── games/                   # neon-serpent, astro-blaster, block-forge, dungeon-dash, sky-hopper, brick-nova, registry
│       ├── studio/pixel-canvas.ts   # Lõi vẽ pixel, flood-fill, mirror X/Y, undo/redo, PNG export
│       ├── progression/             # achievements.ts, daily.ts (+ formatUtcCountdown)
│       ├── server/                  # prisma, auth (+ resolveEquippedSprites), cache, rate-limit, security, score-validator, leaderboard, coach, demo
│       └── validation/schemas.ts    # Toàn bộ Zod schema
├── tests/                           # 9 file Vitest (29 unit/API/security tests)
├── e2e/                             # 2 file Playwright (24 E2E tests đa màn hình + bảo mật live)
└── docs/                            # architecture.md, deployment.md, git-workflow.md, superpowers/{specs,plans}
```

---

## 4. Lưu ý môi trường máy cục bộ & Lệnh kiểm thử chuẩn

- **Shell trên máy:** Windows PowerShell 5.1 (không dùng `&&` hay `||`; dùng `;` và kiểm tra `$LASTEXITCODE`).
- **Playwright Chrome:** Ổ `C:\` dung lượng trống thấp nên chạy Playwright bằng Chrome cài sẵn trên máy qua biến môi trường `PLAYWRIGHT_CHANNEL=chrome` (0 MB tải thêm).
- **Cổng E2E:** `playwright.config.ts` trỏ mặc định `http://127.0.0.1:3105`.

### Bộ lệnh xác minh trước mọi lần push
```powershell
Set-Location "D:\Projects\pixelverse-app"
npm run typecheck
npm test
npm run build
```

### Chạy 24 ca kiểm thử Playwright E2E (trên bản build production)
```powershell
# Mở server production cổng 3105 rồi chạy:
$env:PLAYWRIGHT_CHANNEL = "chrome"
npx playwright test
```

---

## 5. Bài học & Lỗi từng gặp (để không lặp lại)

1. **`Silkscreen` bị vỡ dấu tiếng Việt:** Đã giải quyết hoàn toàn bằng `.pv-heading` (`Be Vietnam Pro 800`) cho tiếng Việt và giữ `.pv-display` riêng cho chữ ASCII.
2. **`content-visibility: auto` làm trắng/đen thẻ game trên mobile:** Đã xóa bỏ trên 6 thẻ `GameCard`.
3. **Hydration error `#418` ở `/daily`:** Do `Date.now()` trong `useState` khởi tạo khác giữa SSR và client → luôn set `null` ban đầu rồi cập nhật trong `useEffect`.
4. **Service Worker cache nhầm HTML trang đăng nhập/hồ sơ:** Đã loại trừ `/account`, `/login`, `/register` trong `public/sw.js` và khóa bằng test hồi quy trong `tests/review-focus.test.ts`.
5. **Mobile `AiCoachDrawer` nút Gửi bị tràn trên 375px:** Đã cố định `h-[100dvh]`, `min-h-0 flex-1`, `shrink-0` footer, `min-w-0` input.
6. **Tablet `768px` bị chật Navbar:** Đã chuyển thanh nav ngang sang `lg:flex` và dùng `MobileBottomNav` cho `< lg`.
7. **Playwright test tay cầm cảm ứng bị race condition trên `mobile-chrome`:** Đã kiểm tra `aria-pressed` sau `networkidle` trước khi click toggle.

---

## 6. Nhật ký thay đổi theo thời gian (Chronological Changelog)

| Commit | Ngày | Nội dung chính |
| :--- | :--- | :--- |
| `b4e0348` | 2026-12-15 | Khởi tạo dự án Next.js 15, Dual-Schema Prisma (SQLite + Postgres), cấu hình OWASP, Capacitor 7, GitHub Actions CI, `/api/health`. |
| `352d8a3` | 2026-12-15 | Xây dựng lõi Pixel Engine tất định (seeded RNG, fixed-timestep 60Hz loop, input manager, Web Audio 8-bit chiptune, sprite renderer). |
| `4deb61b` | 2026-12-16 | Hoàn thiện 3 game đầu: **Neon Serpent DX**, **Astro Blaster 198X**, **Block Forge**. |
| `ce7f6ab` | 2026-12-16 | Hoàn thiện 3 game tiếp: **Dungeon Dash**, **Sky Hopper**, **Brick Nova** và catalog chuẩn hóa. |
| `12c9597` | 2026-12-16 | Xây dựng lõi Pixel Sprite Studio, 18 thành tựu Arcade RP và hệ thống Daily Seed UTC. |
| `0d25faa` | 2026-12-16 | Hoàn thiện 16 API route, OWASP Auth (`scryptSync` + HS256), BXH, Anti-Cheat, Demo 1 chạm, Sync Cloud có bảo vệ và AI Pixel Coach 0 API key. |
| `95c5507` | 2026-12-16 | Xây dựng Neo-Arcade UI Shell, trang chủ Arcade Hub và sân chơi Canvas 60 FPS có tay cầm ảo. |
| `0f62970` | 2026-12-16 | Xây dựng đầy đủ các trang `/studio`, `/daily`, `/leaderboard`, `/achievements`, `/account`, `/login`, `/register`. |
| `973e533` | 2026-12-16 | Bổ sung Offline PWA (`manifest.webmanifest`, `sw.js`, `offline.html`, icon SVG). |
| `7e29e45` | 2026-12-16 | Bổ sung Playwright E2E Desktop/Mobile, test Review Focus, vá lỗi SW/hydration/mobile overflow và deploy lần đầu lên GitHub + Neon + Vercel. |
| `4e3ff41` | 2026-12-20 | Siết bảo mật (CSP, COOP, CORP, CSRF 403, 413 payload cap, `accountLimiter`, chặn `<`/`>`), tối ưu responsive đa màn hình (360/375/667×375/768/1280/1920), mở rộng 24 test E2E và đổi domain chính thức sang `https://pixelverse-arcade.vercel.app`. |
| `c32d93e` | 2026-12-21 | Nâng cấp giao diện **Neo-Arcade Midnight v2.0** (`impeccable` + `ui-ux-pro-max`): sửa lỗi font tiếng Việt, phân cấp 1 Primary CTA + tonal tabs, Hero tủ máy Arcade tương tác, Bento Daily/Studio, nền caro Studio, đồng bộ Light/Dark. |
| `8d1abfc` | 2026-12-21 | Truy quét code rác & tối ưu hiệu năng (`ponytail` + `vercel-labs/react-best-practices`): khử waterfall `/api/auth/me` (gộp `equipped`), song song hóa `Promise.all` ghi thành tựu, bật `optimizePackageImports: ['lucide-react']`, memo hóa `useLocalArcadeStore`, gộp helper trùng lặp, bật vĩnh viễn `noUnusedLocals` & `noUnusedParameters`. |
| `1bbbae2` | 2026-12-21 | Thêm file bộ nhớ trung tâm `PROJECT_CONTEXT.md` + gắn liên kết vào `README.md`. |
| *(latest)* | 2026-12-21 | Bổ sung đăng nhập/đăng ký OAuth 2.0 + PKCE S256 cho **Google, GitHub, Discord, Facebook** (`OAuthAccount` trên cả 2 schema Prisma, `/api/auth/providers`, `/api/auth/oauth/[provider]`, `/callback`), cơ chế **tự động ẩn nút khi chưa gắn key** trên `/login` & `/register`, 4 bộ test `tests/oauth.test.ts` (33/33 Vitest + 24/24 E2E PASS). |
