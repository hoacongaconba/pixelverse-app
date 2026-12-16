import type { GameEngineAdapter, GameSlug } from '@/lib/pixel-engine/types';
import { neonSerpentGame } from './neon-serpent';
import { astroBlasterGame } from './astro-blaster';
import { blockForgeGame } from './block-forge';
import { dungeonDashGame } from './dungeon-dash';
import { skyHopperGame } from './sky-hopper';
import { brickNovaGame } from './brick-nova';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const GAME_REGISTRY: Record<GameSlug, GameEngineAdapter<any>> = {
  'neon-serpent': neonSerpentGame,
  'astro-blaster': astroBlasterGame,
  'block-forge': blockForgeGame,
  'dungeon-dash': dungeonDashGame,
  'sky-hopper': skyHopperGame,
  'brick-nova': brickNovaGame,
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function getGameAdapter(slug: string): GameEngineAdapter<any> | null {
  if (slug in GAME_REGISTRY) {
    return GAME_REGISTRY[slug as GameSlug];
  }
  return null;
}

export const ALL_GAME_SLUGS: GameSlug[] = [
  'neon-serpent',
  'astro-blaster',
  'block-forge',
  'dungeon-dash',
  'sky-hopper',
  'brick-nova',
];
