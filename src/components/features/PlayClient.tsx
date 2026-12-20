'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, Trophy, Palette, Keyboard } from 'lucide-react';
import { getGameAdapter } from '@/lib/games/registry';
import { getGameCatalogItem } from '@/data/games-catalog';
import { getDailyChallengeInfo } from '@/lib/progression/daily';
import type { GameMode, GameSlug } from '@/lib/pixel-engine/types';
import { useAuth } from '@/hooks/useAuth';
import { useGameContext } from '@/hooks/useGameContext';
import { useLocalArcadeStore } from '@/hooks/useLocalArcadeStore';
import { useToast } from '@/components/ui/ToastProvider';
import { GameCanvasStage } from '@/components/arcade/GameCanvasStage';
import { SpritePreview } from '@/components/ui/SpritePreview';
import type { LeaderboardEntry } from '@/lib/server/leaderboard';

const MODE_LABELS: { mode: GameMode; label: string; desc: string }[] = [
  { mode: 'normal', label: 'Chuẩn', desc: 'Xếp hạng' },
  { mode: 'hard', label: 'Khó (1.5×)', desc: 'Nhân điểm' },
  { mode: 'daily', label: 'Daily UTC', desc: 'Seed hôm nay' },
  { mode: 'zen', label: 'Zen', desc: 'Luyện tập' },
];

export function PlayClient({ slug }: { slug: string }) {
  const searchParams = useSearchParams();
  const initialModeParam = searchParams.get('mode');
  const initialMode: GameMode =
    initialModeParam === 'hard' || initialModeParam === 'daily' || initialModeParam === 'zen'
      ? initialModeParam
      : 'normal';

  const adapter = getGameAdapter(slug);
  const catalog = getGameCatalogItem(slug);
  const daily = useMemo(() => getDailyChallengeInfo(), []);

  const { user, equipped } = useAuth();
  const { setGameContext } = useGameContext();
  const { store, bestScoreFor, addLocalScore, setSettings } = useLocalArcadeStore();
  const { pushToast } = useToast();

  const [mode, setMode] = useState<GameMode>(initialMode);
  const [seed, setSeed] = useState<number>(() =>
    initialMode === 'daily' ? daily.seed : 20261215,
  );
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);

  const bestScore = catalog ? bestScoreFor(catalog.slug) : 0;

  useEffect(() => {
    if (!catalog) return;
    setGameContext({ activeGameSlug: catalog.slug, currentBestScore: bestScore });
    return () => setGameContext({});
  }, [catalog, bestScore, setGameContext]);

  const fetchBoard = useCallback(async () => {
    if (!catalog || mode === 'zen') {
      setLeaderboard([]);
      return;
    }
    try {
      const qs = new URLSearchParams({
        game: catalog.slug,
        mode,
        limit: '8',
        ...(mode === 'daily' ? { dailyKey: daily.dailyKey } : {}),
      });
      const res = await fetch(`/api/scores?${qs.toString()}`, { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as { entries: LeaderboardEntry[] };
        setLeaderboard(data.entries ?? []);
      }
    } catch {
      // Offline fallback: leave current board intact
    }
  }, [catalog, mode, daily.dailyKey]);

  useEffect(() => {
    void fetchBoard();
  }, [fetchBoard]);

  // Resolve active custom skin (Cloud equipped -> Local equipped -> built-in default)
  const activeSkin = useMemo(() => {
    if (!catalog || catalog.skinSlot === 'none') return null;
    if (catalog.skinSlot === 'ship') {
      if (equipped.ship) return equipped.ship;
      if (store.localEquippedShipId) {
        const found = store.sprites.find((s) => s.clientRefId === store.localEquippedShipId);
        if (found) return { size: found.size, pixels: found.pixels };
      }
    }
    if (catalog.skinSlot === 'hero') {
      if (equipped.hero) return equipped.hero;
      if (store.localEquippedHeroId) {
        const found = store.sprites.find((s) => s.clientRefId === store.localEquippedHeroId);
        if (found) return { size: found.size, pixels: found.pixels };
      }
    }
    return null;
  }, [catalog, equipped, store.localEquippedShipId, store.localEquippedHeroId, store.sprites]);

  const handleModeChange = (nextMode: GameMode) => {
    setMode(nextMode);
    setSeed(nextMode === 'daily' ? daily.seed : Date.now());
  };

  const handleGameOver = useCallback(
    async ({ score, level, durationSec }: { score: number; level: number; durationSec: number }) => {
      if (!catalog || mode === 'zen' || score <= 0) return;

      const localEntry = addLocalScore({
        gameSlug: catalog.slug as GameSlug,
        mode,
        score,
        level,
        durationSec,
        dailyKey: mode === 'daily' ? daily.dailyKey : undefined,
        synced: false,
      });

      if (!user) {
        pushToast(`Đã lưu ${score.toLocaleString('vi-VN')} điểm vào máy (Đăng nhập để lên Bảng XH).`, 'info');
        return;
      }

      try {
        const res = await fetch('/api/scores', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            gameSlug: catalog.slug,
            mode,
            score,
            level,
            durationSec,
            dailyKey: mode === 'daily' ? daily.dailyKey : undefined,
            clientRefId: localEntry.clientRefId,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { newAchievements?: string[] };
          pushToast(`Đã ghi nhận ${score.toLocaleString('vi-VN')} điểm lên Bảng xếp hạng!`, 'success');
          if (data.newAchievements && data.newAchievements.length > 0) {
            pushToast(`Mở khóa ${data.newAchievements.length} thành tựu mới!`, 'success');
          }
          void fetchBoard();
        }
      } catch {
        pushToast('Đang ngoại tuyến — điểm đã được lưu tạm để đồng bộ sau.', 'info');
      }
    },
    [catalog, mode, addLocalScore, daily.dailyKey, user, pushToast, fetchBoard],
  );

  if (!adapter || !catalog) {
    return (
      <div className="pv-surface rounded-xl p-8 text-center">
        <h1 className="text-xl font-bold text-[var(--pv-fg)]">Không tìm thấy tựa game này</h1>
        <Link href="/" className="pv-btn-primary mt-4 inline-flex min-h-[44px] items-center rounded-lg px-5 text-sm">
          Quay về Arcade
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/"
            aria-label="Quay lại sảnh Arcade"
            className="pv-btn-secondary flex h-11 w-11 shrink-0 items-center justify-center rounded-lg"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Link>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="pv-display truncate text-lg font-bold text-[var(--pv-fg)] sm:text-2xl">
                {catalog.title}
              </h1>
              {activeSkin && (
                <span className="pv-surface-2 inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-semibold text-[var(--pv-mint)]">
                  <SpritePreview pixels={activeSkin.pixels} size={activeSkin.size} displaySize={18} label="Skin đang dùng" />
                  Skin đang bật
                </span>
              )}
            </div>
            <p className="truncate text-xs text-[var(--pv-muted)] sm:text-sm">{catalog.tagline}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap" role="group" aria-label="Chọn chế độ chơi">
          {MODE_LABELS.map((item) => (
            <button
              key={item.mode}
              type="button"
              onClick={() => handleModeChange(item.mode)}
              className={`min-h-[44px] rounded-lg px-3 text-xs font-semibold ${
                mode === item.mode
                  ? 'pv-btn-primary'
                  : 'pv-btn-secondary text-[var(--pv-muted)] hover:text-[var(--pv-fg)]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.55fr_0.75fr]">
        <GameCanvasStage
          adapter={adapter}
          mode={mode}
          seed={seed}
          bestScore={bestScore}
          crtEnabled={store.crtFilter}
          soundEnabled={store.soundEnabled}
          soundVolume={store.soundVolume}
          customSkinPixels={activeSkin?.pixels ?? null}
          customSkinSize={activeSkin?.size ?? 16}
          onToggleCrt={() => setSettings({ crtFilter: !store.crtFilter })}
          onToggleSound={() => setSettings({ soundEnabled: !store.soundEnabled })}
          onGameOver={handleGameOver}
        />

        <aside className="grid gap-4 md:grid-cols-2 lg:grid-cols-1 lg:content-start">
          <div className="pv-surface rounded-xl p-4">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[var(--pv-fg)]">
              <Keyboard className="h-4 w-4 text-[var(--pv-accent-text)]" aria-hidden="true" />
              Điều khiển &amp; Mẹo chơi
            </h2>
            <p className="mt-2 text-xs font-semibold text-[var(--pv-accent-text)]">
              {catalog.controlsSummary}
            </p>
            <ul className="mt-2.5 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-[var(--pv-muted)]">
              {catalog.tips.map((tip, i) => (
                <li key={i}>{tip}</li>
              ))}
            </ul>
            {catalog.skinSlot !== 'none' && (
              <Link
                href="/studio"
                className="pv-btn-secondary mt-3 inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg text-xs"
              >
                <Palette className="h-3.5 w-3.5 text-[var(--pv-mint)]" aria-hidden="true" />
                Tùy biến Skin {catalog.skinSlot === 'ship' ? 'Phi thuyền' : 'Hero'} trong Studio
              </Link>
            )}
          </div>

          <div className="pv-surface rounded-xl p-4">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-bold text-[var(--pv-fg)]">
                <Trophy className="h-4 w-4 text-[var(--pv-accent-text)]" aria-hidden="true" />
                Top {mode === 'daily' ? 'Hôm nay' : mode === 'hard' ? 'Chế độ Khó' : 'Bảng XH'}
              </h2>
              <Link href="/leaderboard" className="text-xs font-semibold text-[var(--pv-accent-text)] hover:underline">
                Xem tất cả
              </Link>
            </div>
            {mode === 'zen' ? (
              <p className="mt-3 text-xs text-[var(--pv-muted)]">
                Chế độ Zen là chế độ luyện tập tự do — chuyển sang Chuẩn, Khó hoặc Daily để đua điểm.
              </p>
            ) : leaderboard.length === 0 ? (
              <p className="mt-3 text-xs text-[var(--pv-muted)]">
                Chưa có kỷ lục nào trong chế độ này. Hãy là người đầu tiên lập đỉnh!
              </p>
            ) : (
              <ol className="mt-3 space-y-2">
                {leaderboard.map((entry) => (
                  <li
                    key={`${entry.userId}-${entry.rank}`}
                    className="pv-surface-2 flex items-center justify-between rounded-lg px-3 py-2 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="pv-tabular w-5 font-bold text-[var(--pv-accent-text)]">
                        #{entry.rank}
                      </span>
                      <span className="truncate font-semibold text-[var(--pv-fg)]">
                        {entry.displayName}
                      </span>
                    </div>
                    <span className="pv-tabular font-bold text-[var(--pv-mint)]">
                      {entry.score.toLocaleString('vi-VN')}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
