---
name: PixelVerse Neo-Arcade Midnight
version: "1.0.0"
modes:
  - dark (default)
  - light
---

# PixelVerse Design System — Neo-Arcade Midnight

## 1. Visual Direction
Modern OLED arcade cabinet aesthetic: deep midnight surfaces let crisp `image-rendering: pixelated` game canvases and handcrafted pixel sprites pop with zero visual noise. High-craft typography combines Vietnamese-first readability (`Be Vietnam Pro`), crisp pixel display lettering (`Silkscreen`), and tabular monospace HUD numerals (`JetBrains Mono`).

## 2. Color Tokens (WCAG AA >= 4.5:1 verified in both modes)

### Dark Mode (Default)
| Token | Hex | Role |
| :--- | :--- | :--- |
| `--pv-bg` | `#07080F` | Primary OLED page canvas |
| `--pv-surface` | `#101322` | Elevated cards, HUD panels, drawers |
| `--pv-surface-2` | `#161B30` | Interactive hover / inset control bar |
| `--pv-border` | `#232946` | Crisp 1px borders |
| `--pv-fg` | `#F8FAFC` | Primary text (~17.5:1 on `--pv-bg`) |
| `--pv-muted` | `#94A3B8` | Secondary copy (~7.1:1 on `--pv-bg`) |
| `--pv-accent` | `#F59E0B` | Primary arcade CTA fill (dark ink `#09090B` ~10.6:1) |
| `--pv-accent-text` | `#FBBF24` | Accent text/icons on dark surfaces (~11.4:1) |
| `--pv-mint` | `#10B981` | Secondary highlight / victory / online state |
| `--pv-danger` | `#EF4444` | Game over / destructive actions |

### Light Mode
| Token | Hex | Role |
| :--- | :--- | :--- |
| `--pv-bg` | `#F4F6FA` | Crisp daylight arcade surface |
| `--pv-surface` | `#FFFFFF` | Card & stage frame surface |
| `--pv-surface-2` | `#E8EDF5` | Subtle inset control bar |
| `--pv-border` | `#CBD5E1` | Crisp 1px borders |
| `--pv-fg` | `#0F172A` | Primary text (~16.5:1) |
| `--pv-muted` | `#475569` | Secondary copy (~6.7:1) |
| `--pv-accent` | `#B45309` | Primary CTA fill (white ink `#FFFFFF` ~5.02:1) |
| `--pv-accent-text` | `#92400E` | Accent text on light surfaces (~7.1:1) |
| `--pv-mint` | `#047857` | Secondary highlight (white ink ~5.48:1) |
| `--pv-danger` | `#DC2626` | Destructive actions (~4.83:1) |

## 3. Typography & Craft Floor
- **Display / Arcade Titles:** `Silkscreen` (`letter-spacing: -0.02em`)
- **UI & Vietnamese Copy:** `Be Vietnam Pro` (`16px` base, `1.5` line-height, body copy max `70ch`)
- **Scores, Timers, FPS, Ranks:** `JetBrains Mono` with `font-variant-numeric: tabular-nums`
- **Hard Bans:** No gradient text, no eyebrow/kicker labels above headings, no one-sided border stripes on rounded boxes, no heavy GPU blurs (`blur-[100px+]`), no emoji used as UI icons (strictly `lucide-react` or crisp pixel SVG/Canvas), no global `html { scroll-behavior: smooth }`.
- **Browser Surfaces:** Custom themed `::selection`, `caret-color`, `:focus-visible` 2px amber ring, slim themed scrollbars, `prefers-reduced-motion` guard.

## 4. Responsive & Mobile App Ergonomics
- Touch targets `>= 44×44px` (`MobileBottomNav` buttons `>= 48px`, `VirtualGamepad` D-Pad and A/B pads `56×56px`).
- Safe-area padding (`env(safe-area-inset-top/bottom)`) for PWA standalone & Capacitor iOS/Android.
- `ToastProvider` anchored at `top-20 right-4` so notifications never block mobile touch controls or the floating AI Coach trigger.
