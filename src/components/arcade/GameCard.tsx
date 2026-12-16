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
    <article className="pv-surface pv-card-virtual group flex flex-col overflow-hidden rounded-xl transition-transform duration-150 hover:-translate-y-0.5">
      <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-[var(--pv-border)] bg-[#090C18]">
        <Link href={`/play/${game.slug}`} className="block h-full w-full" aria-label={`Chơi ${game.title}`}>
          <PixelCoverArt
            matrix={game.coverMatrix}
            accentHex={game.accentHex}
            ariaLabel={`Ảnh bìa pixel của ${game.title}`}
            className="h-full w-full object-contain p-2 transition-transform duration-200 group-hover:scale-105"
          />
        </Link>
        <div className="pointer-events-none absolute top-2.5 right-2.5 flex items-center gap-1.5">
          {game.skinSlot !== 'none' && (
            <span className="inline-flex items-center gap-1 rounded-md bg-black/80 px-2 py-1 text-[11px] font-semibold text-amber-300">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Hỗ trợ Skin
            </span>
          )}
          <button
            type="button"
            onClick={onToggleFavorite}
            aria-label={isFavorite ? `Bỏ yêu thích ${game.title}` : `Yêu thích ${game.title}`}
            className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-lg bg-black/75 text-white hover:bg-black"
          >
            <Heart
              className={`h-4 w-4 ${isFavorite ? 'fill-rose-500 text-rose-500' : 'text-slate-300'}`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-[var(--pv-muted)]">
          <span className="font-semibold text-[var(--pv-accent-text)]">{game.categoryLabel}</span>
          <span>{game.difficultyLabel}</span>
        </div>

        <h3 className="mt-1.5 text-lg font-bold text-[var(--pv-fg)]">
          <Link href={`/play/${game.slug}`} className="hover:text-[var(--pv-accent-text)]">
            {game.title}
          </Link>
        </h3>

        <p className="mt-1.5 line-clamp-2 flex-1 text-sm leading-relaxed text-[var(--pv-muted)]">
          {game.tagline}
        </p>

        <div className="mt-4 flex items-center justify-between gap-3 border-t border-[var(--pv-border)] pt-3">
          <div>
            <span className="block text-[11px] text-[var(--pv-muted)]">KỶ LỤC CỦA BẠN</span>
            <span className="pv-tabular text-sm font-bold text-[var(--pv-fg)]">
              {bestScore > 0 ? bestScore.toLocaleString('vi-VN') : 'Chưa chơi'}
            </span>
          </div>
          <Link
            href={`/play/${game.slug}`}
            className="pv-btn-primary inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-4 text-sm"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            Chơi ngay
          </Link>
        </div>
      </div>
    </article>
  );
}
