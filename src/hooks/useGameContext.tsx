'use client';

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { GameSlug } from '@/lib/pixel-engine/types';

export interface ActiveGameContextState {
  activeGameSlug?: GameSlug;
  currentBestScore?: number;
}

interface GameContextValue {
  context: ActiveGameContextState;
  setGameContext: (next: ActiveGameContextState) => void;
}

const GameContext = createContext<GameContextValue | null>(null);

export function GameContextProvider({ children }: { children: ReactNode }) {
  const [context, setContextState] = useState<ActiveGameContextState>({});

  const setGameContext = useCallback((next: ActiveGameContextState) => {
    setContextState((prev) => {
      if (
        prev.activeGameSlug === next.activeGameSlug &&
        prev.currentBestScore === next.currentBestScore
      ) {
        return prev;
      }
      return next;
    });
  }, []);

  const value = useMemo(() => ({ context, setGameContext }), [context, setGameContext]);
  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGameContext() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGameContext must be used inside GameContextProvider');
  return ctx;
}
