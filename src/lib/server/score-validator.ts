import type { GameSlug } from '@/lib/pixel-engine/types';
import { getUtcDateKey } from '@/lib/progression/daily';

export interface ScoreValidationInput {
  gameSlug: GameSlug;
  mode: 'normal' | 'hard' | 'daily';
  score: number;
  level: number;
  durationSec: number;
  dailyKey?: string;
}

const GAME_CEILINGS: Record<GameSlug, { maxScore: number; maxPerSec: number; baseAllowance: number }> = {
  'neon-serpent': { maxScore: 80_000, maxPerSec: 120, baseAllowance: 400 },
  'astro-blaster': { maxScore: 250_000, maxPerSec: 260, baseAllowance: 900 },
  'block-forge': { maxScore: 400_000, maxPerSec: 320, baseAllowance: 1200 },
  'dungeon-dash': { maxScore: 150_000, maxPerSec: 180, baseAllowance: 700 },
  'sky-hopper': { maxScore: 180_000, maxPerSec: 200, baseAllowance: 700 },
  'brick-nova': { maxScore: 200_000, maxPerSec: 240, baseAllowance: 800 },
};

export function validateScoreSubmission(
  input: ScoreValidationInput,
  now: Date = new Date(),
): { valid: boolean; reason?: string } {
  if (!Number.isInteger(input.score) || input.score < 0) {
    return { valid: false, reason: 'Điểm số không hợp lệ.' };
  }
  if (!Number.isInteger(input.durationSec) || input.durationSec < 0) {
    return { valid: false, reason: 'Thời lượng chơi không hợp lệ.' };
  }
  const ceiling = GAME_CEILINGS[input.gameSlug];
  if (!ceiling) {
    return { valid: false, reason: 'Tựa game không hợp lệ.' };
  }
  if (input.score > ceiling.maxScore) {
    return { valid: false, reason: 'Điểm số vượt quá giới hạn hợp lệ của tựa game.' };
  }
  const maxAllowedForDuration =
    ceiling.baseAllowance + Math.max(5, input.durationSec) * ceiling.maxPerSec;
  if (input.score > maxAllowedForDuration) {
    return { valid: false, reason: 'Tốc độ ghi điểm bất thường so với thời lượng chơi.' };
  }
  if (input.mode === 'daily') {
    const today = getUtcDateKey(now);
    if (input.dailyKey !== today) {
      return { valid: false, reason: 'Thử thách Hàng ngày đã hết hạn hoặc sai ngày UTC.' };
    }
  }
  return { valid: true };
}
