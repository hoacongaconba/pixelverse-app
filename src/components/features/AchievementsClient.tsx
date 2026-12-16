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

  return (
    <div className="space-y-6">
      <div className="pv-surface flex flex-wrap items-center justify-between gap-4 rounded-2xl p-6">
        <div>
          <h1 className="pv-display text-2xl font-bold text-[var(--pv-fg)] sm:text-3xl">
            18 HUY HIỆU THÀNH TỰU
          </h1>
          <p className="mt-1 text-sm text-[var(--pv-muted)]">
            Mỗi thành tựu mở khóa cộng trực tiếp <strong className="text-[var(--pv-accent-text)]">+50 Arcade RP</strong> vào Bảng xếp hạng Tổng.
          </p>
        </div>
        <div className="pv-surface-2 rounded-xl px-5 py-3 text-center">
          <div className="pv-tabular text-2xl font-bold text-[var(--pv-mint)]">
            {unlockedCount}/{ACHIEVEMENTS_CATALOG.length}
          </div>
          <div className="text-xs text-[var(--pv-muted)]">Đã mở khóa</div>
        </div>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {ACHIEVEMENTS_CATALOG.map((ach) => {
          const unlocked = unlockedSet.has(ach.code);
          return (
            <div
              key={ach.code}
              className={`pv-surface flex items-start gap-3.5 rounded-xl p-4 ${
                unlocked ? 'border-[var(--pv-mint)]' : 'opacity-75'
              }`}
            >
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${
                  unlocked
                    ? 'bg-[var(--pv-mint)] text-[var(--pv-mint-ink)]'
                    : 'bg-[var(--pv-surface-2)] text-[var(--pv-muted)]'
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
                  <span className="pv-tabular shrink-0 text-xs font-semibold text-[var(--pv-accent-text)]">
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

      <div className="flex items-center gap-2 text-xs text-[var(--pv-muted)]">
        <Award className="h-4 w-4 text-[var(--pv-accent-text)]" aria-hidden="true" />
        <span>
          {user
            ? 'Thành tựu của bạn được xác thực tự động trên máy chủ mỗi khi lưu điểm hoặc sáng tác Sprite.'
            : 'Bạn đang ở chế độ Khách (lưu cục bộ). Đăng nhập tài khoản riêng để đồng bộ lên Cloud.'}
        </span>
      </div>
    </div>
  );
}
