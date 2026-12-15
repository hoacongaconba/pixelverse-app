# PixelVerse Architecture

## Unified Single-Codebase Model
PixelVerse runs as a unified Next.js 15 App Router full-stack application:
- **Client Game Runtime (`src/lib/pixel-engine/` & `src/lib/games/`):** Deterministic, zero-dependency pure TypeScript state machines rendered onto crisp HTML5 Canvas 2D with procedural 8-bit Web Audio synthesis. Cleanly tears down `requestAnimationFrame` and `AudioContext` on unmount.
- **Offline & App Layer (`public/manifest.webmanifest`, `public/sw.js`, `capacitor.config.ts`):** Service Worker caches static shell assets while skipping `/api/*` and only returning `/offline.html` for failed navigation requests. Local guest/offline scores and sprites persist in `localStorage` with a 50-item pending sync queue.
- **API & Persistence (`src/app/api/*`, `src/lib/server/*`, `prisma/`):** Next.js Route Handlers validate all inputs via Zod, apply sliding-window rate limits, verify score sanity bounds, and write to SQLite locally or Neon PostgreSQL in production via Dual-Schema Prisma.

## API Overview
- `GET /api/health`
- `POST /api/auth/{register,login,demo,logout}`, `GET /api/auth/me`
- `GET /api/scores`, `POST /api/scores`
- `GET /api/daily`
- `GET/POST /api/sprites`, `PATCH/DELETE /api/sprites/[id]`
- `GET /api/account/stats`, `GET/PATCH /api/account/preferences`, `PATCH /api/account/profile`, `POST /api/account/password`, `POST /api/account/sync`
- `POST /api/ai/coach`
