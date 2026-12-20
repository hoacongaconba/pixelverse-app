'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Play, Calendar, Palette, Trophy, ArrowUpDown, Sparkles } from 'lucide-react';
import { GAMES_CATALOG, type GameCategory } from '@/data/games-catalog';
import { useLocalArcadeStore } from '@/hooks/useLocalArcadeStore';
import { useGameContext } from '@/hooks/useGameContext';
import { GameCard } from '@/components/arcade/GameCard';
import { PixelCoverArt } from '@/components/ui/PixelCoverArt';
import { getDailyChallengeInfo } from '@/lib/progression/daily';

type GameSortKey = 'featured' | 'difficulty-asc' | 'difficulty-desc' | 'best-desc' | 'az';
type SectionOrderKey = 'games-first' | 'daily-first' | 'studio-first';

const CATEGORY_OPTIONS: { value: 'all' | GameCategory; label: string }[] = [
  { value: 'all', label: 'Tất cả (6)' },
  { value: 'arcade', label: 'Arcade' },
  { value: 'shooter', label: 'Bắn súng' },
  { value: 'puzzle', label: 'Giải đố' },
  { value: 'roguelike', label: 'Hầm ngục' },
  { value: 'platformer', label: 'Đi cảnh' },
];

export function HomeClient() {
  const { store, bestScoreFor, toggleFavorite } = useLocalArcadeStore();
  const { setGameContext } = useGameContext();
  const [category, setCategory] = useState<'all' | GameCategory>('all');
  const [sortBy, setSortBy] = useState<GameSortKey>('featured');
  const [sectionOrder, setSectionOrder] = useState<SectionOrderKey>('games-first');

  const daily = useMemo(() => getDailyChallengeInfo(), []);
  const dailyGame = useMemo(
    () => GAMES_CATALOG.find((g) => g.slug === daily.gameSlug) ?? GAMES_CATALOG[0],
    [daily.gameSlug],
  );

  useEffect(() => {
    setGameContext({});
  }, [setGameContext]);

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

  const gamesSection = (
    <section key="games" aria-label="Thư viện 6 tựa game pixel" className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-[var(--pv-fg)] sm:text-2xl">
            Thư viện Game Pixel chơi ngay
          </h2>
          <p className="mt-0.5 text-sm text-[var(--pv-muted)]">
            100% game gốc chạy mượt 60 FPS trên máy tính &amp; điện thoại, chơi được cả khi ngoại tuyến.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <label className="flex w-full items-center gap-1.5 text-xs text-[var(--pv-muted)] sm:w-auto">
            <ArrowUpDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="sr-only">Sắp xếp danh sách game</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as GameSortKey)}
              aria-label="Sắp xếp game"
              className="pv-btn-secondary min-h-[44px] w-full rounded-lg px-3 text-xs sm:w-auto"
            >
              <option value="featured">Sắp xếp: Nổi bật</option>
              <option value="best-desc">Kỷ lục cao nhất</option>
              <option value="difficulty-asc">Dễ → Khó</option>
              <option value="difficulty-desc">Khó → Dễ</option>
              <option value="az">Tên A–Z</option>
            </select>
          </label>

          <select
            value={sectionOrder}
            onChange={(e) => setSectionOrder(e.target.value as SectionOrderKey)}
            aria-label="Sắp xếp thứ tự hạng mục"
            className="pv-btn-secondary min-h-[44px] w-full rounded-lg px-3 text-xs sm:w-auto"
          >
            <option value="games-first">Hạng mục: Game trước</option>
            <option value="daily-first">Hạng mục: Daily trước</option>
            <option value="studio-first">Hạng mục: Studio trước</option>
          </select>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {CATEGORY_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => setCategory(opt.value)}
            className={`min-h-[44px] rounded-lg px-3.5 text-xs font-semibold transition-colors ${
              category === opt.value
                ? 'pv-btn-primary'
                : 'pv-btn-secondary text-[var(--pv-muted)] hover:text-[var(--pv-fg)]'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
  );

  const dailySection = (
    <section
      key="daily"
      aria-label="Thử thách Hàng ngày"
      className="pv-surface flex flex-col items-start justify-between gap-5 rounded-2xl p-5 sm:flex-row sm:items-center sm:p-6"
    >
      <div className="flex items-center gap-4">
        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-[var(--pv-border)] bg-[#090C18]">
          <PixelCoverArt
            matrix={dailyGame.coverMatrix}
            accentHex={dailyGame.accentHex}
            ariaLabel={`Daily ${dailyGame.title}`}
            className="h-full w-full p-1"
          />
        </div>
        <div>
          <h2 className="text-lg font-bold text-[var(--pv-fg)] sm:text-xl">
            Thử thách Hàng ngày ({daily.dailyKey} UTC): {dailyGame.title}
          </h2>
          <p className="mt-1 max-w-[60ch] text-sm text-[var(--pv-muted)]">
            Cùng một hạt giống bản đồ cho tất cả người chơi hôm nay. Chơi lại không giới hạn để lập đỉnh bảng xếp hạng ngày.
          </p>
        </div>
      </div>
      <Link
        href={`/play/${dailyGame.slug}?mode=daily`}
        className="pv-btn-primary inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-lg px-5 text-sm"
      >
        <Calendar className="h-4 w-4" aria-hidden="true" />
        Đua Daily ngay
      </Link>
    </section>
  );

  const studioSection = (
    <section
      key="studio"
      aria-label="Pixel Sprite Studio"
      className="pv-surface flex flex-col items-start justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center sm:p-6"
    >
      <div className="space-y-1.5">
        <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--pv-fg)] sm:text-xl">
          <Sparkles className="h-5 w-5 text-[var(--pv-mint)]" aria-hidden="true" />
          Vẽ Phi thuyền &amp; Nhân vật của riêng bạn trong Pixel Studio
        </h2>
        <p className="max-w-[65ch] text-sm text-[var(--pv-muted)]">
          Vẽ lưới pixel 16×16 hoặc 32×32 với bút, đổ màu, đối xứng X/Y, xuất PNG và trang bị thẳng làm Skin cho Astro Blaster, Dungeon Dash và Sky Hopper.
        </p>
      </div>
      <div className="flex flex-wrap gap-2.5">
        <Link
          href="/studio"
          className="pv-btn-primary inline-flex min-h-[44px] items-center gap-2 rounded-lg px-5 text-sm"
        >
          <Palette className="h-4 w-4" aria-hidden="true" />
          Mở Pixel Studio
        </Link>
        <Link
          href="/leaderboard"
          className="pv-btn-secondary inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 text-sm"
        >
          <Trophy className="h-4 w-4 text-[var(--pv-accent-text)]" aria-hidden="true" />
          Xem Bảng xếp hạng
        </Link>
      </div>
    </section>
  );

  const orderedSections =
    sectionOrder === 'daily-first'
      ? [dailySection, gamesSection, studioSection]
      : sectionOrder === 'studio-first'
        ? [studioSection, gamesSection, dailySection]
        : [gamesSection, dailySection, studioSection];

  return (
    <div className="space-y-8">
      {/* Crisp Neo-Arcade Hero (No eyebrow kicker, no gradient text) */}
      <section className="pv-surface overflow-hidden rounded-2xl p-4 sm:p-6 lg:p-8">
        <div className="grid items-center gap-6 lg:grid-cols-[1.35fr_0.85fr]">
          <div className="space-y-4">
            <h1 className="pv-display text-[clamp(1.35rem,3.6vw,2.5rem)] font-bold leading-tight text-[var(--pv-fg)]">
              PHÒNG MÁY PIXEL ARCADE TRONG TÚI BẠN
            </h1>
            <p className="max-w-[62ch] text-sm leading-relaxed text-[var(--pv-muted)] sm:text-base">
              6 tựa game pixel gốc 60 FPS với âm thanh 8-bit, trình vẽ Pixel Sprite Studio tự tạo Skin nhân vật và bảng xếp hạng toàn cầu — miễn phí 100%, siêu nhẹ cho máy yếu và cài thành App chơi offline.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1 sm:gap-3">
              <Link
                href="/play/neon-serpent"
                className="pv-btn-primary inline-flex min-h-[48px] items-center gap-2 rounded-xl px-5 text-sm sm:px-6"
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
          </div>

          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 sm:gap-2.5 lg:grid-cols-3">
            {GAMES_CATALOG.map((g) => (
              <Link
                key={g.slug}
                href={`/play/${g.slug}`}
                title={g.title}
                className="overflow-hidden rounded-xl border border-[var(--pv-border)] bg-[#090C18] p-1 transition-colors hover:border-[var(--pv-accent)]"
              >
                <PixelCoverArt
                  matrix={g.coverMatrix}
                  accentHex={g.accentHex}
                  ariaLabel={g.title}
                  className="aspect-square w-full"
                />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {orderedSections}
    </div>
  );
}
