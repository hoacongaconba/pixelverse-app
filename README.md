# PixelVerse — Pixel Arcade Web & App Platform

**Live Production:** https://pixelverse-arcade.vercel.app · **Project Context & Timeline:** [PROJECT_CONTEXT.md](./PROJECT_CONTEXT.md) · **Design System:** [DESIGN.md](./DESIGN.md)

A full-stack pixel gaming web platform, offline-capable PWA, and Capacitor 7 mobile app featuring **6 original playable HTML5 Canvas pixel games**, an integrated **Pixel Sprite Studio**, **UTC Daily Seed Challenges**, **Leaderboards & 18 Achievements**, **OWASP-hardened Accounts**, and a **Zero-Key Grounded AI Pixel Coach**.

## Highlights

- **6 Original Playable Pixel Games** (pure TypeScript engines, crisp `image-rendering: pixelated`, 60Hz fixed timestep, procedural 8-bit Web Audio chiptune):
  1. **Neon Serpent DX** — Arcade snake with dash boost, combo fruit, portals, and progressive walls
  2. **Astro Blaster 198X** — Vertical space shooter with enemy formations, power-ups, bosses, and custom ship skins
  3. **Block Forge** — Modern SRS Tetromino puzzle with Ghost Piece, Hold slot, 3-next preview, and combo scoring
  4. **Dungeon Dash** — Seeded top-down roguelike dungeon with keys, chests, traps, dash cooldown, and custom hero skins
  5. **Sky Hopper** — Pixel side-scrolling platformer/runner with double jump, shields, dynamic day/night cycles, and custom hero skins
  6. **Brick Nova** — 8 hand-crafted Arkanoid stages with armored/explosive bricks, multiball, laser, and wide paddle drops
- **Pixel Sprite Studio (`/studio`)** — Draw 16×16 or 32×32 pixel sprites (pencil, eraser, flood-fill, mirror X/Y, retro swatches, undo/redo, PNG export) and equip them directly as your profile avatar or in-game ship/hero skin.
- **Daily Seed Challenge (`/daily`)** — Deterministic UTC daily game rotation with fair shared seed and daily leaderboard.
- **Web + Offline PWA + Capacitor 7 App** — Installable on Windows/macOS/Android/iOS, playable offline, with responsive virtual D-Pad + A/B touch controls and Web Gamepad API support.
- **OWASP Security & 3-Layer Testing** — `scryptSync` password hashing, `HttpOnly` HS256 cookies, server-side score sanity validation, rate limiting, security headers, Vitest unit/API/security suite, and Playwright E2E tests (Desktop & Mobile).

## Tech Stack

- **Framework:** Next.js 15 (App Router, React 19), TypeScript 5 (`strict: true`), Tailwind CSS v4
- **Pixel Engine:** Pure HTML5 Canvas 2D + Procedural Web Audio API Synthesizer (zero heavy game/chart dependencies)
- **Database:** Prisma 6 Dual-Schema — SQLite (`prisma/schema.prisma`) for local/CI, Neon PostgreSQL (`prisma/schema.postgres.prisma`) for production
- **Mobile / App:** PWA (`manifest.webmanifest`, `sw.js`, `offline.html`) + Capacitor 7 (`capacitor.config.ts`)
- **Testing:** Vitest v3 + Playwright (Desktop Chrome & Mobile Pixel 7)

## Quick Start (Local)

```bash
npm install
npx prisma db push
npm run db:seed
npm run dev
```

Open `http://localhost:3000`. Use **1-Click Demo Login** (`demo@pixelverse.local`) or create your own account.

## Verification

```bash
npm run typecheck
npm test
npm run build
npm run test:e2e
```
