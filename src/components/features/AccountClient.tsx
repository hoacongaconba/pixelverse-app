'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { CloudUpload, LogOut, ShieldAlert, KeyRound, UserCheck, Trash2, User } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useLocalArcadeStore } from '@/hooks/useLocalArcadeStore';
import { useToast } from '@/components/ui/ToastProvider';
import { ScoreSparklineSvg } from '@/components/ui/ScoreSparklineSvg';
import { SpritePreview } from '@/components/ui/SpritePreview';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { GAMES_CATALOG } from '@/data/games-catalog';

interface AccountStatsPayload {
  summary: {
    totalRuns: number;
    arcadeRp: number;
    achievementsCount: number;
    spritesCount: number;
  };
  bestByGame: Record<string, number>;
  recentScores: {
    id: string;
    gameSlug: string;
    mode: string;
    score: number;
    level: number;
    createdAt: string;
  }[];
  sprites: {
    id: string;
    title: string;
    size: number;
    pixels: string[];
    category: string;
    isPublic: boolean;
  }[];
}

export function AccountClient() {
  const { user, equipped, loading, refreshUser, logout } = useAuth();
  const { pendingScores, pendingSprites, markAllSynced } = useLocalArcadeStore();
  const { pushToast } = useToast();

  const [stats, setStats] = useState<AccountStatsPayload | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [deleteSpriteId, setDeleteSpriteId] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    if (!user) {
      setStats(null);
      return;
    }
    const res = await fetch('/api/account/stats', { cache: 'no-store' });
    if (res.ok) {
      const data = (await res.json()) as AccountStatsPayload;
      setStats(data);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      setDisplayName(user.displayName);
      void loadStats();
    }
  }, [user, loadStats]);

  const handleSyncGuest = async () => {
    setSyncing(true);
    try {
      const res = await fetch('/api/account/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scores: pendingScores.map((s) => ({
            gameSlug: s.gameSlug,
            mode: s.mode,
            score: s.score,
            level: s.level,
            durationSec: s.durationSec,
            dailyKey: s.dailyKey,
            clientRefId: s.clientRefId,
          })),
          sprites: pendingSprites.map((sp) => ({
            title: sp.title,
            size: sp.size,
            pixels: sp.pixels,
            category: sp.category,
            isPublic: sp.isPublic,
            clientRefId: sp.clientRefId,
          })),
        }),
      });
      const data = (await res.json()) as {
        syncedScores?: number;
        syncedSprites?: number;
        error?: string;
      };
      if (!res.ok) {
        pushToast(data.error || 'Không thể đồng bộ dữ liệu.', 'error');
        return;
      }
      markAllSynced();
      pushToast(
        `Đã đồng bộ ${data.syncedScores ?? 0} điểm số & ${data.syncedSprites ?? 0} Sprite lên Cloud!`,
        'success',
      );
      await loadStats();
    } finally {
      setSyncing(false);
    }
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/account/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      pushToast(data.error || 'Không thể cập nhật hồ sơ.', 'error');
      return;
    }
    await refreshUser();
    pushToast('Đã cập nhật tên hiển thị!', 'success');
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/account/password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      pushToast(data.error || 'Không thể đổi mật khẩu.', 'error');
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
    pushToast('Đổi mật khẩu thành công!', 'success');
  };

  const handleDeleteSprite = async () => {
    if (!deleteSpriteId) return;
    const res = await fetch(`/api/sprites/${deleteSpriteId}`, { method: 'DELETE' });
    setDeleteSpriteId(null);
    if (res.ok) {
      pushToast('Đã xóa Sprite.', 'info');
      await loadStats();
    } else {
      pushToast('Không thể xóa Sprite này.', 'error');
    }
  };

  if (loading) {
    return <div className="pv-surface h-64 animate-pulse rounded-3xl" />;
  }

  if (!user) {
    return (
      <div className="pv-surface mx-auto max-w-lg rounded-3xl p-8 text-center">
        <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--pv-accent-soft)] text-[var(--pv-accent-text)]">
          <User className="h-7 w-7" aria-hidden="true" />
        </span>
        <h1 className="pv-heading text-2xl text-[var(--pv-fg)]">Hồ sơ PixelVerse</h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--pv-muted)]">
          Đăng nhập hoặc dùng tài khoản Demo 1 chạm để lưu điểm lên bảng xếp hạng toàn cầu, mở khóa 18 thành tựu và đồng bộ Skin giữa Web &amp; App.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/login" className="pv-btn-primary inline-flex min-h-[46px] items-center rounded-xl px-6 text-sm">
            Đăng nhập
          </Link>
          <Link href="/register" className="pv-btn-secondary inline-flex min-h-[46px] items-center rounded-xl px-6 text-sm">
            Tạo tài khoản
          </Link>
        </div>
      </div>
    );
  }

  const pendingCount = pendingScores.length + pendingSprites.length;

  return (
    <div className="space-y-6">
      <div className="pv-surface flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5 sm:p-6">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-[var(--pv-border)] bg-[#080B16]">
            {equipped.avatar ? (
              <SpritePreview
                pixels={equipped.avatar.pixels}
                size={equipped.avatar.size}
                displaySize={44}
                label={`Avatar ${user.displayName}`}
              />
            ) : (
              <User className="h-6 w-6 text-[var(--pv-mint)]" aria-hidden="true" />
            )}
          </div>
          <div>
            <h1 className="pv-heading text-2xl text-[var(--pv-fg)]">
              {user.displayName}
            </h1>
            <p className="mt-0.5 text-sm text-[var(--pv-muted)]">
              @{user.username} • {user.email}
              {user.isDemo ? ' • Tài khoản Demo dùng chung' : ''}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void logout()}
          className="pv-btn-secondary inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-sm"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Đăng xuất
        </button>
      </div>

      {user.isDemo && (
        <div className="flex items-start gap-3 rounded-2xl border border-[var(--pv-accent-ring)] bg-[var(--pv-accent-soft)] p-4 text-sm text-[var(--pv-fg)]">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[var(--pv-accent-text)]" aria-hidden="true" />
          <p>
            Bạn đang trải nghiệm <strong>tài khoản Demo dùng chung</strong>. Các thao tác đổi tên, đổi mật khẩu và đồng bộ dữ liệu khách được khóa bảo vệ — hãy đăng ký tài khoản riêng miễn phí để lưu tiến trình cá nhân vĩnh viễn.
          </p>
        </div>
      )}

      {pendingCount > 0 && (
        <div className="pv-surface flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
          <p className="text-sm text-[var(--pv-fg)]">
            Có <strong className="pv-tabular text-[var(--pv-accent-text)]">{pendingCount}</strong> dữ liệu chơi offline trên máy chưa đồng bộ lên Cloud.
          </p>
          <button
            type="button"
            disabled={syncing || user.isDemo}
            onClick={() => void handleSyncGuest()}
            className="pv-btn-primary inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-sm disabled:opacity-50"
          >
            <CloudUpload className="h-4 w-4" aria-hidden="true" />
            {syncing ? 'Đang đồng bộ...' : 'Đồng bộ lên Cloud'}
          </button>
        </div>
      )}

      {stats && (
        <div className="grid gap-5 lg:grid-cols-[1fr_1.1fr]">
          <div className="pv-surface space-y-4 rounded-2xl p-5">
            <h2 className="text-base font-bold text-[var(--pv-fg)]">Thống kê Arcade</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="pv-surface-2 rounded-xl p-3">
                <div className="text-[11px] font-semibold text-[var(--pv-muted)]">ARCADE RP</div>
                <div className="pv-tabular mt-1 text-xl font-bold text-[var(--pv-accent-text)]">
                  {stats.summary.arcadeRp.toLocaleString('vi-VN')}
                </div>
              </div>
              <div className="pv-surface-2 rounded-xl p-3">
                <div className="text-[11px] font-semibold text-[var(--pv-muted)]">SỐ VÁN</div>
                <div className="pv-tabular mt-1 text-xl font-bold text-[var(--pv-fg)]">
                  {stats.summary.totalRuns}
                </div>
              </div>
              <div className="pv-surface-2 rounded-xl p-3">
                <div className="text-[11px] font-semibold text-[var(--pv-muted)]">THÀNH TỰU</div>
                <div className="pv-tabular mt-1 text-xl font-bold text-[var(--pv-mint)]">
                  {stats.summary.achievementsCount}/18
                </div>
              </div>
              <div className="pv-surface-2 rounded-xl p-3">
                <div className="text-[11px] font-semibold text-[var(--pv-muted)]">SPRITE</div>
                <div className="pv-tabular mt-1 text-xl font-bold text-[var(--pv-fg)]">
                  {stats.summary.spritesCount}
                </div>
              </div>
            </div>

            <ScoreSparklineSvg values={stats.recentScores.map((s) => s.score)} />
          </div>

          <div className="pv-surface space-y-3 rounded-2xl p-5">
            <h2 className="text-base font-bold text-[var(--pv-fg)]">Kỷ lục theo từng tựa game</h2>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {GAMES_CATALOG.map((g) => (
                <Link
                  key={g.slug}
                  href={`/play/${g.slug}`}
                  className="pv-surface-2 flex min-h-[46px] items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-sm transition-colors hover:border-[var(--pv-accent)]"
                >
                  <span className="flex min-w-0 items-center gap-2 font-semibold text-[var(--pv-fg)]">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: g.accentHex }}
                      aria-hidden="true"
                    />
                    <span className="truncate">{g.title}</span>
                  </span>
                  <span className="pv-tabular font-bold text-[var(--pv-mint)]">
                    {(stats.bestByGame[g.slug] ?? 0).toLocaleString('vi-VN')}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      {stats && stats.sprites.length > 0 && (
        <section className="pv-surface space-y-3 rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[var(--pv-fg)]">Sprite đã lưu trên Cloud</h2>
            <Link href="/studio" className="text-xs font-semibold text-[var(--pv-accent-text)] hover:underline">
              Mở Studio vẽ thêm
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {stats.sprites.map((sp) => (
              <div key={sp.id} className="pv-surface-2 flex items-center justify-between gap-2 rounded-xl p-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-[#080B16]">
                    <SpritePreview pixels={sp.pixels} size={sp.size} displaySize={40} label={sp.title} />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold text-[var(--pv-fg)]">{sp.title}</div>
                    <div className="text-xs text-[var(--pv-muted)]">{sp.category}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDeleteSpriteId(sp.id)}
                  aria-label={`Xóa sprite ${sp.title}`}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[var(--pv-danger)] hover:bg-[var(--pv-danger-soft)]"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="grid gap-5 md:grid-cols-2">
        <form onSubmit={(e) => void handleProfileSave(e)} className="pv-surface space-y-4 rounded-2xl p-5">
          <h2 className="flex items-center gap-2 text-base font-bold text-[var(--pv-fg)]">
            <UserCheck className="h-4 w-4 text-[var(--pv-accent-text)]" aria-hidden="true" />
            Thông tin hiển thị
          </h2>
          <label className="block text-xs font-semibold text-[var(--pv-muted)]">
            Tên hiển thị
            <input
              type="text"
              autoComplete="name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              disabled={user.isDemo}
              maxLength={40}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--pv-border)] bg-[var(--pv-bg)] px-3 text-sm text-[var(--pv-fg)] disabled:opacity-50"
            />
          </label>
          <button
            type="submit"
            disabled={user.isDemo}
            className="pv-btn-primary min-h-[44px] rounded-xl px-5 text-sm disabled:opacity-50"
          >
            Lưu tên mới
          </button>
        </form>

        <form onSubmit={(e) => void handlePasswordChange(e)} className="pv-surface space-y-4 rounded-2xl p-5">
          <h2 className="flex items-center gap-2 text-base font-bold text-[var(--pv-fg)]">
            <KeyRound className="h-4 w-4 text-[var(--pv-accent-text)]" aria-hidden="true" />
            Đổi mật khẩu
          </h2>
          <label className="block text-xs font-semibold text-[var(--pv-muted)]">
            Mật khẩu hiện tại
            <input
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              disabled={user.isDemo}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--pv-border)] bg-[var(--pv-bg)] px-3 text-sm text-[var(--pv-fg)] disabled:opacity-50"
            />
          </label>
          <label className="block text-xs font-semibold text-[var(--pv-muted)]">
            Mật khẩu mới (tối thiểu 8 ký tự gồm chữ và số)
            <input
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              disabled={user.isDemo}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--pv-border)] bg-[var(--pv-bg)] px-3 text-sm text-[var(--pv-fg)] disabled:opacity-50"
            />
          </label>
          <button
            type="submit"
            disabled={user.isDemo}
            className="pv-btn-primary min-h-[44px] rounded-xl px-5 text-sm disabled:opacity-50"
          >
            Cập nhật mật khẩu
          </button>
        </form>
      </div>

      <ConfirmDialog
        open={Boolean(deleteSpriteId)}
        title="Xóa Sprite khỏi Cloud?"
        description="Hành động này sẽ xóa vĩnh viễn Sprite đã chọn. Các game đang trang bị Sprite này sẽ tự quay về đồ họa mặc định."
        confirmLabel="Xóa Sprite"
        destructive
        onConfirm={() => void handleDeleteSprite()}
        onCancel={() => setDeleteSpriteId(null)}
      />
    </div>
  );
}
