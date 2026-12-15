# PixelVerse Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (selected by user) to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build PixelVerse — a unified Next.js 15 Full-stack Web, offline PWA, and Capacitor 7 pixel gaming platform with 6 original playable Canvas pixel games, Pixel Sprite Studio, Daily Seed Challenge, Leaderboards, 18 Achievements, OWASP Auth/Sync, and Zero-Key AI Pixel Coach.

**Architecture:** Single unified Next.js 15 App Router codebase (`D:\Projects\pixelverse-app`) with pure TypeScript game engines decoupled from HTML5 Canvas/Web Audio, Prisma Dual-Schema (SQLite local/CI + Neon PostgreSQL prod), OWASP Route Handlers (`src/lib/server/*` helpers kept outside `route.ts`), PWA Service Worker, and Capacitor 7 hosted `server.url` config.

**Tech Stack:** Next.js 15.5, React 19, TypeScript 5 (`strict: true`), Tailwind CSS v4, Prisma 6, Zod, lucide-react, Capacitor 7, Vitest 3, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-15-pixelverse-design.md`

## Global Constraints
- `D:\Projects\pixelverse-app`, `npm` only (Node v22), TypeScript `strict: true`, zero heavy game/chart libraries.
- Prisma Dual-Schema 100% synced (`prisma/schema.prisma` SQLite + `prisma/schema.postgres.prisma` PostgreSQL with `binaryTargets = ["native", "rhel-openssl-3.0.x"]`).
- Zero helpers exported from `src/app/api/**/route.ts`; never cache fallback errors in `SwrSingleflightCache`.
- `SESSION_SECRET >= 32` mandatory when `NODE_ENV === 'production'`; Demo account blocked with `403` on `/api/account/{sync,profile,password}`.
- `POST /api/account/sync` re-derives achievements server-side from validated `ScoreRecord` & `PixelSprite` rows (never trusts client achievement array).
- `GameMode = 'normal' | 'hard' | 'daily' | 'zen'` across all 6 games (`zen` unranked); Daily retries unlimited during active UTC day only; Global Leaderboard uses normalized Arcade RP (`max 1000/game + 50/achievement`); Per-game Leaderboard returns 1 best score per user.
- UI Craft Floor: no gradient text, no eyebrow kickers above headings, no one-sided box stripes, no `blur-[100px+]`, no emoji icons, no global `html { scroll-behavior: smooth }`, `ToastProvider` at `top-20 right-4`, `sw.js` only falls back to `/offline.html` on `request.mode === 'navigate'`, WCAG AA >= 4.5:1 Dark & Light modes.

## Review Focus
1. `SESSION_SECRET` missing/short in production must throw rather than silently using a dev fallback.
2. Submitting tampered high scores (`score: 9999999, durationSec: 1`) or expired `dailyKey` must return `400`, and Demo account mutations (`sync`, `profile`, `password`) must return `403`.
3. Rapid keyboard/touch inputs or tab visibility switch during gameplay must never leak `requestAnimationFrame`, throw on invalid moves, or scroll the page.
4. Deleting or unpublishing a community sprite equipped by another user must fall back cleanly to built-in pixel sprite without crashing `/play/[slug]` or `/account`.
5. `POST /api/account/sync` with duplicate `clientRefId` or expired offline daily scores must remain idempotent and downgrade expired daily runs to `normal` without corrupting past daily boards.

---

### Task 1: Project Scaffolding, Prisma Dual-Schema, Design System & Health API
- **Files:** Create `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `vitest.config.ts`, `playwright.config.ts`, `capacitor.config.ts`, `vercel.json`, `DESIGN.md`, `.github/workflows/ci.yml`, `prisma/{schema.prisma,schema.postgres.prisma,seed.ts}`, `src/lib/server/prisma.ts`, `src/app/api/health/route.ts`, `tests/health.test.ts`.
- **Interfaces Produces:** `prisma` singleton (`src/lib/server/prisma.ts`), `GET /api/health`.
- [ ] Install npm dependencies & push SQLite schema.
- [ ] Write failing `tests/health.test.ts` → verify FAIL → implement `prisma.ts` + `api/health/route.ts` → verify PASS → commit `chore(init): scaffold PixelVerse with dual-schema Prisma, OWASP config, and health API`.

### Task 2: Shared Pixel Engine & Procedural 8-bit Chiptune
- **Files:** Create `src/lib/pixel-engine/{types,seeded-rng,game-loop,input-manager,chiptune,sprite-renderer}.ts`, `tests/pixel-engine.test.ts`.
- **Interfaces Produces:** `GameSlug`, `GameMode`, `GameEngineAdapter`, `InputSnapshot`, `HudSnapshot`, `SoundEvent`, `createSeededRng`, `FixedTimestepLoop`, `createInputState`, `ChiptuneSynth`, `drawPixelMatrix`.
- [ ] Write failing `tests/pixel-engine.test.ts` (determinism of Mulberry32, fixed timestep dt clamp & pause on hidden, input directional/edge detection, sprite matrix validation) → verify FAIL → implement modules → verify PASS → commit `feat(engine): add deterministic Pixel Engine, fixed timestep loop, and 8-bit chiptune synth`.

### Task 3: First 3 Pixel Games (Neon Serpent DX, Astro Blaster 198X, Block Forge)
- **Files:** Create `src/lib/games/{neon-serpent,astro-blaster,block-forge}.ts`, `tests/games-core-part1.test.ts`.
- **Interfaces Consumes:** `src/lib/pixel-engine/*`.
- **Interfaces Produces:** `neonSerpentGame`, `astroBlasterGame`, `blockForgeGame` implementing `GameEngineAdapter`.
- [ ] Write failing `tests/games-core-part1.test.ts` (movement/eating/dash/zen wrap/collision for Neon Serpent; shooting/enemy kill/power-up/boss wave/custom skin for Astro Blaster; SRS rotation/hold/ghost/line clear/hard drop for Block Forge) → verify FAIL → implement all 3 games → verify PASS → commit `feat(games): implement Neon Serpent DX, Astro Blaster 198X, and Block Forge`.

### Task 4: Remaining 3 Pixel Games (Dungeon Dash, Sky Hopper, Brick Nova) & Catalog
- **Files:** Create `src/lib/games/{dungeon-dash,sky-hopper,brick-nova,registry}.ts`, `src/data/{games-catalog,preset-sprites}.ts`, `tests/games-core-part2.test.ts`.
- **Interfaces Consumes:** `src/lib/pixel-engine/*`, Task 3 games.
- **Interfaces Produces:** `dungeonDashGame`, `skyHopperGame`, `brickNovaGame`, `GAME_REGISTRY`, `getGameAdapter`, `GAMES_CATALOG`, `PRESET_SPRITES`.
- [ ] Write failing `tests/games-core-part2.test.ts` (seeded floor/key/exit/dash cooldown for Dungeon Dash; double jump/coin/collision/sky cycle for Sky Hopper; 8-level brick parsing/ball bounce/brick clear/multiball for Brick Nova; catalog & registry completeness) → verify FAIL → implement → verify PASS → commit `feat(games): implement Dungeon Dash, Sky Hopper, Brick Nova, and verified game catalog`.

### Task 5: Pixel Sprite Studio Core, 18 Achievements & UTC Daily Challenge
- **Files:** Create `src/lib/studio/pixel-canvas.ts`, `src/data/achievements-catalog.ts`, `src/lib/progression/{achievements,daily}.ts`, `tests/studio-progression.test.ts`.
- **Interfaces Produces:** `createPixelCanvas`, `paintPixel`, `floodFillPixels`, `applyMirrorPaint`, `undoCanvas`, `redoCanvas`, `ACHIEVEMENTS_CATALOG` (18), `evaluateUnlockedAchievements`, `getDailyChallengeInfo`, `computeGlobalArcadeRp`.
- [ ] Write failing `tests/studio-progression.test.ts` (16x16/32x32 drawing, BFS flood fill, mirror X/Y, undo cap at 40, deterministic daily seed/game rotation, achievement unlocks, normalized global RP) → verify FAIL → implement → verify PASS → commit `feat(studio): build Pixel Sprite Studio core, 18 achievements, and UTC daily challenge`.

### Task 6: Server Helpers, OWASP Auth, Scores, Sprites, Account Sync & AI Coach APIs
- **Files:** Create `src/lib/validation/schemas.ts`, `src/lib/server/{cache,rate-limit,auth,score-validator,leaderboard,coach}.ts`, `prisma/seed.ts`, all `src/app/api/**/route.ts`, `tests/api-security.test.ts`.
- **Interfaces Consumes:** `prisma`, `GAMES_CATALOG`, `ACHIEVEMENTS_CATALOG`, `evaluateUnlockedAchievements`, `getDailyChallengeInfo`, `computeGlobalArcadeRp`.
- **Interfaces Produces:** All 16 REST endpoints + `seedDatabase`.
- [ ] Write failing `tests/api-security.test.ts` (scrypt + cookie, prod `SESSION_SECRET` guard, rate limiter, score sanity bounds, expired daily reject, Demo 403 block on sync/profile/password, idempotent sync with server-side achievement re-derivation, sprite IDOR 403 & ADMIN delete, AI Coach grounded response + payload sanitize) → verify FAIL → implement → verify PASS → commit `feat(api): add OWASP auth, leaderboards, sprite CRUD, guarded cloud sync, and AI coach`.

### Task 7: Layout Shell, Design Tokens, Arcade Hub (`/`) & Game Stage (`/play/[slug]`)
- **Files:** Create `src/app/{globals.css,icon.svg,layout.tsx,loading.tsx,page.tsx}`, `src/app/play/[slug]/page.tsx`, `src/hooks/{useAuth,useTheme,useGameContext,useLocalArcadeStore}.tsx`, `src/components/layout/*`, `src/components/ui/*`, `src/components/arcade/*`, `src/components/ai/AiCoachDrawer.tsx`, `src/components/features/{HomeClient,PlayClient}.tsx`.
- [ ] Implement Neo-Arcade Midnight CSS tokens (Dark + Light WCAG AA), `AppShell`, `Navbar`, `MobileBottomNav`, `ScrollToTop`, `CommandSearch (Ctrl+K)`, `PixelCoverArt`, `SpritePreview`, `ToastProvider` (`top-20 right-4`), `ConfirmDialog`, `GameCanvasStage`, `VirtualGamepad`, `AiCoachDrawer`, `HomeClient` (filtering + section/game sorting), and `PlayClient`.
- [ ] Run `npm run typecheck && npm test` → commit `feat(ui): build Neo-Arcade shell, Arcade Hub, and interactive 6-game Canvas stage`.

### Task 8: Pixel Studio, Daily, Leaderboard, Achievements, Account & Auth Pages
- **Files:** Create `src/app/{studio,daily,leaderboard,achievements,account,login,register}/page.tsx`, `src/components/features/{StudioClient,DailyClient,LeaderboardClient,AchievementsClient,AccountClient,LoginClient,RegisterClient}.tsx`.
- [ ] Implement interactive Pixel Sprite Studio (draw, erase, fill, mirror, undo/redo, PNG export, equip avatar/ship/hero), Daily countdown & challenge launcher, Global/Per-game Leaderboards, 18 Achievements grid, Account profile/password/SVG sparkline/Guest sync, and Split Login (with 1-click Demo) + Register (password strength meter).
- [ ] Run `npm run typecheck && npm test` → commit `feat(pages): add Pixel Studio, Daily, Leaderboard, Achievements, Account, and Auth pages`.

### Task 9: PWA Offline Support, Capacitor 7 Assets & Impeccable UI Polish
- **Files:** Create `public/{manifest.webmanifest,sw.js,offline.html}`, `public/icons/{icon-192.svg,icon-512.svg}`.
- [ ] Implement PWA manifest, navigation-scoped Service Worker (`request.mode === 'navigate'`), offline fallback page, crisp SVG app icons, and audit UI polish against `DESIGN.md` & `craft-floor.md`.
- [ ] Run `npm run typecheck && npm test && npm run build` → commit `feat(pwa): add offline-capable PWA, icons, and Capacitor 7 shell config`.

### Task 10: Playwright E2E (Desktop + Mobile), Independent Final Code Review & Fix Pass
- **Files:** Create `e2e/pixelverse.spec.ts`, regression test updates if findings arise.
- [ ] Run Playwright E2E across Desktop (`1280×800`) and Mobile (`375×812`) verifying security headers, Arcade Hub, live Canvas gameplay + VirtualGamepad, Pixel Studio drawing/export, Demo Login + Account sync guard, Daily/Leaderboard/Achievements, and AI Coach drawer.
- [ ] Dispatch fresh subagent Final Whole-Branch Code Review covering the 5 Review Focus items.
- [ ] Fix any Critical/Important findings in ONE TDD pass (RED → GREEN), re-verify full `typecheck` + `vitest` + `next build` + `playwright`, commit fixes, and clean up `.superpowers/` workspace.
