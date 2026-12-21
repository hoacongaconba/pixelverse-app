import type { GameSlug } from '@/lib/pixel-engine/types';
import { ALL_GAME_SLUGS } from '@/lib/games/registry';
import { hashStringToSeed } from '@/lib/pixel-engine/seeded-rng';

export interface DailyChallengeInfo {
  dailyKey: string;
  gameSlug: GameSlug;
  seed: number;
  resetsAtIso: string;
}

export function getUtcDateKey(date: Date = new Date()): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDailyChallengeInfo(date: Date = new Date()): DailyChallengeInfo {
  const dailyKey = getUtcDateKey(date);
  const daysSinceEpoch = Math.floor(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) / 86_400_000,
  );
  const gameSlug = ALL_GAME_SLUGS[Math.abs(daysSinceEpoch) % ALL_GAME_SLUGS.length];
  const seed = hashStringToSeed(`pixelverse-daily:${dailyKey}:${gameSlug}`);
  const nextMidnight = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + 1, 0, 0, 0, 0),
  );
  return {
    dailyKey,
    gameSlug,
    seed,
    resetsAtIso: nextMidnight.toISOString(),
  };
}

export function formatUtcCountdown(targetIso: string, nowMs: number): string {
  const diffSec = Math.max(0, Math.floor((new Date(targetIso).getTime() - nowMs) / 1000));
  const h = String(Math.floor(diffSec / 3600)).padStart(2, '0');
  const m = String(Math.floor((diffSec % 3600) / 60)).padStart(2, '0');
  const s = String(diffSec % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}
