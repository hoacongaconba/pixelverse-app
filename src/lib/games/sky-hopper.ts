import type {
  GameEngineAdapter,
  GameInitOptions,
  GameMode,
  GameStatus,
  HudSnapshot,
  InputSnapshot,
  SoundEvent,
} from '@/lib/pixel-engine/types';
import { createSeededRng, type SeededRng } from '@/lib/pixel-engine/seeded-rng';
import { drawPixelMatrix } from '@/lib/pixel-engine/sprite-renderer';

interface Obstacle {
  x: number;
  w: number;
  h: number;
  flying: boolean;
}

interface Coin {
  x: number;
  y: number;
  taken: boolean;
}

export interface SkyHopperState {
  width: number;
  height: number;
  groundY: number;
  mode: GameMode;
  status: GameStatus;
  playerX: number;
  playerY: number;
  playerVy: number;
  jumpsUsed: number;
  hasShield: boolean;
  speed: number;
  distance: number;
  score: number;
  combo: number;
  level: number;
  spawnTimer: number;
  coinTimer: number;
  obstacles: Obstacle[];
  coins: Coin[];
  customSkinPixels: string[] | null;
  customSkinSize: number;
  rng: SeededRng;
}

const WIDTH = 480;
const HEIGHT = 280;
const GROUND_Y = 226;

export const skyHopperGame: GameEngineAdapter<SkyHopperState> = {
  id: 'sky-hopper',
  logicalWidth: WIDTH,
  logicalHeight: HEIGHT,

  createInitialState(options: GameInitOptions): SkyHopperState {
    const rng = createSeededRng(options.seed);
    const baseSpeed = options.mode === 'hard' ? 260 : options.mode === 'zen' ? 170 : 210;
    return {
      width: WIDTH,
      height: HEIGHT,
      groundY: GROUND_Y,
      mode: options.mode,
      status: 'playing',
      playerX: 78,
      playerY: GROUND_Y - 24,
      playerVy: 0,
      jumpsUsed: 0,
      hasShield: options.mode === 'zen',
      speed: baseSpeed,
      distance: 0,
      score: 0,
      combo: 0,
      level: 1,
      spawnTimer: 1.1,
      coinTimer: 0.65,
      obstacles: [],
      coins: [],
      customSkinPixels: options.customSkinPixels ?? null,
      customSkinSize: options.customSkinSize ?? 16,
      rng,
    };
  },

  step(state: SkyHopperState, input: InputSnapshot, dtSec: number) {
    const events: SoundEvent[] = [];
    if (state.status !== 'playing') return { state, events };

    let playerVy = state.playerVy;
    let jumpsUsed = state.jumpsUsed;
    let playerY = state.playerY;

    // Jump & Double Jump (up or actionA)
    if ((input.justPressed.up || input.justPressed.actionA) && jumpsUsed < 2) {
      playerVy = jumpsUsed === 0 ? -420 : -360;
      jumpsUsed += 1;
      events.push('jump');
    }

    // Fast drop (down or actionB)
    const gravity = input.held.down || input.held.actionB ? 1850 : 1220;
    playerVy += gravity * dtSec;
    playerY += playerVy * dtSec;

    if (playerY >= state.groundY - 24) {
      playerY = state.groundY - 24;
      playerVy = 0;
      jumpsUsed = 0;
    }

    const speed = Math.min(440, state.speed + (state.mode === 'hard' ? 12 : 7) * dtSec);
    const distance = state.distance + speed * dtSec;
    const modeMult = state.mode === 'hard' ? 1.5 : 1;
    let score = Math.max(state.score, Math.floor((distance / 14) * modeMult));
    const level = 1 + Math.floor(distance / 2200);
    if (level > state.level) events.push('levelup');

    // Spawn obstacles
    let spawnTimer = state.spawnTimer - dtSec;
    const obstacles = state.obstacles
      .map((o) => ({ ...o, x: o.x - speed * dtSec }))
      .filter((o) => o.x + o.w > -20);
    if (spawnTimer <= 0) {
      const flying = level >= 2 && state.rng() < 0.35;
      obstacles.push({
        x: state.width + 20,
        w: flying ? 24 : 18 + Math.floor(state.rng() * 16),
        h: flying ? 18 : 24 + Math.floor(state.rng() * 24),
        flying,
      });
      spawnTimer = Math.max(0.62, (state.mode === 'hard' ? 1.05 : 1.35) - level * 0.06) + state.rng() * 0.45;
    }

    // Spawn coins
    let coinTimer = state.coinTimer - dtSec;
    const coins = state.coins
      .map((c) => ({ ...c, x: c.x - speed * dtSec }))
      .filter((c) => !c.taken && c.x > -20);
    if (coinTimer <= 0) {
      coins.push({
        x: state.width + 24,
        y: state.groundY - 38 - Math.floor(state.rng() * 76),
        taken: false,
      });
      coinTimer = 0.75 + state.rng() * 0.65;
    }

    // Collect coins
    let combo = state.combo;
    let hasShield = state.hasShield;
    const remainingCoins: Coin[] = [];
    for (const c of coins) {
      if (Math.abs(c.x - state.playerX) <= 18 && Math.abs(c.y - (playerY + 12)) <= 18) {
        combo += 1;
        score += Math.round((25 + Math.min(combo * 5, 40)) * modeMult);
        if (combo > 0 && combo % 8 === 0) {
          hasShield = true;
          events.push('powerup');
        } else {
          events.push('coin');
        }
      } else {
        remainingCoins.push(c);
      }
    }

    // Check obstacle collision
    let status: GameStatus = state.status;
    const finalObstacles: Obstacle[] = [];
    for (const o of obstacles) {
      const oy = o.flying ? state.groundY - 72 : state.groundY - o.h;
      const overlapX = state.playerX + 8 > o.x && state.playerX - 8 < o.x + o.w;
      const overlapY = playerY + 22 > oy && playerY + 2 < oy + o.h;
      if (overlapX && overlapY) {
        if (hasShield) {
          hasShield = false;
          combo = 0;
          events.push('hit');
          continue;
        }
        status = 'gameover';
        events.push('gameover');
      }
      finalObstacles.push(o);
    }

    return {
      state: {
        ...state,
        status,
        playerY,
        playerVy,
        jumpsUsed,
        hasShield,
        speed,
        distance,
        score,
        combo,
        level,
        spawnTimer,
        coinTimer,
        obstacles: finalObstacles,
        coins: remainingCoins,
      },
      events,
    };
  },

  render(ctx: CanvasRenderingContext2D, state: SkyHopperState) {
    ctx.imageSmoothingEnabled = false;
    // Dynamic Day -> Sunset -> Neon Night palette cycle
    const phase = Math.floor(state.distance / 1500) % 3;
    const sky = phase === 0 ? '#0F172A' : phase === 1 ? '#291528' : '#060812';
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, state.width, state.height);

    // Horizon sun/moon
    ctx.fillStyle = phase === 1 ? '#F59E0B' : '#38BDF8';
    ctx.fillRect(state.width - 78, 34, 28, 28);

    // Ground
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(0, state.groundY, state.width, state.height - state.groundY);
    ctx.fillStyle = '#10B981';
    ctx.fillRect(0, state.groundY, state.width, 4);

    // Coins
    for (const c of state.coins) {
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(Math.floor(c.x - 6), Math.floor(c.y - 6), 12, 12);
      ctx.fillStyle = '#FEF3C7';
      ctx.fillRect(Math.floor(c.x - 2), Math.floor(c.y - 2), 4, 4);
    }

    // Obstacles
    for (const o of state.obstacles) {
      const oy = o.flying ? state.groundY - 72 : state.groundY - o.h;
      ctx.fillStyle = o.flying ? '#A855F7' : '#F43F5E';
      ctx.fillRect(Math.floor(o.x), Math.floor(oy), o.w, o.h);
      ctx.fillStyle = '#07080F';
      ctx.fillRect(Math.floor(o.x + 4), Math.floor(oy + 4), 4, 4);
    }

    // Runner hero
    if (state.customSkinPixels && state.customSkinPixels.length >= state.customSkinSize * state.customSkinSize) {
      drawPixelMatrix(
        ctx,
        state.customSkinPixels,
        state.customSkinSize,
        state.playerX - 12,
        state.playerY,
        24,
        24,
      );
    } else {
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(Math.floor(state.playerX - 10), Math.floor(state.playerY), 20, 24);
      ctx.fillStyle = '#07080F';
      ctx.fillRect(Math.floor(state.playerX + 2), Math.floor(state.playerY + 5), 4, 4);
    }

    if (state.hasShield) {
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2;
      ctx.strokeRect(Math.floor(state.playerX - 14), Math.floor(state.playerY - 3), 28, 30);
    }
  },

  getHud(state: SkyHopperState): HudSnapshot {
    return {
      score: state.score,
      level: state.level,
      lives: state.status === 'gameover' ? 0 : state.hasShield ? 2 : 1,
      combo: state.combo,
      status: state.status,
      extraLabel: `${Math.floor(state.distance / 10)}m`,
    };
  },
};
