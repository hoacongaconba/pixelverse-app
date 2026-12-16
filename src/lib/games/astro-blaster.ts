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

interface Bullet {
  x: number;
  y: number;
  vy: number;
  friendly: boolean;
  damage: number;
}

interface Enemy {
  id: number;
  x: number;
  y: number;
  vx: number;
  hp: number;
  maxHp: number;
  kind: 'scout' | 'striker' | 'boss';
  fireTimer: number;
}

interface PowerUp {
  x: number;
  y: number;
  kind: 'double' | 'shield' | 'laser';
}

export interface AstroBlasterState {
  width: number;
  height: number;
  mode: GameMode;
  status: GameStatus;
  playerX: number;
  playerY: number;
  lives: number;
  shieldTimer: number;
  weaponTimer: number;
  weaponKind: 'single' | 'double' | 'laser';
  fireCooldown: number;
  invulnTimer: number;
  score: number;
  wave: number;
  combo: number;
  bullets: Bullet[];
  enemies: Enemy[];
  powerUps: PowerUp[];
  stars: { x: number; y: number; speed: number }[];
  nextEnemyId: number;
  customSkinPixels: string[] | null;
  customSkinSize: number;
  rng: SeededRng;
}

const WIDTH = 360;
const HEIGHT = 440;

function spawnWave(wave: number, mode: GameMode, rng: SeededRng, startId: number): Enemy[] {
  const enemies: Enemy[] = [];
  let id = startId;
  const isBossWave = wave % 3 === 0;
  const speedScale = mode === 'hard' ? 1.3 : mode === 'zen' ? 0.75 : 1;

  if (isBossWave) {
    const bossHp = (14 + wave * 3) * (mode === 'hard' ? 1.3 : 1);
    enemies.push({
      id: id++,
      x: WIDTH / 2,
      y: 74,
      vx: (58 + wave * 5) * speedScale,
      hp: Math.round(bossHp),
      maxHp: Math.round(bossHp),
      kind: 'boss',
      fireTimer: 0.9,
    });
  }

  const rows = isBossWave ? 1 : Math.min(3, 2 + Math.floor(wave / 3));
  const cols = 6;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const kind = r === 0 && wave >= 2 ? 'striker' : 'scout';
      const hp = kind === 'striker' ? 2 : 1;
      enemies.push({
        id: id++,
        x: 52 + c * 50,
        y: (isBossWave ? 132 : 58) + r * 38,
        vx: (42 + wave * 5) * speedScale * (r % 2 === 0 ? 1 : -1),
        hp,
        maxHp: hp,
        kind,
        fireTimer: 0.7 + rng() * 1.8,
      });
    }
  }
  return enemies;
}

export const astroBlasterGame: GameEngineAdapter<AstroBlasterState> = {
  id: 'astro-blaster',
  logicalWidth: WIDTH,
  logicalHeight: HEIGHT,

  createInitialState(options: GameInitOptions): AstroBlasterState {
    const rng = createSeededRng(options.seed);
    const stars = Array.from({ length: 36 }, () => ({
      x: Math.floor(rng() * WIDTH),
      y: Math.floor(rng() * HEIGHT),
      speed: 22 + rng() * 68,
    }));
    const enemies = spawnWave(1, options.mode, rng, 1);
    return {
      width: WIDTH,
      height: HEIGHT,
      mode: options.mode,
      status: 'playing',
      playerX: WIDTH / 2,
      playerY: HEIGHT - 42,
      lives: options.mode === 'hard' ? 2 : options.mode === 'zen' ? 5 : 3,
      shieldTimer: 0,
      weaponTimer: 0,
      weaponKind: 'single',
      fireCooldown: 0,
      invulnTimer: 0,
      score: 0,
      wave: 1,
      combo: 0,
      bullets: [],
      enemies,
      powerUps: [],
      stars,
      nextEnemyId: 100,
      customSkinPixels: options.customSkinPixels ?? null,
      customSkinSize: options.customSkinSize ?? 16,
      rng,
    };
  },

  step(state: AstroBlasterState, input: InputSnapshot, dtSec: number) {
    const events: SoundEvent[] = [];
    if (state.status !== 'playing') return { state, events };

    const moveSpeed = 225;
    let playerX = state.playerX;
    let playerY = state.playerY;
    if (input.held.left) playerX -= moveSpeed * dtSec;
    if (input.held.right) playerX += moveSpeed * dtSec;
    if (input.held.up) playerY -= moveSpeed * 0.65 * dtSec;
    if (input.held.down) playerY += moveSpeed * 0.65 * dtSec;
    playerX = Math.max(20, Math.min(state.width - 20, playerX));
    playerY = Math.max(state.height - 150, Math.min(state.height - 26, playerY));

    const stars = state.stars.map((s) => ({
      ...s,
      y: s.y + s.speed * dtSec > state.height ? 0 : s.y + s.speed * dtSec,
    }));

    let fireCooldown = Math.max(0, state.fireCooldown - dtSec);
    let weaponTimer = Math.max(0, state.weaponTimer - dtSec);
    const weaponKind = weaponTimer <= 0 ? 'single' : state.weaponKind;
    const shieldTimer = Math.max(0, state.shieldTimer - dtSec);
    let invulnTimer = Math.max(0, state.invulnTimer - dtSec);

    const bullets = state.bullets
      .map((b) => ({ ...b, y: b.y + b.vy * dtSec }))
      .filter((b) => b.y > -20 && b.y < state.height + 20);

    // Player shooting (actionA or actionB)
    if ((input.held.actionA || input.justPressed.actionA || input.held.actionB) && fireCooldown <= 0) {
      if (weaponKind === 'double') {
        bullets.push(
          { x: playerX - 8, y: playerY - 14, vy: -420, friendly: true, damage: 1 },
          { x: playerX + 8, y: playerY - 14, vy: -420, friendly: true, damage: 1 },
        );
        fireCooldown = 0.16;
      } else if (weaponKind === 'laser') {
        bullets.push({ x: playerX, y: playerY - 16, vy: -560, friendly: true, damage: 2 });
        fireCooldown = 0.11;
      } else {
        bullets.push({ x: playerX, y: playerY - 14, vy: -420, friendly: true, damage: 1 });
        fireCooldown = 0.2;
      }
      events.push('shoot');
    }

    // Update enemies
    const enemies = state.enemies.map((e) => {
      let x = e.x + e.vx * dtSec;
      let vx = e.vx;
      let y = e.y;
      const margin = e.kind === 'boss' ? 42 : 20;
      if (x < margin || x > state.width - margin) {
        vx = -vx;
        x = Math.max(margin, Math.min(state.width - margin, x));
        if (e.kind !== 'boss') y += 10;
      }
      let fireTimer = e.fireTimer - dtSec;
      if (fireTimer <= 0) {
        const enemySpeed = state.mode === 'hard' ? 215 : state.mode === 'zen' ? 120 : 165;
        if (e.kind === 'boss') {
          bullets.push(
            { x: x - 18, y: y + 18, vy: enemySpeed, friendly: false, damage: 1 },
            { x, y: y + 20, vy: enemySpeed + 30, friendly: false, damage: 1 },
            { x: x + 18, y: y + 18, vy: enemySpeed, friendly: false, damage: 1 },
          );
          fireTimer = state.mode === 'hard' ? 0.85 : 1.15;
        } else {
          bullets.push({ x, y: y + 12, vy: enemySpeed, friendly: false, damage: 1 });
          fireTimer = (state.mode === 'hard' ? 1.4 : 2.1) + state.rng() * 1.4;
        }
      }
      return { ...e, x, y, vx, fireTimer };
    });

    // Collisions: friendly bullets vs enemies
    let score = state.score;
    let combo = state.combo;
    const powerUps = state.powerUps
      .map((p) => ({ ...p, y: p.y + 88 * dtSec }))
      .filter((p) => p.y < state.height + 16);

    const aliveBullets: Bullet[] = [];
    const aliveEnemies = enemies.map((e) => ({ ...e }));

    for (const b of bullets) {
      if (!b.friendly) {
        aliveBullets.push(b);
        continue;
      }
      let consumed = false;
      for (const e of aliveEnemies) {
        if (e.hp <= 0) continue;
        const hitW = e.kind === 'boss' ? 32 : 14;
        const hitH = e.kind === 'boss' ? 20 : 12;
        if (Math.abs(b.x - e.x) <= hitW && Math.abs(b.y - e.y) <= hitH) {
          e.hp -= b.damage;
          consumed = true;
          if (e.hp <= 0) {
            combo += 1;
            const modeMult = state.mode === 'hard' ? 1.5 : 1;
            const pts = e.kind === 'boss' ? 400 : e.kind === 'striker' ? 50 : 25;
            score += Math.round((pts + Math.min(combo * 3, 45)) * modeMult);
            events.push('explosion');
            if (state.rng() < (e.kind === 'boss' ? 1 : 0.16)) {
              const r = state.rng();
              powerUps.push({
                x: e.x,
                y: e.y,
                kind: r < 0.4 ? 'double' : r < 0.72 ? 'laser' : 'shield',
              });
            }
          } else {
            events.push('hit');
          }
          break;
        }
      }
      if (!consumed) aliveBullets.push(b);
    }

    const remainingEnemies = aliveEnemies.filter((e) => e.hp > 0);

    // Collect powerups
    let nextWeaponKind = weaponKind;
    let nextShieldTimer = shieldTimer;
    const remainingPowerUps: PowerUp[] = [];
    for (const p of powerUps) {
      if (Math.abs(p.x - playerX) <= 20 && Math.abs(p.y - playerY) <= 20) {
        events.push('powerup');
        if (p.kind === 'shield') {
          nextShieldTimer = 8;
        } else {
          nextWeaponKind = p.kind;
          weaponTimer = 9;
        }
      } else {
        remainingPowerUps.push(p);
      }
    }

    // Enemy bullets or crash hitting player
    let lives = state.lives;
    let status: GameStatus = state.status;
    const finalBullets: Bullet[] = [];
    for (const b of aliveBullets) {
      if (!b.friendly && Math.abs(b.x - playerX) <= 13 && Math.abs(b.y - playerY) <= 13) {
        if (invulnTimer <= 0 && nextShieldTimer <= 0) {
          lives -= 1;
          combo = 0;
          invulnTimer = 1.4;
          events.push(lives <= 0 ? 'gameover' : 'hit');
          if (lives <= 0) status = 'gameover';
        }
        continue;
      }
      finalBullets.push(b);
    }

    for (const e of remainingEnemies) {
      if (e.y >= state.height - 46 && invulnTimer <= 0) {
        lives = 0;
        status = 'gameover';
        events.push('gameover');
        break;
      }
    }

    // Next wave if cleared
    let wave = state.wave;
    let nextEnemyId = state.nextEnemyId;
    let nextEnemies = remainingEnemies;
    if (status === 'playing' && remainingEnemies.length === 0) {
      wave += 1;
      score += Math.round(120 * (state.mode === 'hard' ? 1.5 : 1));
      events.push('levelup');
      nextEnemies = spawnWave(wave, state.mode, state.rng, nextEnemyId);
      nextEnemyId += 40;
    }

    return {
      state: {
        ...state,
        status,
        playerX,
        playerY,
        lives,
        shieldTimer: nextShieldTimer,
        weaponTimer,
        weaponKind: nextWeaponKind,
        fireCooldown,
        invulnTimer,
        score,
        wave,
        combo,
        bullets: finalBullets,
        enemies: nextEnemies,
        powerUps: remainingPowerUps,
        stars,
        nextEnemyId,
      },
      events,
    };
  },

  render(ctx: CanvasRenderingContext2D, state: AstroBlasterState) {
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#050712';
    ctx.fillRect(0, 0, state.width, state.height);

    // Stars
    for (const s of state.stars) {
      ctx.fillStyle = s.speed > 60 ? '#E2E8F0' : '#475569';
      ctx.fillRect(Math.floor(s.x), Math.floor(s.y), 2, 2);
    }

    // Power-ups
    for (const p of state.powerUps) {
      ctx.fillStyle =
        p.kind === 'shield' ? '#38BDF8' : p.kind === 'laser' ? '#A855F7' : '#F59E0B';
      ctx.fillRect(Math.floor(p.x - 7), Math.floor(p.y - 7), 14, 14);
      ctx.fillStyle = '#07080F';
      ctx.fillRect(Math.floor(p.x - 3), Math.floor(p.y - 3), 6, 6);
    }

    // Enemies
    for (const e of state.enemies) {
      if (e.kind === 'boss') {
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(Math.floor(e.x - 30), Math.floor(e.y - 16), 60, 28);
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(Math.floor(e.x - 18), Math.floor(e.y - 8), 36, 12);
        // HP bar
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(Math.floor(e.x - 30), Math.floor(e.y - 24), 60, 4);
        ctx.fillStyle = '#10B981';
        ctx.fillRect(Math.floor(e.x - 30), Math.floor(e.y - 24), Math.max(2, (e.hp / e.maxHp) * 60), 4);
      } else {
        ctx.fillStyle = e.kind === 'striker' ? '#F59E0B' : '#F43F5E';
        ctx.fillRect(Math.floor(e.x - 11), Math.floor(e.y - 8), 22, 16);
        ctx.fillStyle = '#07080F';
        ctx.fillRect(Math.floor(e.x - 6), Math.floor(e.y - 3), 4, 4);
        ctx.fillRect(Math.floor(e.x + 2), Math.floor(e.y - 3), 4, 4);
      }
    }

    // Bullets
    for (const b of state.bullets) {
      ctx.fillStyle = b.friendly ? (b.damage > 1 ? '#C084FC' : '#34D399') : '#FB7185';
      ctx.fillRect(Math.floor(b.x - 2), Math.floor(b.y - 5), 4, b.damage > 1 ? 14 : 10);
    }

    // Player ship (custom sprite or default crisp ship)
    const blinkSkip = state.invulnTimer > 0 && Math.floor(state.invulnTimer * 14) % 2 === 0;
    if (!blinkSkip) {
      if (state.customSkinPixels && state.customSkinPixels.length >= state.customSkinSize * state.customSkinSize) {
        drawPixelMatrix(
          ctx,
          state.customSkinPixels,
          state.customSkinSize,
          state.playerX - 14,
          state.playerY - 14,
          28,
          28,
        );
      } else {
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(Math.floor(state.playerX - 12), Math.floor(state.playerY + 2), 24, 8);
        ctx.fillStyle = '#F8FAFC';
        ctx.fillRect(Math.floor(state.playerX - 4), Math.floor(state.playerY - 12), 8, 22);
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(Math.floor(state.playerX - 2), Math.floor(state.playerY - 6), 4, 6);
      }
    }

    if (state.shieldTimer > 0) {
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2;
      ctx.strokeRect(Math.floor(state.playerX - 18), Math.floor(state.playerY - 18), 36, 36);
    }
  },

  getHud(state: AstroBlasterState): HudSnapshot {
    return {
      score: state.score,
      level: state.wave,
      lives: state.lives,
      combo: state.combo,
      status: state.status,
      extraLabel: `Đợt ${state.wave}`,
    };
  },
};
