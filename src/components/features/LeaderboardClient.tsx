'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Trophy, Play } from 'lucide-react';
import { GAMES_CATALOG } from '@/data/games-catalog';
import type { LeaderboardEntry } from '@/lib/server/leaderboard';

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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="pv-display text-2xl font-bold text-[var(--pv-fg)] sm:text-3xl">
            BẢNG XẾP HẠNG ARCADE
          </h1>
          <p className="mt-1 text-sm text-[var(--pv-muted)]">
            Tổng Arcade RP cộng điểm chuẩn hóa từ cả 6 game (tối đa 1.000 RP/game) và +50 RP cho mỗi thành tựu.
          </p>
        </div>

        {selectedGame !== 'global' && (
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setMode('normal')}
              className={`min-h-[40px] rounded-lg px-3.5 text-xs font-semibold ${
                mode === 'normal' ? 'pv-btn-primary' : 'pv-btn-secondary'
              }`}
            >
              Chế độ Chuẩn
            </button>
            <button
              type="button"
              onClick={() => setMode('hard')}
              className={`min-h-[40px] rounded-lg px-3.5 text-xs font-semibold ${
                mode === 'hard' ? 'pv-btn-primary' : 'pv-btn-secondary'
              }`}
            >
              Chế độ Khó (1.5×)
            </button>
          </div>
        )}
      </div>

      {/* Game Selector Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSelectedGame('global')}
          className={`min-h-[44px] rounded-lg px-3.5 text-xs font-semibold ${
            selectedGame === 'global' ? 'pv-btn-primary' : 'pv-btn-secondary'
          }`}
        >
          Tổng Arcade RP
        </button>
        {GAMES_CATALOG.map((g) => (
          <button
            key={g.slug}
            type="button"
            onClick={() => setSelectedGame(g.slug)}
            className={`min-h-[44px] rounded-lg px-3.5 text-xs font-semibold ${
              selectedGame === g.slug ? 'pv-btn-primary' : 'pv-btn-secondary'
            }`}
          >
            {g.title}
          </button>
        ))}
      </div>

      <section className="pv-surface rounded-2xl p-5">
        {loading ? (
          <div className="h-44 animate-pulse rounded-xl bg-[var(--pv-surface-2)]" />
        ) : entries.length === 0 ? (
          <div className="py-10 text-center">
            <Trophy className="mx-auto h-10 w-10 text-[var(--pv-muted)]" aria-hidden="true" />
            <p className="mt-3 text-sm text-[var(--pv-muted)]">
              Chưa có kỷ lục nào trong mục này.
            </p>
            <Link
              href={selectedGame === 'global' ? '/play/neon-serpent' : `/play/${selectedGame}`}
              className="pv-btn-primary mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-lg px-5 text-sm"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              Chơi ngay để lập kỷ lục
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--pv-border)] text-xs text-[var(--pv-muted)]">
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
                {entries.map((entry) => (
                  <tr key={`${entry.userId}-${entry.rank}`}>
                    <td className="pv-tabular py-3 pr-3 font-bold text-[var(--pv-accent-text)]">
                      #{entry.rank}
                    </td>
                    <td className="py-3 pr-3">
                      <div className="font-semibold text-[var(--pv-fg)]">{entry.displayName}</div>
                      <div className="text-xs text-[var(--pv-muted)]">@{entry.username}</div>
                    </td>
                    <td className="pv-tabular py-3 pr-3 text-right text-[var(--pv-muted)]">
                      {selectedGame === 'global' ? `${entry.level}/18` : `Lv.${entry.level}`}
                    </td>
                    <td className="pv-tabular py-3 text-right font-bold text-[var(--pv-mint)]">
                      {entry.score.toLocaleString('vi-VN')}
                      {selectedGame === 'global' ? ' RP' : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
