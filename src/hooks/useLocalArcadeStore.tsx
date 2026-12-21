'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { GameSlug } from '@/lib/pixel-engine/types';
import { evaluateUnlockedAchievements } from '@/lib/progression/achievements';

export interface LocalScoreEntry {
  clientRefId: string;
  gameSlug: GameSlug;
  mode: 'normal' | 'hard' | 'daily';
  score: number;
  level: number;
  durationSec: number;
  dailyKey?: string;
  createdAt: string;
  synced?: boolean;
}

export interface LocalSpriteEntry {
  clientRefId: string;
  title: string;
  size: 16 | 32;
  pixels: string[];
  category: 'avatar' | 'ship' | 'hero' | 'art';
  isPublic: boolean;
  createdAt: string;
  synced?: boolean;
}

export interface LocalArcadeState {
  scores: LocalScoreEntry[];
  sprites: LocalSpriteEntry[];
  favorites: GameSlug[];
  crtFilter: boolean;
  soundEnabled: boolean;
  soundVolume: number;
  localEquippedShipId: string | null;
  localEquippedHeroId: string | null;
}

const STORAGE_KEY = 'pv_arcade_store_v1';
const MAX_PENDING = 50;

const DEFAULT_STORE: LocalArcadeState = {
  scores: [],
  sprites: [],
  favorites: [],
  crtFilter: false,
  soundEnabled: true,
  soundVolume: 70,
  localEquippedShipId: null,
  localEquippedHeroId: null,
};

function readStore(): LocalArcadeState {
  if (typeof window === 'undefined') return DEFAULT_STORE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STORE;
    const parsed = JSON.parse(raw) as Partial<LocalArcadeState>;
    return {
      ...DEFAULT_STORE,
      ...parsed,
      scores: Array.isArray(parsed.scores) ? parsed.scores.slice(0, 120) : [],
      sprites: Array.isArray(parsed.sprites) ? parsed.sprites.slice(0, 24) : [],
      favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
    };
  } catch {
    return DEFAULT_STORE;
  }
}

function writeStore(next: LocalArcadeState) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}

export function useLocalArcadeStore() {
  const [store, setStore] = useState<LocalArcadeState>(DEFAULT_STORE);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setStore(readStore());
    setHydrated(true);
  }, []);

  const updateStore = useCallback((updater: (prev: LocalArcadeState) => LocalArcadeState) => {
    setStore((prev) => {
      const next = updater(prev);
      writeStore(next);
      return next;
    });
  }, []);

  const addLocalScore = useCallback(
    (entry: Omit<LocalScoreEntry, 'clientRefId' | 'createdAt'> & { synced?: boolean }) => {
      const full: LocalScoreEntry = {
        ...entry,
        clientRefId: `pv-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        createdAt: new Date().toISOString(),
        synced: entry.synced ?? false,
      };
      updateStore((prev) => ({
        ...prev,
        scores: [full, ...prev.scores].slice(0, 120),
      }));
      return full;
    },
    [updateStore],
  );

  const addLocalSprite = useCallback(
    (entry: Omit<LocalSpriteEntry, 'clientRefId' | 'createdAt'> & { synced?: boolean }) => {
      const full: LocalSpriteEntry = {
        ...entry,
        clientRefId: `pv-sp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        createdAt: new Date().toISOString(),
        synced: entry.synced ?? false,
      };
      updateStore((prev) => ({
        ...prev,
        sprites: [full, ...prev.sprites].slice(0, 24),
      }));
      return full;
    },
    [updateStore],
  );

  const toggleFavorite = useCallback(
    (slug: GameSlug) => {
      updateStore((prev) => {
        const exists = prev.favorites.includes(slug);
        return {
          ...prev,
          favorites: exists ? prev.favorites.filter((s) => s !== slug) : [...prev.favorites, slug],
        };
      });
    },
    [updateStore],
  );

  const markAllSynced = useCallback(() => {
    updateStore((prev) => ({
      ...prev,
      scores: prev.scores.map((s) => ({ ...s, synced: true })),
      sprites: prev.sprites.map((sp) => ({ ...sp, synced: true })),
    }));
  }, [updateStore]);

  const setSettings = useCallback(
    (patch: Partial<Pick<LocalArcadeState, 'crtFilter' | 'soundEnabled' | 'soundVolume' | 'localEquippedShipId' | 'localEquippedHeroId'>>) => {
      updateStore((prev) => ({ ...prev, ...patch }));
    },
    [updateStore],
  );

  const pendingScores = useMemo(
    () => store.scores.filter((s) => !s.synced).slice(0, MAX_PENDING),
    [store.scores],
  );
  const pendingSprites = useMemo(
    () => store.sprites.filter((s) => !s.synced).slice(0, 20),
    [store.sprites],
  );
  const localAchievements = useMemo(
    () =>
      evaluateUnlockedAchievements({
        scores: store.scores,
        spriteCount: store.sprites.length,
      }),
    [store.scores, store.sprites.length],
  );

  const bestScoreMap = useMemo(() => {
    const map = new Map<GameSlug, number>();
    for (const s of store.scores) {
      const prev = map.get(s.gameSlug) ?? 0;
      if (s.score > prev) map.set(s.gameSlug, s.score);
    }
    return map;
  }, [store.scores]);

  const bestScoreFor = useCallback(
    (slug: GameSlug) => bestScoreMap.get(slug) ?? 0,
    [bestScoreMap],
  );

  return {
    store,
    hydrated,
    pendingScores,
    pendingSprites,
    localAchievements,
    bestScoreFor,
    addLocalScore,
    addLocalSprite,
    toggleFavorite,
    markAllSynced,
    setSettings,
  };
}
