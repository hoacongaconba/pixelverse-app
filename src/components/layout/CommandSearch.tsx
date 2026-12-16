'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Gamepad2, Palette, Trophy, Calendar, Award, User, X } from 'lucide-react';
import { GAMES_CATALOG } from '@/data/games-catalog';

interface SearchItem {
  label: string;
  subtitle: string;
  href: string;
  kind: 'game' | 'page';
}

const STATIC_PAGES: SearchItem[] = [
  { label: 'Pixel Sprite Studio', subtitle: 'Vẽ avatar & skin nhân vật 16×16 / 32×32', href: '/studio', kind: 'page' },
  { label: 'Thử thách Hàng ngày', subtitle: 'Chơi seed cố định theo ngày UTC', href: '/daily', kind: 'page' },
  { label: 'Bảng xếp hạng', subtitle: 'Xếp hạng Tổng Arcade RP & từng tựa game', href: '/leaderboard', kind: 'page' },
  { label: 'Thành tựu', subtitle: '18 huy hiệu pixel mở khóa', href: '/achievements', kind: 'page' },
  { label: 'Hồ sơ tài khoản', subtitle: 'Thống kê, sprite đã vẽ & đồng bộ Cloud', href: '/account', kind: 'page' },
];

export function CommandSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const router = useRouter();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const allItems = useMemo<SearchItem[]>(
    () => [
      ...GAMES_CATALOG.map((g) => ({
        label: g.title,
        subtitle: `${g.categoryLabel} • ${g.tagline}`,
        href: `/play/${g.slug}`,
        kind: 'game' as const,
      })),
      ...STATIC_PAGES,
    ],
    [],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems;
    return allItems.filter(
      (item) =>
        item.label.toLowerCase().includes(q) || item.subtitle.toLowerCase().includes(q),
    );
  }, [allItems, query]);

  const navigate = (href: string) => {
    setOpen(false);
    setQuery('');
    router.push(href);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Mở tìm kiếm nhanh (Ctrl+K)"
        className="pv-btn-secondary flex h-11 items-center gap-2 rounded-lg px-3 text-sm text-[var(--pv-muted)]"
      >
        <Search className="h-4 w-4 text-[var(--pv-fg)]" aria-hidden="true" />
        <span className="hidden lg:inline">Tìm game...</span>
        <kbd className="pv-tabular hidden rounded border border-[var(--pv-border)] px-1.5 py-0.5 text-[11px] lg:inline">
          Ctrl K
        </kbd>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 p-4 pt-20"
          role="dialog"
          aria-modal="true"
          aria-label="Tìm kiếm nhanh PixelVerse"
          onClick={() => setOpen(false)}
        >
          <div
            className="pv-surface w-full max-w-lg overflow-hidden rounded-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 border-b border-[var(--pv-border)] px-4 py-3">
              <Search className="h-4 w-4 text-[var(--pv-muted)]" aria-hidden="true" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm tên game, thể loại, Studio, Bảng xếp hạng..."
                aria-label="Nhập từ khóa tìm kiếm"
                className="w-full bg-transparent text-sm text-[var(--pv-fg)] placeholder:text-[var(--pv-muted)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Đóng hộp tìm kiếm"
                className="rounded p-1 text-[var(--pv-muted)] hover:text-[var(--pv-fg)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <ul className="max-h-80 overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <li className="px-3 py-6 text-center text-sm text-[var(--pv-muted)]">
                  Không tìm thấy mục nào khớp với &ldquo;{query}&rdquo;.
                </li>
              ) : (
                filtered.map((item) => (
                  <li key={item.href}>
                    <button
                      type="button"
                      onClick={() => navigate(item.href)}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-[var(--pv-surface-2)]"
                    >
                      {item.kind === 'game' ? (
                        <Gamepad2 className="h-4 w-4 shrink-0 text-[var(--pv-accent-text)]" aria-hidden="true" />
                      ) : item.href === '/studio' ? (
                        <Palette className="h-4 w-4 shrink-0 text-[var(--pv-mint)]" aria-hidden="true" />
                      ) : item.href === '/daily' ? (
                        <Calendar className="h-4 w-4 shrink-0 text-[var(--pv-accent-text)]" aria-hidden="true" />
                      ) : item.href === '/leaderboard' ? (
                        <Trophy className="h-4 w-4 shrink-0 text-[var(--pv-accent-text)]" aria-hidden="true" />
                      ) : item.href === '/achievements' ? (
                        <Award className="h-4 w-4 shrink-0 text-[var(--pv-mint)]" aria-hidden="true" />
                      ) : (
                        <User className="h-4 w-4 shrink-0 text-[var(--pv-muted)]" aria-hidden="true" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold text-[var(--pv-fg)]">{item.label}</div>
                        <div className="truncate text-xs text-[var(--pv-muted)]">{item.subtitle}</div>
                      </div>
                    </button>
                  </li>
                ))
              )}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}
