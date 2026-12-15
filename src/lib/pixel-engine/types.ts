export type GameSlug =
  | 'neon-serpent'
  | 'astro-blaster'
  | 'block-forge'
  | 'dungeon-dash'
  | 'sky-hopper'
  | 'brick-nova';

export type GameMode = 'normal' | 'hard' | 'daily' | 'zen';

export type GameStatus = 'ready' | 'playing' | 'paused' | 'gameover';

export type SoundEvent =
  | 'coin'
  | 'shoot'
  | 'hit'
  | 'explosion'
  | 'jump'
  | 'dash'
  | 'powerup'
  | 'lineclear'
  | 'levelup'
  | 'gameover'
  | 'blip';

export interface RawButtons {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  actionA: boolean;
  actionB: boolean;
}

export interface InputSnapshot {
  held: RawButtons;
  justPressed: RawButtons;
}

export interface HudSnapshot {
  score: number;
  level: number;
  lives: number;
  combo: number;
  status: GameStatus;
  extraLabel?: string;
}

export interface GameInitOptions {
  seed: number;
  mode: GameMode;
  customSkinPixels?: string[] | null;
  customSkinSize?: number;
}

export interface GameStepResult<TState> {
  state: TState;
  events: SoundEvent[];
}

export interface GameEngineAdapter<TState = unknown> {
  id: GameSlug;
  logicalWidth: number;
  logicalHeight: number;
  createInitialState: (options: GameInitOptions) => TState;
  step: (state: TState, input: InputSnapshot, dtSec: number) => GameStepResult<TState>;
  render: (ctx: CanvasRenderingContext2D, state: TState) => void;
  getHud: (state: TState) => HudSnapshot;
}
