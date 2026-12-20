'use client';

import { useEffect, useState } from 'react';
import { Award, CheckCircle2, Lock } from 'lucide-react';
import { ACHIEVEMENTS_CATALOG } from '@/data/achievements-catalog';
import { useAuth } from '@/hooks/useAuth';
import { useLocalArcadeStore } from '@/hooks/useLocalArcadeStore';

export function AchievementsClient() {
  const { user } = useAuth();
  const { localAchievements } = useLocalArcadeStore();
  const [cloudCodes, setCloudCodes] = useState<string[]>([]);

  useEffect(() => {
    if (!user) {
      setCloudCodes([]);
      return;
    }
    fetch('/api/account/stats', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { achievements?: { code: string }[] } | null) => {
        setCloudCodes(data?.achievements?.map((a) => a.code) ?? []);
      })
      .catch(() => {});
  }, [user]);

  const unlockedSet = new Set(user ? cloudCodes : localAchievements);
  const unlockedCount = ACHIEVEMENTS_CATALOG.filter((a) => unlockedSet.has(a.code)).length;
  const totalCount = ACHIEVEMENTS_CATALOG.length;
  const pct = Math.round((unlockedCount / Math.max(1, totalCount)) * 100);
  const earnedRp = ACHIEVEMENTS_CATALOG.filter((a) => unlockedSet.has(a.code)).reduce(
    (sum, a) => sum + a.rpBonus,
    0,
  );

  return (
    <div className="space-y-6">
      <div className="pv-surface flex flex-col gap-5 rounded-3xl p-5 sm:flex-row sm:items-center sm:justify-between sm:p-7">
        <div className="space-y-2">
          <h1 className="pv-heading text-2xl text-[var(--pv-fg)] sm:text-3xl">
            18 Huy hiệu Thành tựu
          </h1>
          <p className="max-w-[60ch] text-sm text-[var(--pv-muted)]">
            Mỗi thành tựu mở khóa cộng trực tiếp <strong className="text-[var(--pv-accent-text)]">+50 Arcade RP</strong> vào Bảng xếp hạng Tổng.
          </p>
          <div className="flex items-center gap-3 pt-1">
            <div className="h-2 w-48 overflow-hidden rounded-full bg-[var(--pv-surface-2)] sm:w-64">
              <div
                className="h-full rounded-full bg-[var(--pv-mint)] transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="pv-tabular text-xs font-bold text-[var(--pv-fg)]">{pct}%</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="pv-surface-2 rounded-2xl px-5 py-3 text-center">
            <div className="pv-tabular text-2xl font-bold text-[var(--pv-mint)]">
              {unlockedCount}/{totalCount}
            </div>
            <div className="text-xs text-[var(--pv-muted)]">Đã mở khóa</div>
          </div>
          <div className="pv-surface-2 rounded-2xl px-5 py-3 text-center">
            <div className="pv-tabular text-2xl font-bold text-[var(--pv-accent-text)]">
              +{earnedRp}
            </div>
            <div className="text-xs text-[var(--pv-muted)]">Arcade RP</div>
          </div>
        </div>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {ACHIEVEMENTS_CATALOG.map((ach) => {
          const unlocked = unlockedSet.has(ach.code);
          return (
            <div
              key={ach.code}
              className={`pv-surface flex items-start gap-3.5 rounded-2xl p-4 transition-colors ${
                unlocked
                  ? 'border-[var(--pv-mint)]/55 bg-[var(--pv-surface)]'
                  : 'border-[var(--pv-border)]'
              }`}
            >
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
                  unlocked
                    ? 'border-[var(--pv-mint)]/40 bg-[var(--pv-mint-soft)] text-[var(--pv-mint)]'
                    : 'border-[var(--pv-border)] bg-[var(--pv-surface-2)] text-[var(--pv-muted)]'
                }`}
              >
                {unlocked ? (
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Lock className="h-5 w-5" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-[var(--pv-fg)]">{ach.title}</h2>
                  <span
                    className={`pv-tabular shrink-0 rounded-md px-2 py-0.5 text-xs font-semibold ${
                      unlocked
                        ? 'bg-[var(--pv-mint-soft)] text-[var(--pv-mint)]'
                        : 'bg-[var(--pv-surface-2)] text-[var(--pv-accent-text)]'
                    }`}
                  >
                    +{ach.rpBonus} RP
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[var(--pv-muted)]">
                  {ach.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="pv-surface-2 flex items-center gap-2.5 rounded-xl px-4 py-3 text-xs text-[var(--pv-muted)]">
        <Award className="h-4 w-4 shrink-0 text-[var(--pv-accent-text)]" aria-hidden="true" />
        <span>
          {user
            ? 'Thành tựu của bạn được xác thực tự động trên máy chủ mỗi khi lưu điểm hoặc sáng tác Sprite.'
            : 'Bạn đang ở chế độ Khách (lưu cục bộ). Đăng nhập tài khoản riêng để đồng bộ lên Cloud.'}
        </span>
      </div>
    </div>
  );
}
