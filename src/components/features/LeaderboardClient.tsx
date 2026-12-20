'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Trophy, Play } from 'lucide-react';
import { GAMES_CATALOG } from '@/data/games-catalog';
import type { LeaderboardEntry } from '@/lib/server/leaderboard';

function rankBadgeStyle(rank: number): string {
  if (rank === 1) return 'border-amber-400/45 bg-amber-400/18 text-amber-300';
  if (rank === 2) return 'border-slate-300/35 bg-slate-300/12 text-slate-200';
  if (rank === 3) return 'border-orange-400/35 bg-orange-400/14 text-orange-300';
  return 'border-[var(--pv-border)] bg-[var(--pv-surface-2)] text-[var(--pv-muted)]';
}

export function LeaderboardClient() {
  const [selectedGame, setSelectedGame] = useState<string>('global');
  const [mode, setMode] = useState<'normal' | 'hard'>('normal');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const qs = new URLSearchParams({
      game: selectedGame,
      mode,
      limit: '25',
    });
    fetch(`/api/scores?${qs.toString()}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : { entries: [] }))
      .then((data: { entries?: LeaderboardEntry[] }) => setEntries(data.entries ?? []))
      .catch(() => setEntries([]))
      .finally(() => setLoading(false));
  }, [selectedGame, mode]);

  const topScore = entries.length > 0 ? Math.max(1, entries[0].score) : 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="pv-heading text-2xl text-[var(--pv-fg)] sm:text-3xl">
            Bảng xếp hạng Arcade
          </h1>
          <p className="mt-1.5 max-w-[66ch] text-sm text-[var(--pv-muted)]">
            Tổng Arcade RP cộng điểm chuẩn hóa từ cả 6 game (tối đa 1.000 RP/game) và +50 RP cho mỗi thành tựu mở khóa.
          </p>
        </div>

        {selectedGame !== 'global' && (
          <div className="pv-surface-2 flex gap-1 rounded-xl p-1" role="group" aria-label="Chọn độ khó bảng xếp hạng">
            <button
              type="button"
              aria-pressed={mode === 'normal'}
              onClick={() => setMode('normal')}
              className={`min-h-[40px] rounded-lg px-3.5 text-xs font-semibold ${
                mode === 'normal'
                  ? 'pv-btn-tonal'
                  : 'text-[var(--pv-muted)] hover:bg-[var(--pv-surface)] hover:text-[var(--pv-fg)]'
              }`}
            >
              Chế độ Chuẩn
            </button>
            <button
              type="button"
              aria-pressed={mode === 'hard'}
              onClick={() => setMode('hard')}
              className={`min-h-[40px] rounded-lg px-3.5 text-xs font-semibold ${
                mode === 'hard'
                  ? 'pv-btn-tonal'
                  : 'text-[var(--pv-muted)] hover:bg-[var(--pv-surface)] hover:text-[var(--pv-fg)]'
              }`}
            >
              Chế độ Khó (1.5×)
            </button>
          </div>
        )}
      </div>

      {/* Game Selector Tabs */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Chọn bảng xếp hạng theo game">
        <button
          type="button"
          role="tab"
          aria-selected={selectedGame === 'global'}
          onClick={() => setSelectedGame('global')}
          className={`min-h-[44px] rounded-xl px-4 text-xs font-semibold ${
            selectedGame === 'global' ? 'pv-btn-tonal' : 'pv-btn-secondary text-[var(--pv-muted)] hover:text-[var(--pv-fg)]'
          }`}
        >
          Tổng Arcade RP
        </button>
        {GAMES_CATALOG.map((g) => {
          const active = selectedGame === g.slug;
          return (
            <button
              key={g.slug}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedGame(g.slug)}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-xs font-semibold ${
                active ? 'pv-btn-tonal' : 'pv-btn-secondary text-[var(--pv-muted)] hover:text-[var(--pv-fg)]'
              }`}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: g.accentHex }}
                aria-hidden="true"
              />
              {g.title}
            </button>
          );
        })}
      </div>

      <section className="pv-surface rounded-2xl p-5 sm:p-6">
        {loading ? (
          <div className="space-y-2.5">
            <div className="h-14 animate-pulse rounded-xl bg-[var(--pv-surface-2)]" />
            <div className="h-14 animate-pulse rounded-xl bg-[var(--pv-surface-2)]" />
            <div className="h-14 animate-pulse rounded-xl bg-[var(--pv-surface-2)]" />
          </div>
        ) : entries.length === 0 ? (
          <div className="py-10 text-center">
            <Trophy className="mx-auto h-10 w-10 text-[var(--pv-muted)]" aria-hidden="true" />
            <p className="mt-3 text-sm text-[var(--pv-muted)]">
              Chưa có kỷ lục nào trong mục này.
            </p>
            <Link
              href={selectedGame === 'global' ? '/play/neon-serpent' : `/play/${selectedGame}`}
              className="pv-btn-primary mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 text-sm"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              Chơi ngay để lập kỷ lục
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--pv-border)] text-xs font-semibold text-[var(--pv-muted)]">
                <tr>
                  <th className="py-2.5 pr-3">Hạng</th>
                  <th className="py-2.5 pr-3">Người chơi</th>
                  <th className="py-2.5 pr-3 text-right">
                    {selectedGame === 'global' ? 'Thành tựu' : 'Cấp độ'}
                  </th>
                  <th className="py-2.5 text-right">
                    {selectedGame === 'global' ? 'Arcade RP' : 'Điểm cao nhất'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--pv-border)]">
                {entries.map((entry) => {
                  const pct = Math.max(8, Math.round((entry.score / topScore) * 100));
                  const initial = (entry.displayName || 'P').slice(0, 1).toUpperCase();
                  return (
                    <tr key={`${entry.userId}-${entry.rank}`} className="transition-colors hover:bg-[var(--pv-surface-2)]/60">
                      <td className="py-3.5 pr-3">
                        <span
                          className={`pv-tabular inline-flex h-7 w-9 items-center justify-center rounded-lg border text-xs font-bold ${rankBadgeStyle(
                            entry.rank,
                          )}`}
                        >
                          #{entry.rank}
                        </span>
                      </td>
                      <td className="py-3.5 pr-3">
                        <div className="flex items-center gap-3">
                          <span
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--pv-border)] bg-[var(--pv-surface-2)] text-xs font-bold text-[var(--pv-fg)]"
                            aria-hidden="true"
                          >
                            {initial}
                          </span>
                          <div className="min-w-0">
                            <div className="truncate font-semibold text-[var(--pv-fg)]">{entry.displayName}</div>
                            <div className="truncate text-xs text-[var(--pv-muted)]">@{entry.username}</div>
                          </div>
                        </div>
                      </td>
                      <td className="pv-tabular py-3.5 pr-3 text-right text-[var(--pv-muted)]">
                        {selectedGame === 'global' ? `${entry.level}/18` : `Lv.${entry.level}`}
                      </td>
                      <td className="py-3.5 text-right">
                        <div className="pv-tabular font-bold text-[var(--pv-mint)]">
                          {entry.score.toLocaleString('vi-VN')}
                          {selectedGame === 'global' ? ' RP' : ''}
                        </div>
                        <div className="mt-1 ml-auto h-1 w-24 overflow-hidden rounded-full bg-[var(--pv-surface-2)]">
                          <div
                            className="h-full rounded-full bg-[var(--pv-mint)]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
