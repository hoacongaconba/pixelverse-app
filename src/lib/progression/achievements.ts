import { GAMES_CATALOG } from '@/data/games-catalog';

export interface ScoreSummaryInput {
  gameSlug: string;
  mode: string;
  score: number;
  level: number;
}

export interface AchievementEvalInput {
  scores: ScoreSummaryInput[];
  spriteCount: number;
}

export function evaluateUnlockedAchievements(input: AchievementEvalInput): string[] {
  const unlocked = new Set<string>();
  const { scores, spriteCount } = input;

  if (scores.length >= 1) unlocked.add('first_run');
  if (scores.length >= 10) unlocked.add('ten_runs');

  const distinctGames = new Set(scores.filter((s) => s.score > 0).map((s) => s.gameSlug));
  if (distinctGames.size >= 3) unlocked.add('arcade_explorer');
  if (distinctGames.size >= 6) unlocked.add('arcade_collector');

  if (scores.some((s) => s.mode === 'daily' && s.score > 0)) {
    unlocked.add('daily_challenger');
  }
  if (scores.some((s) => s.mode === 'hard' && s.score >= 500)) {
    unlocked.add('hard_survivor');
  }

  const bestScore = (slug: string) =>
    scores.filter((s) => s.gameSlug === slug).reduce((m, s) => Math.max(m, s.score), 0);
  const bestLevel = (slug: string) =>
    scores.filter((s) => s.gameSlug === slug).reduce((m, s) => Math.max(m, s.level), 0);

  if (bestScore('neon-serpent') >= 200) unlocked.add('serpent_200');
  if (bestScore('neon-serpent') >= 500) unlocked.add('serpent_500');
  if (bestScore('astro-blaster') >= 600) unlocked.add('astro_wave3');
  if (bestScore('astro-blaster') >= 1500 || bestLevel('astro-blaster') >= 4) {
    unlocked.add('astro_boss');
  }
  if (bestScore('block-forge') >= 1000) unlocked.add('block_1000');
  if (bestScore('block-forge') >= 3000) unlocked.add('block_3000');
  if (bestLevel('dungeon-dash') >= 3) unlocked.add('dungeon_floor3');
  if (bestScore('dungeon-dash') >= 1000) unlocked.add('dungeon_1000');
  if (bestScore('sky-hopper') >= 500) unlocked.add('sky_500');
  if (bestScore('brick-nova') >= 800 || bestLevel('brick-nova') >= 3) {
    unlocked.add('brick_stage3');
  }

  if (spriteCount >= 1) unlocked.add('pixel_artist');
  if (spriteCount >= 3) unlocked.add('studio_gallery');

  return Array.from(unlocked);
}

/**
 * Normalized Global Arcade RP:
 * Up to 1,000 RP per game based on benchmark + 50 RP per unlocked achievement.
 */
export function computeGlobalArcadeRp(
  scores: ScoreSummaryInput[],
  unlockedAchievementCount: number,
): number {
  let totalRp = 0;
  for (const game of GAMES_CATALOG) {
    const best = scores
      .filter((s) => s.gameSlug === game.slug && s.mode !== 'zen')
      .reduce((m, s) => Math.max(m, s.score), 0);
    if (best > 0) {
      const normalized = Math.min(1000, Math.round((best / game.rpBenchmark) * 1000));
      totalRp += normalized;
    }
  }
  totalRp += Math.max(0, unlockedAchievementCount) * 50;
  return totalRp;
}
