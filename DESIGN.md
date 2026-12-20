---
name: PixelVerse Neo-Arcade Midnight
version: "2.0.0"
modes:
  - dark (default)
  - light
---

# PixelVerse Design System — Neo-Arcade Midnight v2.0

## 1. Visual Direction
Modern OLED arcade cabinet aesthetic with intentional color restraint and tactile hardware depth: deep midnight surfaces let crisp `image-rendering: pixelated` game canvases and handcrafted pixel sprites lead the screen. Light mode adapts into a clean daylight handheld console palette with soft slate elevation and recessed cabinet bezels around dark game viewports.

## 2. Color Tokens (WCAG AA >= 4.5:1 verified in both modes)

### Dark Mode (Default)
| Token | Hex / Value | Role |
| :--- | :--- | :--- |
| `--pv-bg` | `#07080F` | Primary OLED page canvas |
| `--pv-surface` | `#0F1322` | Elevated cards, HUD panels, drawers |
| `--pv-surface-2` | `#161C31` | Recessed controls, secondary chips, table headers |
| `--pv-border` | `#232B45` | Crisp 1px structural borders |
| `--pv-border-strong` | `#334066` | Emphasized hover & active frame borders |
| `--pv-fg` | `#F8FAFC` | Primary text (~17.5:1 on `--pv-bg`) |
| `--pv-muted` | `#9CA8C2` | Secondary copy (~7.8:1 on `--pv-bg`, tuned for dark legibility) |
| `--pv-accent` | `#F59E0B` | Primary arcade CTA fill (dark ink `#09090B` ~10.6:1) |
| `--pv-accent-text` | `#FBBF24` | Accent text/icons on dark surfaces (~11.4:1) |
| `--pv-accent-soft` | `rgba(245, 158, 11, 0.14)` | Tonal active tabs, selected filters, subtle pills |
| `--pv-mint` | `#10B981` | Secondary highlight / victory / online state |
| `--pv-mint-soft` | `rgba(16, 185, 129, 0.14)` | Unlocked badge / active skin tint |
| `--pv-danger` | `#EF4444` | Game over / destructive actions |

### Light Mode
| Token | Hex / Value | Role |
| :--- | :--- | :--- |
| `--pv-bg` | `#F4F6FB` | Crisp daylight arcade surface |
| `--pv-surface` | `#FFFFFF` | Card & stage frame surface |
| `--pv-surface-2` | `#EAEFF7` | Subtle recessed control bar |
| `--pv-border` | `#D2DBE9` | Crisp 1px borders |
| `--pv-border-strong` | `#94A3B8` | Emphasized hover & active frame borders |
| `--pv-fg` | `#0F172A` | Primary text (~16.5:1) |
| `--pv-muted` | `#475569` | Secondary copy (~6.7:1) |
| `--pv-accent` | `#B45309` | Primary CTA fill (white ink `#FFFFFF` ~5.02:1) |
| `--pv-accent-text` | `#92400E` | Accent text on light surfaces (~7.1:1) |
| `--pv-accent-soft` | `rgba(180, 83, 9, 0.10)` | Tonal active tabs & filters |
| `--pv-mint` | `#047857` | Secondary highlight (white ink ~5.48:1) |
| `--pv-mint-soft` | `rgba(4, 120, 87, 0.10)` | Unlocked badge / active skin tint |
| `--pv-danger` | `#DC2626` | Destructive actions (~4.83:1) |

## 3. Typography & Craft Floor
- **Vietnamese Display Headings (`.pv-heading`):** `Be Vietnam Pro` ExtraBold (`800`), `letter-spacing: -0.025em`, `line-height: 1.15`, `text-wrap: balance` — 100% native Vietnamese diacritics with zero font-fallback glitches.
- **ASCII Arcade / Brand Display (`.pv-display`):** `Silkscreen` (`letter-spacing: -0.02em`) — strictly reserved for ASCII game titles, brand wordmark (`PIXELVERSE`), `GAME OVER`, `PIXEL SPRITE STUDIO`, and arcade button glyphs (`A`, `B`).
- **UI & Body Copy:** `Be Vietnam Pro` (`16px` base, `1.55` line-height, `text-wrap: pretty`, max `68ch`).
- **Numeric Telemetry (`.pv-tabular`):** `JetBrains Mono` with `font-variant-numeric: tabular-nums` — strictly for numbers, scores, ranks, timers, FPS, and hex codes (never for prose).
- **CTA Hierarchy:** One unmistakable `.pv-btn-primary` spotlight per view; active filters/tabs/tools use `.pv-btn-tonal`; secondary controls use `.pv-btn-secondary`.
- **Hard Bans:** No gradient text, no eyebrow/kicker labels above headings, no one-sided border stripes on rounded boxes, no heavy GPU blurs, no emoji as UI icons, no global `html { scroll-behavior: smooth }`.

## 4. Responsive & Mobile App Ergonomics
- Touch targets `>= 44×44px` (`MobileBottomNav` buttons `>= 54px` with active indicator pill, `VirtualGamepad` D-Pad `48–56px` and A/B pads `56–64px`).
- Safe-area padding (`env(safe-area-inset-top/bottom)`) for PWA standalone & Capacitor iOS/Android.
- `ToastProvider` anchored at `top-20 right-4`; refined Midnight `Pixel Coach` trigger never competes visually with primary arcade CTAs.
