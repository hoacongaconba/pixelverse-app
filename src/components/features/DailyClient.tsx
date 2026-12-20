'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Calendar, Clock, Play, Trophy, Hash } from 'lucide-react';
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

function rankBadgeStyle(rank: number): string {
  if (rank === 1) return 'border-amber-400/45 bg-amber-400/18 text-amber-300';
  if (rank === 2) return 'border-slate-300/35 bg-slate-300/12 text-slate-200';
  if (rank === 3) return 'border-orange-400/35 bg-orange-400/14 text-orange-300';
  return 'border-[var(--pv-border)] bg-[var(--pv-surface-2)] text-[var(--pv-muted)]';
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
      <div className="pv-surface grid items-center gap-6 rounded-3xl p-5 sm:p-7 md:grid-cols-[0.78fr_1.42fr]">
        <div className="mx-auto aspect-square w-full max-w-[240px] overflow-hidden rounded-2xl border border-[var(--pv-border)] bg-[#080B16] p-1.5 shadow-inner">
          <PixelCoverArt
            matrix={game.coverMatrix}
            accentHex={game.accentHex}
            ariaLabel={game.title}
            className="h-full w-full"
          />
        </div>

        <div className="space-y-4">
          <h1 className="pv-heading text-2xl text-[var(--pv-fg)] sm:text-3xl">
            Thử thách hôm nay:{' '}
            <span className="pv-display text-xl text-[var(--pv-accent-text)] sm:text-2xl">
              {game.title}
            </span>
          </h1>

          {/* Structured Telemetry Strip (placed below H1, never as an eyebrow above H1) */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="pv-surface-2 pv-tabular inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold text-[var(--pv-fg)]">
              <Calendar className="h-3.5 w-3.5 text-[var(--pv-accent-text)]" aria-hidden="true" />
              {daily.dailyKey} UTC
            </span>
            <span className="pv-tabular inline-flex items-center gap-1.5 rounded-lg border border-[var(--pv-mint)]/30 bg-[var(--pv-mint-soft)] px-2.5 py-1.5 font-semibold text-[var(--pv-mint)]">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              Đổi màn sau {nowMs === null ? '--:--:--' : formatCountdown(daily.resetsAtIso, nowMs)}
            </span>
            <span className="pv-surface-2 pv-tabular inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-medium text-[var(--pv-muted)]">
              <Hash className="h-3.5 w-3.5" aria-hidden="true" />
              Seed {daily.seed}
            </span>
          </div>

          <p className="max-w-[62ch] text-sm leading-relaxed text-[var(--pv-muted)]">
            {game.description} Mọi người chơi đều dùng chung hạt giống bản đồ hôm nay để thi đấu công bằng. Bạn có thể thử lại không giới hạn trong ngày để lập đỉnh bảng xếp hạng.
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

      <section className="pv-surface rounded-2xl p-5 sm:p-6">
        <h2 className="pv-heading flex items-center gap-2 text-lg text-[var(--pv-fg)]">
          <Trophy className="h-5 w-5 text-[var(--pv-accent-text)]" aria-hidden="true" />
          Bảng xếp hạng Daily ({daily.dailyKey})
        </h2>

        {loading ? (
          <div className="mt-4 space-y-2">
            <div className="h-12 animate-pulse rounded-xl bg-[var(--pv-surface-2)]" />
            <div className="h-12 animate-pulse rounded-xl bg-[var(--pv-surface-2)]" />
          </div>
        ) : leaderboard.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-[var(--pv-border-strong)] p-6 text-center">
            <p className="text-sm text-[var(--pv-muted)]">
              Chưa có ai hoàn thành Thử thách hôm nay. Hãy là người mở hàng!
            </p>
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--pv-border)] text-xs font-semibold text-[var(--pv-muted)]">
                <tr>
                  <th className="py-2.5 pr-3">Hạng</th>
                  <th className="py-2.5 pr-3">Người chơi</th>
                  <th className="py-2.5 pr-3 text-right">Cấp</th>
                  <th className="py-2.5 text-right">Điểm cao nhất</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--pv-border)]">
                {leaderboard.map((row) => (
                  <tr key={row.userId} className="transition-colors hover:bg-[var(--pv-surface-2)]/60">
                    <td className="py-3 pr-3">
                      <span
                        className={`pv-tabular inline-flex h-7 w-9 items-center justify-center rounded-lg border text-xs font-bold ${rankBadgeStyle(
                          row.rank,
                        )}`}
                      >
                        #{row.rank}
                      </span>
                    </td>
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
