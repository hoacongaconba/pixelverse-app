'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Calendar, Clock, Play, Trophy } from 'lucide-react';
import { getDailyChallengeInfo } from '@/lib/progression/daily';
import { getGameCatalogItem } from '@/data/games-catalog';
import { PixelCoverArt } from '@/components/ui/PixelCoverArt';
import type { LeaderboardEntry } from '@/lib/server/leaderboard';

function formatCountdown(targetIso: string, nowMs: number): string {
  const diffSec = Math.max(0, Math.floor((new Date(targetIso).getTime() - nowMs) / 1000));
  const h = String(Math.floor(diffSec / 3600)).padStart(2, '0');
  const m = String(Math.floor((diffSec % 3600) / 60)).padStart(2, '0');
  const s = String(diffSec % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export function DailyClient() {
  const daily = useMemo(() => getDailyChallengeInfo(), []);
  const game = useMemo(() => getGameCatalogItem(daily.gameSlug)!, [daily.gameSlug]);
  const [nowMs, setNowMs] = useState<number | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setNowMs(Date.now());
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    fetch('/api/daily', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { leaderboard?: LeaderboardEntry[] } | null) => {
        if (data?.leaderboard) setLeaderboard(data.leaderboard);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div className="pv-surface grid items-center gap-6 rounded-2xl p-6 md:grid-cols-[0.8fr_1.4fr]">
        <div className="mx-auto aspect-square w-full max-w-[240px] overflow-hidden rounded-xl border border-[var(--pv-border)] bg-[#090C18]">
          <PixelCoverArt
            matrix={game.coverMatrix}
            accentHex={game.accentHex}
            ariaLabel={game.title}
            className="h-full w-full p-2"
          />
        </div>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-[var(--pv-surface-2)] px-2.5 py-1 font-semibold text-[var(--pv-accent-text)]">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              {daily.dailyKey} (UTC)
            </span>
            <span className="pv-tabular inline-flex items-center gap-1.5 rounded-md bg-[var(--pv-surface-2)] px-2.5 py-1 font-semibold text-[var(--pv-mint)]">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              Đổi màn sau {nowMs === null ? '--:--:--' : formatCountdown(daily.resetsAtIso, nowMs)}
            </span>
          </div>

          <h1 className="pv-display text-2xl font-bold text-[var(--pv-fg)] sm:text-3xl">
            THỬ THÁCH HÔM NAY: {game.title}
          </h1>

          <p className="max-w-[65ch] text-sm leading-relaxed text-[var(--pv-muted)]">
            {game.description} Mọi người chơi đều dùng chung hạt giống bản đồ <span className="pv-tabular font-semibold text-[var(--pv-fg)]">#{daily.seed}</span> để thi đấu công bằng. Bạn có thể thử lại không giới hạn trong ngày để lấy điểm cao nhất.
          </p>

          <Link
            href={`/play/${game.slug}?mode=daily`}
            className="pv-btn-primary inline-flex min-h-[48px] items-center gap-2 rounded-xl px-6 text-sm"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            Vào đua Daily ngay
          </Link>
        </div>
      </div>

      <section className="pv-surface rounded-2xl p-5">
        <h2 className="flex items-center gap-2 text-lg font-bold text-[var(--pv-fg)]">
          <Trophy className="h-5 w-5 text-[var(--pv-accent-text)]" aria-hidden="true" />
          Bảng xếp hạng Daily ({daily.dailyKey})
        </h2>

        {loading ? (
          <div className="mt-4 h-28 animate-pulse rounded-xl bg-[var(--pv-surface-2)]" />
        ) : leaderboard.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--pv-muted)]">
            Chưa có ai hoàn thành Thử thách hôm nay. Hãy là người mở hàng!
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--pv-border)] text-xs text-[var(--pv-muted)]">
                <tr>
                  <th className="py-2 pr-3">Hạng</th>
                  <th className="py-2 pr-3">Người chơi</th>
                  <th className="py-2 pr-3 text-right">Cấp</th>
                  <th className="py-2 text-right">Điểm cao nhất</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--pv-border)]">
                {leaderboard.map((row) => (
                  <tr key={row.userId}>
                    <td className="pv-tabular py-3 pr-3 font-bold text-[var(--pv-accent-text)]">#{row.rank}</td>
                    <td className="py-3 pr-3 font-semibold text-[var(--pv-fg)]">{row.displayName}</td>
                    <td className="pv-tabular py-3 pr-3 text-right text-[var(--pv-muted)]">Lv.{row.level}</td>
                    <td className="pv-tabular py-3 text-right font-bold text-[var(--pv-mint)]">
                      {row.score.toLocaleString('vi-VN')}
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
