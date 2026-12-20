'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Volume2, VolumeX, Tv, Maximize2, Gamepad } from 'lucide-react';
import type {
  GameEngineAdapter,
  GameMode,
  HudSnapshot,
  RawButtons,
} from '@/lib/pixel-engine/types';
import { createManagedGameLoop } from '@/lib/pixel-engine/game-loop';
import {
  computeInputSnapshot,
  createEmptyInput,
  mapKeyToButton,
  mergeRawButtons,
  pollWebGamepad,
} from '@/lib/pixel-engine/input-manager';
import { ChiptuneSynth } from '@/lib/pixel-engine/chiptune';
import { VirtualGamepad } from './VirtualGamepad';

interface GameCanvasStageProps {
  adapter: GameEngineAdapter<unknown>;
  mode: GameMode;
  seed: number;
  bestScore: number;
  crtEnabled: boolean;
  soundEnabled: boolean;
  soundVolume: number;
  customSkinPixels?: string[] | null;
  customSkinSize?: number;
  onToggleCrt: () => void;
  onToggleSound: () => void;
  onGameOver: (result: { score: number; level: number; durationSec: number }) => void;
}

export function GameCanvasStage({
  adapter,
  mode,
  seed,
  bestScore,
  crtEnabled,
  soundEnabled,
  soundVolume,
  customSkinPixels,
  customSkinSize = 16,
  onToggleCrt,
  onToggleSound,
  onGameOver,
}: GameCanvasStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageWrapperRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef<unknown>(null);
  const keyButtonsRef = useRef<RawButtons>(createEmptyInput());
  const touchButtonsRef = useRef<RawButtons>(createEmptyInput());
  const prevButtonsRef = useRef<RawButtons>(createEmptyInput());
  const synthRef = useRef<ChiptuneSynth | null>(null);
  const startedAtRef = useRef<number>(Date.now());
  const reportedGameOverRef = useRef<boolean>(false);
  const onGameOverRef = useRef(onGameOver);
  onGameOverRef.current = onGameOver;

  const [paused, setPaused] = useState(false);
  const [showTouchPad, setShowTouchPad] = useState(false);
  const [fps, setFps] = useState(60);
  const [hud, setHud] = useState<HudSnapshot>({
    score: 0,
    level: 1,
    lives: 1,
    combo: 0,
    status: 'playing',
  });

  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  useEffect(() => {
    if (!synthRef.current) synthRef.current = new ChiptuneSynth();
    synthRef.current.setConfig(soundEnabled, soundVolume);
  }, [soundEnabled, soundVolume]);

  useEffect(() => {
    return () => {
      synthRef.current?.dispose();
      synthRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches) {
      setShowTouchPad(true);
    }
  }, []);

  const initGame = useCallback(
    (nextSeed: number) => {
      const initial = adapter.createInitialState({
        seed: nextSeed,
        mode,
        customSkinPixels: customSkinPixels ?? null,
        customSkinSize,
      });
      stateRef.current = initial;
      prevButtonsRef.current = createEmptyInput();
      keyButtonsRef.current = createEmptyInput();
      touchButtonsRef.current = createEmptyInput();
      startedAtRef.current = Date.now();
      reportedGameOverRef.current = false;
      setPaused(false);
      setHud(adapter.getHud(initial));
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) adapter.render(ctx, initial);
    },
    [adapter, mode, customSkinPixels, customSkinSize],
  );

  useEffect(() => {
    initGame(seed);
  }, [initGame, seed]);

  useEffect(() => {
    const isTypingTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;
      if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        e.preventDefault();
        setPaused((prev) => !prev);
        return;
      }
      if (e.key === 'r' || e.key === 'R') {
        if (stateRef.current && adapter.getHud(stateRef.current).status === 'gameover') {
          e.preventDefault();
          initGame(mode === 'daily' ? seed : Date.now());
          return;
        }
      }
      if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        onToggleSound();
        return;
      }
      const btn = mapKeyToButton(e.key);
      if (btn) {
        e.preventDefault();
        keyButtonsRef.current[btn] = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const btn = mapKeyToButton(e.key);
      if (btn) {
        keyButtonsRef.current[btn] = false;
      }
    };

    const onBlur = () => {
      keyButtonsRef.current = createEmptyInput();
      touchButtonsRef.current = createEmptyInput();
    };

    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [adapter, initGame, mode, seed, onToggleSound]);

  useEffect(() => {
    let hudTickCounter = 0;

    const loop = createManagedGameLoop(
      (dtSec) => {
        if (pausedRef.current || !stateRef.current) return;
        const currentButtons = mergeRawButtons(
          keyButtonsRef.current,
          touchButtonsRef.current,
          pollWebGamepad(),
        );
        const snapshot = computeInputSnapshot(prevButtonsRef.current, currentButtons);
        prevButtonsRef.current = currentButtons;

        const { state: nextState, events } = adapter.step(stateRef.current, snapshot, dtSec);
        stateRef.current = nextState;

        if (events.length > 0 && synthRef.current) {
          for (const ev of events) {
            synthRef.current.play(ev);
          }
        }

        const nextHud = adapter.getHud(nextState);
        hudTickCounter += 1;
        if (hudTickCounter >= 4 || nextHud.status === 'gameover') {
          hudTickCounter = 0;
          setHud(nextHud);
        }

        if (nextHud.status === 'gameover' && !reportedGameOverRef.current) {
          reportedGameOverRef.current = true;
          const durationSec = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
          onGameOverRef.current({
            score: nextHud.score,
            level: nextHud.level,
            durationSec,
          });
        }
      },
      (measuredFps) => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (ctx && stateRef.current) {
          adapter.render(ctx, stateRef.current);
        }
        setFps((prev) => (Math.abs(prev - measuredFps) >= 3 ? measuredFps : prev));
      },
      () => {
        setPaused(true);
      },
    );

    loop.start();
    return () => {
      loop.stop();
    };
  }, [adapter]);

  const handleFullscreen = () => {
    const el = stageWrapperRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    } else {
      void el.requestFullscreen?.().catch(() => {});
    }
  };

  return (
    <div ref={stageWrapperRef} className="space-y-3">
      {/* Recessed Telemetry HUD + Touch-Safe Toolbar */}
      <div className="pv-surface flex flex-col gap-3 rounded-2xl p-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-4 sm:py-3">
        <div className="grid grid-cols-4 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-2.5">
          <div className="pv-surface-2 rounded-xl px-2.5 py-1.5 sm:px-3">
            <span className="block text-[10px] font-semibold tracking-wide text-[var(--pv-muted)]">ĐIỂM</span>
            <span className="pv-tabular text-base font-bold text-[var(--pv-accent-text)] sm:text-lg">
              {hud.score.toLocaleString('vi-VN')}
            </span>
          </div>
          <div className="pv-surface-2 rounded-xl px-2.5 py-1.5 sm:px-3">
            <span className="block text-[10px] font-semibold tracking-wide text-[var(--pv-muted)]">KỶ LỤC</span>
            <span className="pv-tabular text-base font-bold text-[var(--pv-fg)] sm:text-lg">
              {Math.max(bestScore, hud.score).toLocaleString('vi-VN')}
            </span>
          </div>
          <div className="pv-surface-2 rounded-xl px-2.5 py-1.5 sm:px-3">
            <span className="block text-[10px] font-semibold tracking-wide text-[var(--pv-muted)]">CẤP</span>
            <span className="pv-tabular text-base font-bold text-[var(--pv-mint)] sm:text-lg">{hud.level}</span>
          </div>
          <div className="pv-surface-2 rounded-xl px-2.5 py-1.5 sm:px-3">
            <span className="block text-[10px] font-semibold tracking-wide text-[var(--pv-muted)]">MẠNG</span>
            <span className="pv-tabular text-base font-bold text-[var(--pv-fg)] sm:text-lg">{hud.lives}</span>
          </div>
          {hud.combo > 1 && (
            <div className="col-span-2 rounded-xl border border-[var(--pv-accent-ring)] bg-[var(--pv-accent-soft)] px-2.5 py-1.5 sm:col-span-1 sm:px-3">
              <span className="block text-[10px] font-semibold text-[var(--pv-accent-text)]">COMBO</span>
              <span className="pv-tabular text-base font-bold text-[var(--pv-accent-text)]">
                x{hud.combo}
              </span>
            </div>
          )}
          {hud.extraLabel && (
            <span className="pv-surface-2 col-span-2 inline-flex items-center justify-center rounded-xl px-3 py-1.5 text-xs font-semibold text-[var(--pv-fg)] sm:col-span-1">
              {hud.extraLabel}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-1.5">
          <span className="pv-tabular hidden rounded-lg border border-[var(--pv-border)] bg-[var(--pv-surface-2)] px-2.5 py-1 text-[11px] font-medium text-[var(--pv-muted)] md:inline">
            {fps} FPS
          </span>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-pressed={paused}
            aria-label={paused ? 'Tiếp tục chơi' : 'Tạm dừng'}
            className="pv-btn-secondary flex h-11 w-11 items-center justify-center rounded-xl"
          >
            {paused ? <Play className="h-4 w-4" aria-hidden="true" /> : <Pause className="h-4 w-4" aria-hidden="true" />}
          </button>
          <button
            type="button"
            onClick={() => initGame(mode === 'daily' ? seed : Date.now())}
            aria-label="Chơi lại từ đầu"
            className="pv-btn-secondary flex h-11 w-11 items-center justify-center rounded-xl"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onToggleSound}
            aria-pressed={soundEnabled}
            aria-label={soundEnabled ? 'Tắt âm thanh 8-bit' : 'Bật âm thanh 8-bit'}
            className={`flex h-11 w-11 items-center justify-center rounded-xl ${
              soundEnabled
                ? 'border border-[var(--pv-mint)]/40 bg-[var(--pv-mint-soft)] text-[var(--pv-mint)]'
                : 'pv-btn-secondary text-[var(--pv-muted)]'
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <VolumeX className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={onToggleCrt}
            aria-pressed={crtEnabled}
            aria-label="Bật tắt bộ lọc CRT"
            title="Bộ lọc màn hình CRT"
            className={`flex h-11 w-11 items-center justify-center rounded-xl ${
              crtEnabled ? 'pv-btn-tonal' : 'pv-btn-secondary'
            }`}
          >
            <Tv className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setShowTouchPad((s) => !s)}
            aria-pressed={showTouchPad}
            aria-label="Ẩn hiện tay cầm cảm ứng"
            title="Tay cầm cảm ứng"
            className={`flex h-11 w-11 items-center justify-center rounded-xl ${
              showTouchPad ? 'pv-btn-tonal' : 'pv-btn-secondary'
            }`}
          >
            <Gamepad className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleFullscreen}
            aria-label="Toàn màn hình"
            className="pv-btn-secondary hidden h-11 w-11 items-center justify-center rounded-xl sm:flex"
          >
            <Maximize2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Arcade Cabinet Viewport */}
      <div className="pv-surface relative flex items-center justify-center overflow-hidden rounded-2xl bg-[#050711] p-2.5 sm:p-4">
        <canvas
          ref={canvasRef}
          width={adapter.logicalWidth}
          height={adapter.logicalHeight}
          data-testid="pixel-game-canvas"
          className="pv-pixel-canvas pv-stage-canvas w-full max-w-[720px] rounded-xl border border-white/10 object-contain shadow-2xl"
          style={{ aspectRatio: `${adapter.logicalWidth} / ${adapter.logicalHeight}` }}
        />

        {crtEnabled && <div className="pv-crt-overlay absolute inset-0 rounded-2xl" />}

        {paused && hud.status !== 'gameover' && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]">
            <div className="w-full max-w-xs space-y-3 rounded-2xl border border-white/15 bg-[#0F1322]/95 p-6 text-center shadow-2xl">
              <h2 className="pv-heading text-2xl text-white">TẠM DỪNG</h2>
              <p className="text-xs text-slate-300">
                Nhấn <kbd className="pv-kbd">P</kbd> hoặc bấm nút bên dưới để tiếp tục.
              </p>
              <button
                type="button"
                onClick={() => setPaused(false)}
                className="pv-btn-primary min-h-[44px] w-full rounded-xl px-6 text-sm"
              >
                Tiếp tục chơi
              </button>
            </div>
          </div>
        )}

        {hud.status === 'gameover' && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/80 p-4 backdrop-blur-[2px]">
            <div className="w-full max-w-xs space-y-3.5 rounded-2xl border border-amber-400/30 bg-[#0F1322]/95 p-6 text-center shadow-2xl">
              <h2 className="pv-display text-2xl font-bold text-amber-400">GAME OVER</h2>
              <div className="rounded-xl border border-white/10 bg-black/40 py-2.5">
                <span className="block text-[11px] font-medium text-slate-400">Điểm của bạn</span>
                <p className="pv-tabular text-2xl font-bold text-white">
                  {hud.score.toLocaleString('vi-VN')}
                </p>
              </div>
              <p className="text-xs leading-relaxed text-slate-300">
                {mode === 'zen'
                  ? 'Chế độ Zen luyện tập không tính vào bảng xếp hạng.'
                  : 'Điểm của bạn đã được lưu tự động.'}
              </p>
              <button
                type="button"
                onClick={() => initGame(mode === 'daily' ? seed : Date.now())}
                className="pv-btn-primary inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-6 text-sm"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Chơi lại ngay (R)
              </button>
            </div>
          </div>
        )}
      </div>

      {showTouchPad && (
        <VirtualGamepad
          touchButtonsRef={touchButtonsRef}
          primaryLabel={adapter.id === 'block-forge' ? 'THẢ' : 'A'}
          secondaryLabel={adapter.id === 'block-forge' ? 'GIỮ' : 'B'}
        />
      )}
    </div>
  );
}
