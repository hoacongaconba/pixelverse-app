'use client';

import Link from 'next/link';
import { Heart, Play, Sparkles } from 'lucide-react';
import type { GameCatalogItem } from '@/data/games-catalog';
import { PixelCoverArt } from '@/components/ui/PixelCoverArt';

interface GameCardProps {
  game: GameCatalogItem;
  bestScore: number;
  isFavorite: boolean;
  onToggleFavorite: () => void;
}

export function GameCard({ game, bestScore, isFavorite, onToggleFavorite }: GameCardProps) {
  return (
    <article className="pv-surface pv-card-interactive group flex flex-col overflow-hidden rounded-2xl">
      {/* Recessed Arcade Cartridge Artwork Frame */}
      <div className="p-2.5 pb-0">
        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-[var(--pv-border)] bg-[#080B16] ring-1 ring-inset ring-white/5">
          <Link href={`/play/${game.slug}`} className="block h-full w-full" aria-label={`Chơi ${game.title}`}>
            <PixelCoverArt
              matrix={game.coverMatrix}
              accentHex={game.accentHex}
              ariaLabel={`Ảnh bìa pixel của ${game.title}`}
              className="pv-card-lift h-full w-full object-contain p-1.5"
            />
          </Link>

          <div className="pointer-events-none absolute top-2 right-2 flex items-center gap-1.5">
            {game.skinSlot !== 'none' && (
              <span className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#080B16]/85 px-2 py-1 text-[11px] font-semibold text-amber-300 backdrop-blur-xs">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                Hỗ trợ Skin
              </span>
            )}
            <button
              type="button"
              onClick={onToggleFavorite}
              aria-pressed={isFavorite}
              aria-label={isFavorite ? `Bỏ yêu thích ${game.title}` : `Yêu thích ${game.title}`}
              className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-lg border border-white/10 bg-[#080B16]/80 text-white transition-colors hover:border-white/25 hover:bg-[#080B16]"
            >
              <Heart
                className={`h-4 w-4 transition-transform ${
                  isFavorite ? 'scale-110 fill-rose-500 text-rose-500' : 'text-slate-300'
                }`}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>
      </div>

      {/* Card Content */}
      <div className="flex flex-1 flex-col p-4 pt-3.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--pv-fg)]">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: game.accentHex }}
              aria-hidden="true"
            />
            {game.categoryLabel}
          </span>
          <span className="inline-flex items-center gap-1.5 text-[var(--pv-muted)]">
            <span className="inline-flex gap-0.5" aria-hidden="true">
              {[1, 2, 3].map((dot) => (
                <span
                  key={dot}
                  className={`h-1.5 w-1.5 rounded-full ${
                    dot <= game.difficulty ? 'bg-[var(--pv-accent)]' : 'bg-[var(--pv-border-strong)]'
                  }`}
                />
              ))}
            </span>
            {game.difficultyLabel}
          </span>
        </div>

        <h3 className="mt-2 text-lg font-bold tracking-tight text-[var(--pv-fg)]">
          <Link href={`/play/${game.slug}`} className="transition-colors hover:text-[var(--pv-accent-text)]">
            {game.title}
          </Link>
        </h3>

        <p className="mt-1 line-clamp-2 flex-1 text-sm leading-relaxed text-[var(--pv-muted)]">
          {game.tagline}
        </p>

        <div className="mt-4 flex items-center justify-between gap-3 border-t border-[var(--pv-border)] pt-3.5">
          <div>
            <span className="block text-[11px] font-medium text-[var(--pv-muted)]">Kỷ lục cá nhân</span>
            {bestScore > 0 ? (
              <span className="pv-tabular text-sm font-bold text-[var(--pv-mint)]">
                {bestScore.toLocaleString('vi-VN')}
              </span>
            ) : (
              <span className="text-xs font-medium text-[var(--pv-muted)]">Chưa có kỷ lục</span>
            )}
          </div>
          <Link
            href={`/play/${game.slug}`}
            className="pv-btn-secondary inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-sm transition-colors group-hover:border-[var(--pv-accent)] group-hover:bg-[var(--pv-accent)] group-hover:text-[var(--pv-accent-ink)]"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            Chơi ngay
          </Link>
        </div>
      </div>
    </article>
  );
}
