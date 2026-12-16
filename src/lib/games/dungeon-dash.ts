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

interface Vec2 {
  x: number;
  y: number;
}

interface PatrolEnemy {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

interface SpikeTrap {
  x: number;
  y: number;
  phase: number;
}

interface Chest {
  x: number;
  y: number;
  opened: boolean;
}

export interface DungeonDashState {
  width: number;
  height: number;
  mode: GameMode;
  status: GameStatus;
  floor: number;
  heroX: number;
  heroY: number;
  lives: number;
  score: number;
  combo: number;
  hasKey: boolean;
  keyPos: Vec2;
  exitPos: Vec2;
  chests: Chest[];
  enemies: PatrolEnemy[];
  traps: SpikeTrap[];
  dashTimer: number;
  dashCooldown: number;
  dashDir: Vec2;
  invulnTimer: number;
  timeSec: number;
  customSkinPixels: string[] | null;
  customSkinSize: number;
  rng: SeededRng;
}

const WIDTH = 440;
const HEIGHT = 360;

function generateFloor(floor: number, mode: GameMode, rng: SeededRng) {
  const speedScale = mode === 'hard' ? 1.3 : mode === 'zen' ? 0.72 : 1;
  const enemyCount = Math.min(7, 2 + floor);
  const enemies: PatrolEnemy[] = [];
  for (let i = 0; i < enemyCount; i++) {
    const horizontal = i % 2 === 0;
    const spd = (68 + floor * 10 + rng() * 25) * speedScale;
    enemies.push({
      x: 110 + rng() * (WIDTH - 160),
      y: 64 + rng() * (HEIGHT - 128),
      vx: horizontal ? (rng() < 0.5 ? spd : -spd) : 0,
      vy: horizontal ? 0 : rng() < 0.5 ? spd : -spd,
    });
  }

  const traps: SpikeTrap[] = [];
  const trapCount = mode === 'zen' ? 2 : Math.min(6, 2 + Math.floor(floor / 2));
  for (let i = 0; i < trapCount; i++) {
    traps.push({
      x: 100 + Math.floor(rng() * (WIDTH - 170)),
      y: 60 + Math.floor(rng() * (HEIGHT - 120)),
      phase: rng() * Math.PI * 2,
    });
  }

  const chests: Chest[] = Array.from({ length: 3 }, () => ({
    x: 90 + Math.floor(rng() * (WIDTH - 150)),
    y: 52 + Math.floor(rng() * (HEIGHT - 104)),
    opened: false,
  }));

  const keyPos: Vec2 = {
    x: 150 + Math.floor(rng() * (WIDTH - 210)),
    y: 56 + Math.floor(rng() * (HEIGHT - 112)),
  };
  const exitPos: Vec2 = { x: WIDTH - 44, y: HEIGHT / 2 };

  return { enemies, traps, chests, keyPos, exitPos };
}

export const dungeonDashGame: GameEngineAdapter<DungeonDashState> = {
  id: 'dungeon-dash',
  logicalWidth: WIDTH,
  logicalHeight: HEIGHT,

  createInitialState(options: GameInitOptions): DungeonDashState {
    const rng = createSeededRng(options.seed);
    const floorData = generateFloor(1, options.mode, rng);
    return {
      width: WIDTH,
      height: HEIGHT,
      mode: options.mode,
      status: 'playing',
      floor: 1,
      heroX: 44,
      heroY: HEIGHT / 2,
      lives: options.mode === 'hard' ? 2 : options.mode === 'zen' ? 5 : 3,
      score: 0,
      combo: 0,
      hasKey: false,
      ...floorData,
      dashTimer: 0,
      dashCooldown: 0,
      dashDir: { x: 1, y: 0 },
      invulnTimer: 0,
      timeSec: 0,
      customSkinPixels: options.customSkinPixels ?? null,
      customSkinSize: options.customSkinSize ?? 16,
      rng,
    };
  },

  step(state: DungeonDashState, input: InputSnapshot, dtSec: number) {
    const events: SoundEvent[] = [];
    if (state.status !== 'playing') return { state, events };

    let mx = 0;
    let my = 0;
    if (input.held.left) mx -= 1;
    if (input.held.right) mx += 1;
    if (input.held.up) my -= 1;
    if (input.held.down) my += 1;
    const len = Math.hypot(mx, my);
    if (len > 0) {
      mx /= len;
      my /= len;
    }

    let dashTimer = Math.max(0, state.dashTimer - dtSec);
    let dashCooldown = Math.max(0, state.dashCooldown - dtSec);
    let dashDir = state.dashDir;
    if ((input.justPressed.actionA || input.justPressed.actionB) && dashCooldown <= 0) {
      dashDir = len > 0 ? { x: mx, y: my } : state.dashDir;
      dashTimer = 0.16;
      dashCooldown = 1.1;
      events.push('dash');
    }

    const speed = dashTimer > 0 ? 410 : 155;
    const vx = dashTimer > 0 ? dashDir.x * speed : mx * speed;
    const vy = dashTimer > 0 ? dashDir.y * speed : my * speed;
    const heroX = Math.max(24, Math.min(state.width - 24, state.heroX + vx * dtSec));
    const heroY = Math.max(24, Math.min(state.height - 24, state.heroY + vy * dtSec));

    const timeSec = state.timeSec + dtSec;
    let invulnTimer = Math.max(0, state.invulnTimer - dtSec);
    let score = state.score;
    let combo = state.combo;
    let hasKey = state.hasKey;
    const modeMult = state.mode === 'hard' ? 1.5 : 1;

    // Collect key
    if (!hasKey && Math.hypot(heroX - state.keyPos.x, heroY - state.keyPos.y) <= 20) {
      hasKey = true;
      score += Math.round(75 * modeMult);
      events.push('powerup');
    }

    // Open chests
    const chests = state.chests.map((c) => {
      if (!c.opened && Math.hypot(heroX - c.x, heroY - c.y) <= 20) {
        combo += 1;
        score += Math.round((50 + combo * 10) * modeMult);
        events.push('coin');
        return { ...c, opened: true };
      }
      return c;
    });

    // Update enemies
    const enemies = state.enemies.map((e) => {
      let x = e.x + e.vx * dtSec;
      let y = e.y + e.vy * dtSec;
      let evx = e.vx;
      let evy = e.vy;
      if (x < 28 || x > state.width - 28) {
        evx = -evx;
        x = Math.max(28, Math.min(state.width - 28, x));
      }
      if (y < 28 || y > state.height - 28) {
        evy = -evy;
        y = Math.max(28, Math.min(state.height - 28, y));
      }
      return { x, y, vx: evx, vy: evy };
    });

    // Check damage (dash grants brief invulnerability)
    let lives = state.lives;
    let status: GameStatus = state.status;
    if (invulnTimer <= 0 && dashTimer <= 0) {
      const hitEnemy = enemies.some((e) => Math.hypot(heroX - e.x, heroY - e.y) <= 18);
      const hitTrap = state.traps.some((t) => {
        const active = Math.sin(timeSec * 2.6 + t.phase) > 0.35;
        return active && Math.hypot(heroX - t.x, heroY - t.y) <= 16;
      });
      if (hitEnemy || hitTrap) {
        lives -= 1;
        combo = 0;
        invulnTimer = 1.2;
        events.push(lives <= 0 ? 'gameover' : 'hit');
        if (lives <= 0) status = 'gameover';
      }
    }

    // Exit door to next floor
    if (status === 'playing' && hasKey && Math.hypot(heroX - state.exitPos.x, heroY - state.exitPos.y) <= 22) {
      const nextFloor = state.floor + 1;
      const nextData = generateFloor(nextFloor, state.mode, state.rng);
      score += Math.round((150 + state.floor * 30) * modeMult);
      events.push('levelup');
      return {
        state: {
          ...state,
          floor: nextFloor,
          heroX: 44,
          heroY: HEIGHT / 2,
          hasKey: false,
          score,
          combo,
          dashTimer: 0,
          dashCooldown: 0,
          invulnTimer: 0.7,
          timeSec,
          ...nextData,
        },
        events,
      };
    }

    return {
      state: {
        ...state,
        status,
        heroX,
        heroY,
        lives,
        score,
        combo,
        hasKey,
        chests,
        enemies,
        dashTimer,
        dashCooldown,
        dashDir,
        invulnTimer,
        timeSec,
      },
      events,
    };
  },

  render(ctx: CanvasRenderingContext2D, state: DungeonDashState) {
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#0B0F1A';
    ctx.fillRect(0, 0, state.width, state.height);

    // Stone border
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, state.width - 14, state.height - 14);

    // Subtle floor tiles
    ctx.fillStyle = '#111827';
    for (let x = 24; x < state.width - 24; x += 32) {
      for (let y = 24; y < state.height - 24; y += 32) {
        if (((x + y) / 32) % 2 === 0) ctx.fillRect(x, y, 30, 30);
      }
    }

    // Spike traps
    for (const t of state.traps) {
      const active = Math.sin(state.timeSec * 2.6 + t.phase) > 0.35;
      ctx.fillStyle = active ? '#EF4444' : '#334155';
      ctx.fillRect(t.x - 10, t.y - 10, 20, 20);
      if (active) {
        ctx.fillStyle = '#FEE2E2';
        ctx.fillRect(t.x - 6, t.y - 6, 4, 4);
        ctx.fillRect(t.x + 2, t.y - 6, 4, 4);
        ctx.fillRect(t.x - 6, t.y + 2, 4, 4);
        ctx.fillRect(t.x + 2, t.y + 2, 4, 4);
      }
    }

    // Exit door
    ctx.fillStyle = state.hasKey ? '#10B981' : '#475569';
    ctx.fillRect(state.exitPos.x - 14, state.exitPos.y - 18, 28, 36);
    ctx.fillStyle = '#07080F';
    ctx.fillRect(state.exitPos.x - 8, state.exitPos.y - 12, 16, 24);

    // Key
    if (!state.hasKey) {
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(state.keyPos.x - 6, state.keyPos.y - 6, 8, 8);
      ctx.fillRect(state.keyPos.x + 2, state.keyPos.y - 2, 8, 4);
    }

    // Chests
    for (const c of state.chests) {
      ctx.fillStyle = c.opened ? '#334155' : '#D97706';
      ctx.fillRect(c.x - 9, c.y - 7, 18, 14);
      if (!c.opened) {
        ctx.fillStyle = '#FDE68A';
        ctx.fillRect(c.x - 2, c.y - 2, 4, 5);
      }
    }

    // Enemies
    for (const e of state.enemies) {
      ctx.fillStyle = '#F43F5E';
      ctx.fillRect(Math.floor(e.x - 10), Math.floor(e.y - 10), 20, 20);
      ctx.fillStyle = '#FEF2F2';
      ctx.fillRect(Math.floor(e.x - 5), Math.floor(e.y - 4), 3, 4);
      ctx.fillRect(Math.floor(e.x + 2), Math.floor(e.y - 4), 3, 4);
    }

    // Hero
    const blinkSkip = state.invulnTimer > 0 && Math.floor(state.invulnTimer * 14) % 2 === 0;
    if (!blinkSkip) {
      if (state.customSkinPixels && state.customSkinPixels.length >= state.customSkinSize * state.customSkinSize) {
        drawPixelMatrix(
          ctx,
          state.customSkinPixels,
          state.customSkinSize,
          state.heroX - 12,
          state.heroY - 12,
          24,
          24,
        );
      } else {
        ctx.fillStyle = state.dashTimer > 0 ? '#38BDF8' : '#10B981';
        ctx.fillRect(Math.floor(state.heroX - 10), Math.floor(state.heroY - 10), 20, 20);
        ctx.fillStyle = '#F8FAFC';
        ctx.fillRect(Math.floor(state.heroX - 5), Math.floor(state.heroY - 5), 4, 4);
        ctx.fillRect(Math.floor(state.heroX + 1), Math.floor(state.heroY - 5), 4, 4);
      }
    }
  },

  getHud(state: DungeonDashState): HudSnapshot {
    return {
      score: state.score,
      level: state.floor,
      lives: state.lives,
      combo: state.combo,
      status: state.status,
      extraLabel: state.hasKey ? 'Đã có khóa' : 'Tìm chìa khóa',
    };
  },
};
