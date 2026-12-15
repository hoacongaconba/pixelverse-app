# Deployment & Mobile App Build Guide

## 1. Deploy Web + PWA to Vercel + Neon PostgreSQL (Free Tier)

1. Create a free PostgreSQL database at [neon.tech](https://neon.tech) and copy the connection string (`DATABASE_URL`).
2. Push this repository to a **Public personal GitHub repo** (e.g., `https://github.com/<username>/pixelverse-app`) so Vercel Hobby enables automatic deploy-on-push.
3. Import the repo on [vercel.com](https://vercel.com) (`vercel.json` automatically configures `npm run vercel-build` using `prisma/schema.postgres.prisma`).
4. Add Environment Variables in Vercel Project Settings:
   - `DATABASE_URL`: Neon PostgreSQL connection string
   - `SESSION_SECRET`: random string of at least 32 characters
   - `GEMINI_API_KEY` *(optional)*: enables Gemini phrasing upgrade for AI Pixel Coach
5. Click **Deploy**. After the first deploy, visit `/api/health` to confirm `{ status: "ok", database: "connected" }`.

## 2. Install as Desktop / Mobile PWA App
- Open your deployed `https://<your-domain>.vercel.app` in Chrome, Edge, or Safari.
- Click **"Cài đặt ứng dụng"** (or Share → Add to Home Screen on iOS) to install PixelVerse as a standalone app with offline play support.

## 3. Build Android / iOS App with Capacitor 7
```bash
# Set your live production HTTPS URL
$env:CAPACITOR_SERVER_URL="https://<your-domain>.vercel.app"
npx cap add android
npm run cap:sync
npx cap open android
```
Build the APK / AAB directly from Android Studio (or repeat with `npx cap add ios` on macOS/Xcode).
