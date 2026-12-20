'use client';

import { useState, type MutableRefObject } from 'react';
import { ChevronUp, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import type { RawButtons } from '@/lib/pixel-engine/types';

interface VirtualGamepadProps {
  touchButtonsRef: MutableRefObject<RawButtons>;
  primaryLabel?: string;
  secondaryLabel?: string;
}

export function VirtualGamepad({
  touchButtonsRef,
  primaryLabel = 'A',
  secondaryLabel = 'B',
}: VirtualGamepadProps) {
  const [pressed, setPressed] = useState<Partial<Record<keyof RawButtons, boolean>>>({});

  const setKeyState = (key: keyof RawButtons, active: boolean) => {
    touchButtonsRef.current[key] = active;
    setPressed((prev) => (prev[key] === active ? prev : { ...prev, [key]: active }));
  };

  const bindButton = (key: keyof RawButtons) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unsupported
      }
      setKeyState(key, true);
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      setKeyState(key, false);
    },
    onLostPointerCapture: () => {
      setKeyState(key, false);
    },
    onPointerCancel: () => {
      setKeyState(key, false);
    },
  });

  const padBtnClass = (key: keyof RawButtons) =>
    `flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-lg border transition-colors ${
      pressed[key]
        ? 'border-[var(--pv-accent)] bg-[var(--pv-accent)] text-[var(--pv-accent-ink)]'
        : 'pv-btn-secondary'
    }`;

  return (
    <div
      className="pv-surface flex select-none items-center justify-between gap-3 rounded-xl px-3 py-3 sm:px-5 sm:py-4"
      style={{ touchAction: 'none' }}
      aria-label="Tay cầm điều khiển cảm ứng"
    >
      {/* Ergonomic Thumb D-Pad */}
      <div className="grid grid-cols-3 gap-1.5">
        <div />
        <button type="button" aria-label="Lên" {...bindButton('up')} className={padBtnClass('up')}>
          <ChevronUp className="h-6 w-6" aria-hidden="true" />
        </button>
        <div />
        <button type="button" aria-label="Trái" {...bindButton('left')} className={padBtnClass('left')}>
          <ChevronLeft className="h-6 w-6" aria-hidden="true" />
        </button>
        <button type="button" aria-label="Xuống" {...bindButton('down')} className={padBtnClass('down')}>
          <ChevronDown className="h-6 w-6" aria-hidden="true" />
        </button>
        <button type="button" aria-label="Phải" {...bindButton('right')} className={padBtnClass('right')}>
          <ChevronRight className="h-6 w-6" aria-hidden="true" />
        </button>
      </div>

      {/* Thumb Action Buttons A / B */}
      <div className="flex items-center gap-2.5 sm:gap-3.5">
        <button
          type="button"
          aria-label={`Nút phụ ${secondaryLabel}`}
          {...bindButton('actionB')}
          className={`pv-display flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-full border text-xs font-bold sm:text-sm ${
            pressed.actionB
              ? 'border-[var(--pv-mint)] bg-[var(--pv-mint)] text-[var(--pv-mint-ink)]'
              : 'pv-btn-secondary'
          }`}
        >
          {secondaryLabel}
        </button>
        <button
          type="button"
          aria-label={`Nút chính ${primaryLabel}`}
          {...bindButton('actionA')}
          className={`pv-display flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-full text-xs font-bold sm:text-sm ${
            pressed.actionA
              ? 'scale-95 bg-[var(--pv-accent-hover)] text-[var(--pv-accent-ink)]'
              : 'pv-btn-primary'
          }`}
        >
          {primaryLabel}
        </button>
      </div>
    </div>
  );
}
