# PixelVerse — Bản Đặc tả Thiết kế Hoàn chỉnh (Design Spec — Đã qua Builder Check)

**Ngày:** 2026-12-15  
**Thư mục dự án:** `D:\Projects\pixelverse-app`  
**Repo GitHub mục tiêu:** `https://github.com/hoacongaconba/pixelverse-app` (Public, tài khoản cá nhân để Vercel Hobby tự động auto-deploy)  
**Design System:** Neo-Arcade Midnight (Dark OLED `#07080F` + Neon Amber `#F59E0B` & Mint `#10B981`, kèm Light Mode đạt chuẩn WCAG AA ≥ 4.5:1)

---

## 1. Mục tiêu & Lý do (Intent & Why)

Xây dựng một nền tảng **Web & App Chơi Game Pixel hoàn chỉnh ("PixelVerse")** chạy mượt trên Desktop Web, Mobile Web/PWA (cài như App & chơi được offline) và Capacitor Android/iOS — kết tinh toàn bộ bài học kỹ thuật, bảo mật, tối ưu máy yếu và UX từ 3 hội thoại trước (`5215db88`, `e37044fd`, `6ca23a35`).

Mọi tựa game hiển thị đều là **100% game pixel gốc, hợp pháp, chơi trọn vẹn ngay lập tức**: không nhúng ROM lậu, không thẻ game mồi/sắp ra mắt, không bắt nhập API key trả phí, siêu nhẹ RAM/GPU cho máy cấu hình yếu và điện thoại.

---

## 2. Phạm vi: Goals, Non-Goals & Anti-Goals

### Goals
1. **6 Tựa Game Pixel Gốc 100% Chơi Thật** chạy trên chung 1 lõi Canvas 2D pixel (`image-rendering: pixelated`) + bộ tổng hợp âm thanh 8-bit Web Audio API (`chiptune.ts`):
   - `neon-serpent` (**Neon Serpent DX**): Rắn pixel có Dash tăng tốc, trái cây nhân combo, cổng dịch chuyển, tường chướng ngại vật tăng dần theo cấp.
   - `astro-blaster` (**Astro Blaster 198X**): Bắn phi thuyền màn hình dọc, nhiều đội hình quái, nâng cấp Đạn đôi / Khiên / Laser, Boss sau mỗi 3 đợt, hỗ trợ **Skin phi thuyền vẽ từ Pixel Studio**.
   - `block-forge` (**Block Forge**): Xếp gạch SRS có Ghost Piece, Hold giữ khối, xem trước 3 khối, thưởng Combo/Tetris/Hard Drop, tốc độ tăng dần.
   - `dungeon-dash` (**Dungeon Dash**): Roguelike hầm ngục top-down sinh màn theo seed: thu thập chìa khóa & rương, né bẫy gai, lướt Dash có cooldown, quái tuần tra, hỗ trợ **Skin nhân vật Hero từ Pixel Studio**.
   - `sky-hopper` (**Sky Hopper**): Platformer/Endless Runner pixel nhảy kép (Double Jump), đồng xu/khiên, chu kỳ chuyển bầu trời Ngày → Hoàng hôn → Đêm Neon, hỗ trợ **Skin nhân vật Hero từ Pixel Studio**.
   - `brick-nova` (**Brick Nova**): 8 màn phá gạch thiết kế tay với gạch giáp/gạch nổ/vật phẩm rơi (Multiball ×3, thanh mở rộng, tia laser, bóng lửa).
2. **Pixel Sprite Studio (`/studio`):** Trình vẽ pixel 16×16 & 32×32 (bút, tẩy, tô màu BFS flood-fill, đối xứng X/Y, bảng màu Retro, Undo/Redo tối đa 40 bước, xuất PNG, lưu Local/Cloud, trang bị làm Avatar, Skin Phi thuyền hoặc Skin Nhân vật Hero).
3. **Thử thách Hàng ngày (`/daily`):** Xoay vòng xác định theo ngày UTC bằng Mulberry32 PRNG, đếm ngược reset `00:00 UTC`, bảng xếp hạng ngày riêng.
4. **Bảng xếp hạng, 18 Thành tựu & Đồng bộ Cloud/Offline:** Bảng xếp hạng từng game + Bảng xếp hạng Tổng Arcade, 18 thành tựu mở khóa thật, lưu offline/khách (`localStorage`) + tài khoản thật (`scryptSync` + `HttpOnly` cookie) + Demo 1 chạm (`demo@pixelverse.local`) + Đồng bộ lên Cloud an toàn.
5. **AI Pixel Coach Zero-Key (`AiCoachDrawer` + `/api/ai/coach`):** Tự nhận ngữ cảnh game đang mở, tư vấn mẹo chơi/phím tắt/gợi ý game dựa 100% trên dữ liệu thật trong DB & catalog, không cần API key (tự nâng cấp nếu có `GEMINI_API_KEY`).
6. **Trải nghiệm Web + App thật:** PWA cài đặt được (`manifest.webmanifest`, `sw.js`, `offline.html`, `PwaInstallBanner`), Capacitor 7 (`capacitor.config.ts` hosted `server.url`), `MobileBottomNav` (5 tab ≥ 48px), `VirtualGamepad` (D-Pad + A/B cảm ứng) + Bàn phím + Web Gamepad API.
7. **Bảo mật OWASP & Kiểm thử 3 lớp:** Security headers, Zod, score sanity validator, rate limiter, Vitest (Unit + API/Security), Playwright E2E (Desktop 1280×800 & Mobile 375×812), GitHub Actions CI xanh trên SQLite, deploy 1 click Vercel + Neon PostgreSQL.

### Non-Goals
- Chơi mạng WebSocket thời gian thực / phòng PvP (để sang Đợt 2 nếu cần).
- Giả lập ROM (NES/SNES/GBA) hay cào game từ trang ngoài.
- Cài thư viện game/chart nặng (Phaser, PixiJS, Recharts, Chart.js).

### Anti-Goals (Coi như thất bại dù code chạy)
- Thẻ game trống ảnh, vỡ ảnh hoặc chấm tròn chung chung thay cho pixel cover art.
- Hiệu ứng nặng GPU (`blur-[130px]`) hoặc rò rỉ `requestAnimationFrame` / `AudioContext` khi đổi trang.
- Bấm phím mũi tên / Space làm cuộn trang khi đang chơi; nút cảm ứng mobile khó bấm hoặc bị Toast che khuất.
- Export hàm helper trong `src/app/api/**/route.ts`, cache lỗi fallback vào SWR cache, hoặc đặt `html { scroll-behavior: smooth }` phá scroll restoration của Next.js App Router.

---

## 3. Phương án Kiến trúc Đã Chọn

- **Đã chốt (Phương án A):** 1 codebase thống nhất **Next.js 15 Full-stack (App Router, React 19, TS strict, Tailwind v4) + PWA Offline + Capacitor 7 (`server.url`) + Prisma Dual-Schema (SQLite local/CI + Neon PostgreSQL prod)**.
- **Đã loại:** Phương án B (tách 2 repo FE/BE — dư thừa độ phức tạp CORS/proxy/2 lần deploy) và Phương án C (Electron `.exe` — tốn ~150MB RAM/cửa sổ, trái tiêu chí máy yếu).

---

## 4. 7 Quyết định Kiến trúc Đã Chốt Sau Bước Kiểm Duyệt (*Builder Check Calls*)

> [!IMPORTANT]
> Trong quá trình kiểm tra độc lập (*Builder Check*), tác nhân kiểm duyệt đã phát hiện 7 điểm có thể gây mâu thuẫn khi lập kế hoạch. Toàn bộ 7 điểm đã được chốt rõ ràng dưới đây (đánh dấu rõ là đề xuất kỹ thuật của tôi để bạn kiểm tra nhanh):

1. **Thống nhất chế độ chơi (`GameMode`) cho cả 6 game *(My call)*:**
   - Mọi tựa game đều dùng chung `GameMode = 'normal' | 'hard' | 'daily' | 'zen'`.
   - `normal` (chuẩn xếp hạng), `hard` (nhanh/khó hơn, nhân 1.5× điểm, xếp hạng riêng), `daily` (hạt giống UTC hôm nay, xếp hạng ngày), và `zen` (thư giãn/luyện tập — ví dụ Rắn không tường, Xếp gạch tốc độ chậm — **chơi tự do, không tính lên bảng xếp hạng cạnh tranh**).
2. **Công thức Bảng xếp hạng Tổng (Global) & Chống spam Top 10 *(My call)*:**
   - **Bảng xếp hạng từng game / từng ngày (`GET /api/scores?game=<slug>&mode=...`)**: Hiển thị **duy nhất 1 điểm cao nhất của mỗi người chơi** (khử trùng theo `userId`, hòa điểm ưu tiên đạt trước) để 1 người không chiếm hết Top 10.
   - **Bảng xếp hạng Tổng Arcade (`GET /api/scores?game=global`)**: Tính bằng **Điểm Xếp Hạng Arcade (Arcade RP)** = tổng điểm chuẩn hóa của 6 game (mỗi game tối đa `1.000 RP` tính theo tỉ lệ so với mốc chuẩn của game đó) + `(Số thành tựu × 50 RP)`. Công bằng giữa các game có thang điểm khác nhau.
3. **Quy tắc Thử thách Hàng ngày (`Daily Challenge`) *(My call)*:**
   - Cho phép **chơi lại không giới hạn trong ngày UTC hiện tại** và giữ điểm cao nhất trong ngày (tạo cảm giác arcade hấp dẫn, không khóa cứng nếu lỡ bấm nhầm).
   - `POST /api/scores` với `mode === 'daily'` **bắt buộc** `dailyKey === todayUtcKey` (từ chối ngày quá khứ/tương lai bằng `400`). Khi đồng bộ điểm offline cũ qua `/api/account/sync`, bản ghi daily đã qua ngày UTC sẽ tự lưu thành `mode: 'normal'` để không làm sai lệch bảng xếp hạng ngày cũ.
4. **Phạm vi Quản lý Tài khoản & Quyền `ADMIN` cho v1 *(My call)*:**
   - Bổ sung 2 endpoint thật trên `/account`: `PATCH /api/account/profile` (đổi tên hiển thị) và `POST /api/account/password` (xác minh mật khẩu cũ bằng `scryptSync` rồi cập nhật).
   - Tài khoản Demo (`demo@pixelverse.local`) bị chặn cứng **`403 Forbidden`** ở 3 route: `POST /api/account/sync`, `PATCH /api/account/profile`, `POST /api/account/password`.
   - Giữ `User.role` (`USER | ADMIN`) trong schema và cho phép `ADMIN` xóa sprite cộng đồng vi phạm qua `DELETE /api/sprites/[id]` (chưa cần trang `/admin` riêng ở v1 để giữ gọn).
5. **Hàng đợi Offline & Chống gian lận Thành tựu khi Sync *(My call)*:**
   - `useLocalArcadeStore` giữ đồng thời bộ đệm cục bộ + hàng đợi chưa đồng bộ (`pendingSync`, giới hạn trần 50 mục) cho cả Khách lẫn người dùng đã đăng nhập khi chơi lúc mất mạng, kèm nút *"Đồng bộ lên Cloud"* rõ ràng.
   - **Chống gian lận tuyệt đối:** `POST /api/account/sync` **KHÔNG tin mảng `achievements[]` từ client** — server tự chạy bộ thẩm định thành tựu dựa trên các `ScoreRecord` hợp lệ (đã qua `score-validator`) và `PixelSprite` thật trong DB để mở khóa thành tựu.
6. **Phạm vi bàn giao Capacitor 7 & Offline trên Mobile *(My call)*:**
   - Đóng gói sẵn `capacitor.config.ts` (chế độ hosted `server.url` đọc `CAPACITOR_SERVER_URL`, fallback `webDir: 'public'`) + script `npm run cap:sync` + hướng dẫn build APK chi tiết trong `docs/deployment.md`. **Không commit** 2 thư mục binary nặng `android/` và `ios/` vào Git (để trong `.gitignore`, sinh tự động khi build APK).
   - Trải nghiệm cài đặt App và chạy offline 100% được bảo đảm trực tiếp bởi **PWA Service Worker (`public/sw.js`)**.
7. **Trang bị Sprite Cộng đồng & Mở rộng `hero` Skin *(My call)*:**
   - Thêm cột `activeHeroSpriteId` vào `UserPreference` (song song `activeAvatarSpriteId` và `activeShipSpriteId`).
   - Tổng quát hóa tham số engine thành `customSkinPixels?: string[] | null` để **Astro Blaster** dùng `activeShipSpriteId`, còn **Dungeon Dash** & **Sky Hopper** dùng `activeHeroSpriteId`.
   - Người chơi được phép trang bị **Sprite của chính mình HOẶC bất kỳ Sprite cộng đồng công khai nào (`isPublic: true`)**; nếu tác giả gốc xóa/ẩn sprite về sau, game tự fallback mượt về sprite mặc định không bao giờ lỗi.

---

## 5. Ràng buộc Kỹ thuật & Bảo mật Bắt buộc

1. **Runtime:** Node `v22.16.0`, `npm`, TypeScript `strict: true`, Next.js `15.5.x`, React `19`, Tailwind CSS `v4`, Prisma `v6`, Zod, `lucide-react`, Vitest `v3`, Playwright.
2. **Prisma Dual-Schema:**
   - `prisma/schema.prisma`: `provider = "sqlite"` (`file:./dev.db`) dùng cho local dev & GitHub Actions CI.
   - `prisma/schema.postgres.prisma`: `provider = "postgresql"`, `binaryTargets = ["native", "rhel-openssl-3.0.x"]` dùng trong `npm run vercel-build` (`prisma generate --schema=prisma/schema.postgres.prisma && prisma db push --schema=prisma/schema.postgres.prisma --skip-generate && next build`).
3. **Auth & Bảo mật OWASP:**
   - `scryptSync` + 16-byte salt + `timingSafeEqual`; cookie `pv_session` HS256 (`HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` ở prod, 7 ngày).
   - `SESSION_SECRET` bắt buộc `>= 32` ký tự ở `NODE_ENV === 'production'` (ném lỗi cứng nếu thiếu).
   - Rate limiter sliding-window (`maxBuckets = 2000`): Auth `20/phút`, Scores `30/phút`, Sprites `20/phút`, AI Coach `25/phút`.
   - OWASP headers trong `next.config.ts`: `poweredByHeader: false`, HSTS, `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`.
   - `src/app/api/**/route.ts` **chỉ export HTTP handlers** (`GET`, `POST`, `PATCH`, `DELETE`) và route config; toàn bộ helper nằm trong `src/lib/server/`.
4. **Hiệu năng & Pixel Engine:**
   - Vòng lặp fixed-timestep `60Hz` (`dt` kẹp tối đa `50ms`), tự động Pause khi `document.hidden === true`, dọn `cancelAnimationFrame` + đóng `AudioContext` khi unmount.
   - `ctx.imageSmoothingEnabled = false` + `image-rendering: pixelated`.
   - Memoize toàn bộ React Context (`useCallback`/`useMemo`), không đặt `html { scroll-behavior: smooth }`, đặt `ToastProvider` ở `top-20 right-4`, `sw.js` chỉ fallback `/offline.html` khi `request.mode === 'navigate'`.
5. **Hệ thống màu & Typography (`DESIGN.md`):**
   - **Dark Mode (Neo-Arcade Midnight):** nền `#07080F`, bề mặt `#101322`, chữ chính `#F8FAFC`, accent chính Amber `#F59E0B` (nút chữ tối `#09090B` ≥ 10:1), phụ Mint `#10B981`.
   - **Light Mode:** nền `#F8F9FC`, bề mặt `#FFFFFF`, chữ chính `#0F172A`, accent nút chính `#B45309` (chữ trắng ≥ 5.0:1), phụ `#047857` (≥ 5.4:1).
   - Fonts Google: `Be Vietnam Pro` (tiếng Việt), `Silkscreen` (tiêu đề/nhãn pixel), `JetBrains Mono` (`tabular-nums`). 0 emoji làm icon UI.

---

## 6. Mô hình Dữ liệu (Prisma Dual-Schema)

5 bảng đồng bộ 100% giữa SQLite và PostgreSQL:
- **`User`**: `id`, `email @unique`, `username @unique`, `displayName`, `passwordHash`, `role ("USER"|"ADMIN")`, `isDemo`, `createdAt`, `updatedAt`.
- **`ScoreRecord`**: `id`, `userId`, `gameSlug`, `mode ("normal"|"hard"|"daily")`, `score`, `level`, `durationSec`, `dailyKey?`, `clientRefId?`, `createdAt` — `@@unique([userId, clientRefId])`, index `(gameSlug, mode, score)` & `(dailyKey, score)`.
- **`AchievementUnlock`**: `id`, `userId`, `achievementCode`, `unlockedAt` — `@@unique([userId, achievementCode])`.
- **`PixelSprite`**: `id`, `userId`, `title`, `size (16|32)`, `pixelsJson`, `category ("avatar"|"ship"|"hero"|"art")`, `isPublic`, `clientRefId?`, `createdAt`, `updatedAt` — `@@unique([userId, clientRefId])`.
- **`UserPreference`**: `id`, `userId @unique`, `theme`, `crtFilter`, `soundEnabled`, `soundVolume`, `controlLayout`, `activeAvatarSpriteId?`, `activeShipSpriteId?`, `activeHeroSpriteId?`, `updatedAt`.

---

## 7. Danh sách API Routes

- `GET /api/health`
- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/demo`, `POST /api/auth/logout`, `GET /api/auth/me`
- `GET /api/scores` (`?game=<slug|global>&mode=<normal|hard|daily>&dailyKey=<YYYY-MM-DD>&limit=<1..50>`) & `POST /api/scores` (auth + Zod + `score-validator` + server-side achievement unlock)
- `GET /api/daily`
- `GET /api/sprites`, `POST /api/sprites`, `PATCH /api/sprites/[id]`, `DELETE /api/sprites/[id]` (owner hoặc `ADMIN`)
- `GET /api/account/stats`, `GET/PATCH /api/account/preferences`, `PATCH /api/account/profile` (chặn Demo 403), `POST /api/account/password` (chặn Demo 403), `POST /api/account/sync` (chặn Demo 403, re-verify thành tựu trên server)
- `POST /api/ai/coach` (rate-limited, zero-key grounded + optional `GEMINI_API_KEY`)

---

## 8. Phần Giao Quyền Cho Bước Triển Khai (Left to the Builder)

- Thiết kế chi tiết bố cục 8 màn của Brick Nova, đội hình sóng quái của Astro Blaster, ma trận hình ảnh pixel cover art của 6 game và 8 sprite mẫu khởi đầu.
- Ngưỡng trần cụ thể của `score-validator.ts` cho từng game (cho phép người chơi giỏi đạt điểm cao thực tế, chặn ngay payload gian lận).
- Chi tiết micro-spacing, copy tiếng Việt tự nhiên và kịch bản gợi ý grounded trong AI Pixel Coach (đạt chuẩn WCAG AA và pass Playwright E2E trên Desktop 1280×800 & Mobile 375×812).
