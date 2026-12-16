'use client';

import type { MutableRefObject } from 'react';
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
  const bindButton = (key: keyof RawButtons) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      touchButtonsRef.current[key] = true;
    },
    onPointerUp: (e: React.PointerEvent) => {
      e.preventDefault();
      touchButtonsRef.current[key] = false;
    },
    onPointerLeave: () => {
      touchButtonsRef.current[key] = false;
    },
    onPointerCancel: () => {
      touchButtonsRef.current[key] = false;
    },
  });

  return (
    <div
      className="pv-surface flex select-none items-center justify-between gap-4 rounded-xl p-4"
      style={{ touchAction: 'none' }}
      aria-label="Tay cầm điều khiển cảm ứng"
    >
      {/* D-Pad */}
      <div className="grid grid-cols-3 gap-1.5">
        <div />
        <button
          type="button"
          aria-label="Lên"
          {...bindButton('up')}
          className="pv-btn-secondary flex h-14 w-14 items-center justify-center rounded-lg active:bg-[var(--pv-accent)] active:text-[var(--pv-accent-ink)]"
        >
          <ChevronUp className="h-6 w-6" aria-hidden="true" />
        </button>
        <div />
        <button
          type="button"
          aria-label="Trái"
          {...bindButton('left')}
          className="pv-btn-secondary flex h-14 w-14 items-center justify-center rounded-lg active:bg-[var(--pv-accent)] active:text-[var(--pv-accent-ink)]"
        >
          <ChevronLeft className="h-6 w-6" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="Xuống"
          {...bindButton('down')}
          className="pv-btn-secondary flex h-14 w-14 items-center justify-center rounded-lg active:bg-[var(--pv-accent)] active:text-[var(--pv-accent-ink)]"
        >
          <ChevronDown className="h-6 w-6" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="Phải"
          {...bindButton('right')}
          className="pv-btn-secondary flex h-14 w-14 items-center justify-center rounded-lg active:bg-[var(--pv-accent)] active:text-[var(--pv-accent-ink)]"
        >
          <ChevronRight className="h-6 w-6" aria-hidden="true" />
        </button>
      </div>

      {/* Action Buttons A / B */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label={`Nút phụ ${secondaryLabel}`}
          {...bindButton('actionB')}
          className="pv-btn-secondary pv-display flex h-16 w-16 items-center justify-center rounded-full text-sm font-bold active:bg-[var(--pv-mint)] active:text-[var(--pv-mint-ink)]"
        >
          {secondaryLabel}
        </button>
        <button
          type="button"
          aria-label={`Nút chính ${primaryLabel}`}
          {...bindButton('actionA')}
          className="pv-btn-primary pv-display flex h-16 w-16 items-center justify-center rounded-full text-sm font-bold"
        >
          {primaryLabel}
        </button>
      </div>
    </div>
  );
}
