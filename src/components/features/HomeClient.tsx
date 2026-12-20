'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Play, Calendar, Palette, Trophy, ArrowUpDown, Sparkles, Clock, ArrowRight } from 'lucide-react';
import { GAMES_CATALOG, type GameCategory } from '@/data/games-catalog';
import { PRESET_SPRITES } from '@/data/preset-sprites';
import { useLocalArcadeStore } from '@/hooks/useLocalArcadeStore';
import { useGameContext } from '@/hooks/useGameContext';
import { GameCard } from '@/components/arcade/GameCard';
import { PixelCoverArt } from '@/components/ui/PixelCoverArt';
import { SpritePreview } from '@/components/ui/SpritePreview';
import { getDailyChallengeInfo } from '@/lib/progression/daily';

type GameSortKey = 'featured' | 'difficulty-asc' | 'difficulty-desc' | 'best-desc' | 'az';

const CATEGORY_OPTIONS: { value: 'all' | GameCategory; label: string }[] = [
  { value: 'all', label: 'Tất cả (6)' },
  { value: 'arcade', label: 'Arcade' },
  { value: 'shooter', label: 'Bắn súng' },
  { value: 'puzzle', label: 'Giải đố' },
  { value: 'roguelike', label: 'Hầm ngục' },
  { value: 'platformer', label: 'Đi cảnh' },
];

function formatShortCountdown(targetIso: string, nowMs: number): string {
  const diffSec = Math.max(0, Math.floor((new Date(targetIso).getTime() - nowMs) / 1000));
  const h = String(Math.floor(diffSec / 3600)).padStart(2, '0');
  const m = String(Math.floor((diffSec % 3600) / 60)).padStart(2, '0');
  const s = String(diffSec % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export function HomeClient() {
  const { store, bestScoreFor, toggleFavorite } = useLocalArcadeStore();
  const { setGameContext } = useGameContext();
  const [category, setCategory] = useState<'all' | GameCategory>('all');
  const [sortBy, setSortBy] = useState<GameSortKey>('featured');
  const [nowMs, setNowMs] = useState<number | null>(null);

  const daily = useMemo(() => getDailyChallengeInfo(), []);
  const dailyGame = useMemo(
    () => GAMES_CATALOG.find((g) => g.slug === daily.gameSlug) ?? GAMES_CATALOG[0],
    [daily.gameSlug],
  );
  const [showcaseSlug, setShowcaseSlug] = useState<string>(dailyGame.slug);
  const showcaseGame = useMemo(
    () => GAMES_CATALOG.find((g) => g.slug === showcaseSlug) ?? dailyGame,
    [showcaseSlug, dailyGame],
  );

  useEffect(() => {
    setGameContext({});
  }, [setGameContext]);

  useEffect(() => {
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const filteredGames = useMemo(() => {
    const base =
      category === 'all'
        ? [...GAMES_CATALOG]
        : GAMES_CATALOG.filter((g) => g.category === category);

    switch (sortBy) {
      case 'difficulty-asc':
        return base.sort((a, b) => a.difficulty - b.difficulty);
      case 'difficulty-desc':
        return base.sort((a, b) => b.difficulty - a.difficulty);
      case 'best-desc':
        return base.sort((a, b) => bestScoreFor(b.slug) - bestScoreFor(a.slug));
      case 'az':
        return base.sort((a, b) => a.title.localeCompare(b.title));
      default:
        return base;
    }
  }, [category, sortBy, bestScoreFor]);

  return (
    <div className="space-y-10">
      {/* Neo-Arcade Hero with Interactive Cabinet Showcase */}
      <section className="pv-surface overflow-hidden rounded-3xl p-5 sm:p-7 lg:p-9">
        <div className="grid items-center gap-7 lg:grid-cols-[1.25fr_0.95fr] lg:gap-10">
          <div className="space-y-5">
            <h1 className="pv-heading text-[clamp(1.75rem,3.8vw,3rem)] text-[var(--pv-fg)]">
              Phòng máy Pixel Arcade trong túi bạn
            </h1>
            <p className="max-w-[58ch] text-sm leading-relaxed text-[var(--pv-muted)] sm:text-base">
              Chơi ngay 6 tựa game pixel gốc 60 FPS với âm thanh 8-bit, tự vẽ Skin nhân vật trong Pixel Sprite Studio và đua bảng xếp hạng toàn cầu — miễn phí 100%, siêu nhẹ cho máy yếu và cài thành App chơi offline.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-1 sm:gap-3">
              <Link
                href={`/play/${showcaseGame.slug}`}
                className="pv-btn-primary inline-flex min-h-[48px] items-center gap-2 rounded-xl px-6 text-sm"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                Vào chơi ngay
              </Link>
              <Link
                href="/daily"
                className="pv-btn-secondary inline-flex min-h-[48px] items-center gap-2 rounded-xl px-4 text-sm sm:px-5"
              >
                <Calendar className="h-4 w-4 text-[var(--pv-accent-text)]" aria-hidden="true" />
                Thử thách hôm nay
              </Link>
              <Link
                href="/studio"
                className="pv-btn-secondary inline-flex min-h-[48px] items-center gap-2 rounded-xl px-4 text-sm sm:px-5"
              >
                <Palette className="h-4 w-4 text-[var(--pv-mint)]" aria-hidden="true" />
                Vẽ Skin Pixel
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[var(--pv-border)] pt-4 text-xs font-medium text-[var(--pv-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[var(--pv-mint)]" aria-hidden="true" />
                60 FPS Canvas 2D thuần
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[var(--pv-accent)]" aria-hidden="true" />
                Chơi offline PWA &amp; Mobile
              </span>
              <span>Chiptune 8-bit không cần cài thêm</span>
            </div>
          </div>

          {/* Interactive Featured Arcade Cabinet */}
          <div className="rounded-2xl border border-[var(--pv-border-strong)] bg-[#080B16] p-3.5 text-slate-100 shadow-inner">
            <div className="mb-3 flex items-center justify-between gap-2 px-1">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: showcaseGame.accentHex }}
                  aria-hidden="true"
                />
                <span className="pv-display truncate text-xs font-bold text-white sm:text-sm">
                  {showcaseGame.title}
                </span>
              </div>
              <span className="shrink-0 rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                {showcaseGame.slug === dailyGame.slug ? 'DAILY HÔM NAY' : showcaseGame.categoryLabel}
              </span>
            </div>

            <div className="grid items-center gap-3.5 sm:grid-cols-[0.88fr_1.12fr]">
              <Link
                href={`/play/${showcaseGame.slug}`}
                className="group block overflow-hidden rounded-xl border border-white/10 bg-[#05070F]"
                aria-label={`Mở nhanh ${showcaseGame.title}`}
              >
                <PixelCoverArt
                  matrix={showcaseGame.coverMatrix}
                  accentHex={showcaseGame.accentHex}
                  ariaLabel={`Xem trước ${showcaseGame.title}`}
                  className="aspect-square w-full transition-transform duration-200 group-hover:scale-105"
                />
              </Link>

              <div className="flex h-full flex-col justify-between gap-3 px-0.5">
                <div className="space-y-2">
                  <p className="text-xs leading-relaxed text-slate-300">
                    {showcaseGame.tagline}
                  </p>
                  <p className="text-[11px] font-medium text-slate-400">
                    {showcaseGame.controlsSummary}
                  </p>
                </div>
                <Link
                  href={`/play/${showcaseGame.slug}${showcaseGame.slug === dailyGame.slug ? '?mode=daily' : ''}`}
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-400/15 px-3 text-xs font-bold text-amber-300 transition-colors hover:bg-amber-400 hover:text-zinc-950"
                >
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  Khởi chạy băng game
                </Link>
              </div>
            </div>

            {/* 6-Slot Cartridge Switcher */}
            <div
              className="mt-3 grid grid-cols-6 gap-1.5 border-t border-white/10 pt-3"
              role="tablist"
              aria-label="Chọn băng game xem nhanh"
            >
              {GAMES_CATALOG.map((g, idx) => {
                const selected = g.slug === showcaseGame.slug;
                return (
                  <button
                    key={g.slug}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-label={`Xem nhanh ${g.title}`}
                    title={g.title}
                    onClick={() => setShowcaseSlug(g.slug)}
                    className={`flex min-h-[40px] flex-col items-center justify-center gap-1 rounded-lg border px-1 text-[10px] font-bold transition-colors ${
                      selected
                        ? 'border-amber-400 bg-amber-400/15 text-white'
                        : 'border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: g.accentHex }}
                      aria-hidden="true"
                    />
                    <span className="pv-tabular">0{idx + 1}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Main 6-Game Arcade Library */}
      <section aria-label="Thư viện 6 tựa game pixel" className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="pv-heading text-xl text-[var(--pv-fg)] sm:text-2xl">
              Thư viện Game Pixel chơi ngay
            </h2>
            <p className="mt-1 text-sm text-[var(--pv-muted)]">
              Chọn thể loại hoặc sắp xếp theo kỷ lục — bấm vào bất kỳ băng game nào để vào màn chơi lập tức.
            </p>
          </div>

          <label className="flex w-full items-center gap-2 text-xs text-[var(--pv-muted)] sm:w-auto">
            <ArrowUpDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="sr-only">Sắp xếp danh sách game</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as GameSortKey)}
              aria-label="Sắp xếp game"
              className="pv-btn-secondary min-h-[44px] w-full rounded-xl px-3.5 text-xs sm:w-auto"
            >
              <option value="featured">Sắp xếp: Nổi bật</option>
              <option value="best-desc">Kỷ lục cao nhất</option>
              <option value="difficulty-asc">Dễ → Khó</option>
              <option value="difficulty-desc">Khó → Dễ</option>
              <option value="az">Tên A–Z</option>
            </select>
          </label>
        </div>

        {/* Category Filter Pills (Tonal active state — does not compete with primary CTA) */}
        <div className="flex flex-wrap gap-2" role="group" aria-label="Lọc theo thể loại">
          {CATEGORY_OPTIONS.map((opt) => {
            const active = category === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(opt.value)}
                className={`min-h-[42px] rounded-xl px-4 text-xs font-semibold transition-colors ${
                  active
                    ? 'pv-btn-tonal'
                    : 'pv-btn-secondary text-[var(--pv-muted)] hover:text-[var(--pv-fg)]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredGames.map((game) => (
            <GameCard
              key={game.slug}
              game={game}
              bestScore={bestScoreFor(game.slug)}
              isFavorite={store.favorites.includes(game.slug)}
              onToggleFavorite={() => toggleFavorite(game.slug)}
            />
          ))}
        </div>
      </section>

      {/* Asymmetric 2-Column Bento Strip: Daily Challenge + Pixel Sprite Studio */}
      <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
        <section
          aria-label="Thử thách Hàng ngày"
          className="pv-surface flex flex-col justify-between gap-5 rounded-2xl p-5 sm:p-6"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-[var(--pv-border)] bg-[#080B16]">
              <PixelCoverArt
                matrix={dailyGame.coverMatrix}
                accentHex={dailyGame.accentHex}
                ariaLabel={`Daily ${dailyGame.title}`}
                className="h-full w-full p-1"
              />
            </div>
            <div className="space-y-1.5">
              <h2 className="pv-heading text-lg text-[var(--pv-fg)] sm:text-xl">
                Thử thách Hàng ngày: <span className="pv-display text-base sm:text-lg">{dailyGame.title}</span>
              </h2>
              <p className="max-w-[54ch] text-sm leading-relaxed text-[var(--pv-muted)]">
                Toàn bộ người chơi thi đấu trên cùng một bản đồ seed cố định trong ngày UTC. Thử lại không giới hạn để giành hạng #1.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--pv-border)] pt-4">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="pv-surface-2 pv-tabular inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold text-[var(--pv-fg)]">
                <Calendar className="h-3.5 w-3.5 text-[var(--pv-accent-text)]" aria-hidden="true" />
                {daily.dailyKey}
              </span>
              <span className="pv-surface-2 pv-tabular inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold text-[var(--pv-mint)]">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {nowMs === null ? '--:--:--' : formatShortCountdown(daily.resetsAtIso, nowMs)}
              </span>
            </div>

            <Link
              href={`/play/${dailyGame.slug}?mode=daily`}
              className="pv-btn-tonal inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 text-sm"
            >
              Đua Daily ngay
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>

        <section
          aria-label="Pixel Sprite Studio"
          className="pv-surface flex flex-col justify-between gap-5 rounded-2xl p-5 sm:p-6"
        >
          <div className="space-y-3">
            <h2 className="pv-heading flex items-center gap-2 text-lg text-[var(--pv-fg)] sm:text-xl">
              <Sparkles className="h-5 w-5 shrink-0 text-[var(--pv-mint)]" aria-hidden="true" />
              Vẽ Skin trong Pixel Studio
            </h2>
            <p className="text-sm leading-relaxed text-[var(--pv-muted)]">
              Tự vẽ lưới 16×16 hoặc 32×32, xuất PNG và trang bị ngay làm Phi thuyền hoặc Hero trong game.
            </p>
            <div className="flex items-center gap-2.5 pt-1">
              {PRESET_SPRITES.slice(0, 4).map((sp) => (
                <div
                  key={sp.id}
                  title={sp.title}
                  className="flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--pv-border)] bg-[#080B16]"
                >
                  <SpritePreview pixels={sp.pixels} size={16} displaySize={34} label={sp.title} />
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 border-t border-[var(--pv-border)] pt-4">
            <Link
              href="/studio"
              className="pv-btn-tonal inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl px-4 text-sm"
            >
              <Palette className="h-4 w-4" aria-hidden="true" />
              Mở Pixel Studio
            </Link>
            <Link
              href="/leaderboard"
              className="pv-btn-secondary inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 text-sm"
            >
              <Trophy className="h-4 w-4 text-[var(--pv-accent-text)]" aria-hidden="true" />
              Bảng XH
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
