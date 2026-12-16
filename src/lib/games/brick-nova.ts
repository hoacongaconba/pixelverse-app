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

interface Brick {
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  color: string;
  explosive: boolean;
}

interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fire: boolean;
}

interface Drop {
  x: number;
  y: number;
  kind: 'multi' | 'wide' | 'fire';
}

export interface BrickNovaState {
  width: number;
  height: number;
  mode: GameMode;
  status: GameStatus;
  stage: number;
  paddleX: number;
  paddleW: number;
  wideTimer: number;
  launched: boolean;
  lives: number;
  score: number;
  combo: number;
  bricks: Brick[];
  balls: Ball[];
  drops: Drop[];
  rng: SeededRng;
}

const WIDTH = 420;
const HEIGHT = 380;

const STAGES: string[][] = [
  ['11111111', '22222222', '111E1111', '11111111'],
  ['21111112', '122E2211', '11222211', '21111112'],
  ['..2222..', '.21EE12.', '21111112', '.211112.', '..1111..'],
  ['2.2.2.2.', '121E1212', '21212121', '11111111'],
  ['22222222', '2..EE..2', '2.1111.2', '22222222'],
  ['11222211', '1E1221E1', '11122111', '22111122'],
  ['22.22.22', '1E1111E1', '22.22.22', '11222211'],
  ['222EE222', '21222212', '211EE112', '22111122'],
];

function loadStage(stageIndex: number): Brick[] {
  const layout = STAGES[stageIndex % STAGES.length];
  const bricks: Brick[] = [];
  const bw = 44;
  const bh = 16;
  const gap = 4;
  const offsetX = (WIDTH - (8 * bw + 7 * gap)) / 2;
  const rowColors = ['#F43F5E', '#F59E0B', '#10B981', '#38BDF8', '#A855F7'];

  layout.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      if (ch === '.') continue;
      bricks.push({
        x: offsetX + c * (bw + gap),
        y: 44 + r * (bh + gap),
        w: bw,
        h: bh,
        hp: ch === '2' ? 2 : 1,
        color: ch === 'E' ? '#FACC15' : ch === '2' ? '#94A3B8' : rowColors[r % rowColors.length],
        explosive: ch === 'E',
      });
    }
  });
  return bricks;
}

export const brickNovaGame: GameEngineAdapter<BrickNovaState> = {
  id: 'brick-nova',
  logicalWidth: WIDTH,
  logicalHeight: HEIGHT,

  createInitialState(options: GameInitOptions): BrickNovaState {
    const rng = createSeededRng(options.seed);
    const paddleW = options.mode === 'hard' ? 68 : options.mode === 'zen' ? 104 : 84;
    return {
      width: WIDTH,
      height: HEIGHT,
      mode: options.mode,
      status: 'playing',
      stage: 1,
      paddleX: WIDTH / 2,
      paddleW,
      wideTimer: 0,
      launched: false,
      lives: options.mode === 'hard' ? 2 : options.mode === 'zen' ? 5 : 3,
      score: 0,
      combo: 0,
      bricks: loadStage(0),
      balls: [{ x: WIDTH / 2, y: HEIGHT - 42, vx: 155, vy: -220, fire: false }],
      drops: [],
      rng,
    };
  },

  step(state: BrickNovaState, input: InputSnapshot, dtSec: number) {
    const events: SoundEvent[] = [];
    if (state.status !== 'playing') return { state, events };

    const wideTimer = Math.max(0, state.wideTimer - dtSec);
    const baseW = state.mode === 'hard' ? 68 : state.mode === 'zen' ? 104 : 84;
    const paddleW = wideTimer > 0 ? baseW + 34 : baseW;

    let paddleX = state.paddleX;
    const paddleSpeed = 310;
    if (input.held.left) paddleX -= paddleSpeed * dtSec;
    if (input.held.right) paddleX += paddleSpeed * dtSec;
    paddleX = Math.max(paddleW / 2 + 8, Math.min(state.width - paddleW / 2 - 8, paddleX));

    let launched = state.launched;
    if (!launched && (input.justPressed.actionA || input.justPressed.up)) {
      launched = true;
      events.push('blip');
    }

    if (!launched) {
      const heldBall = state.balls[0] ?? { x: paddleX, y: state.height - 42, vx: 155, vy: -220, fire: false };
      return {
        state: {
          ...state,
          paddleX,
          paddleW,
          wideTimer,
          launched,
          balls: [{ ...heldBall, x: paddleX, y: state.height - 42 }],
        },
        events,
      };
    }

    let score = state.score;
    let combo = state.combo;
    const modeMult = state.mode === 'hard' ? 1.5 : 1;
    const bricks = state.bricks.map((b) => ({ ...b }));
    const drops = state.drops
      .map((d) => ({ ...d, y: d.y + 115 * dtSec }))
      .filter((d) => d.y < state.height + 16);

    const nextBalls: Ball[] = [];
    const speedScale = state.mode === 'hard' ? 1.18 : 1;

    for (const ball of state.balls) {
      let x = ball.x + ball.vx * speedScale * dtSec;
      let y = ball.y + ball.vy * speedScale * dtSec;
      let vx = ball.vx;
      let vy = ball.vy;

      // Wall bounce
      if (x <= 8) {
        x = 8;
        vx = Math.abs(vx);
        events.push('blip');
      } else if (x >= state.width - 8) {
        x = state.width - 8;
        vx = -Math.abs(vx);
        events.push('blip');
      }
      if (y <= 8) {
        y = 8;
        vy = Math.abs(vy);
        events.push('blip');
      }

      // Paddle bounce
      const paddleY = state.height - 28;
      if (vy > 0 && y >= paddleY - 6 && y <= paddleY + 8 && Math.abs(x - paddleX) <= paddleW / 2 + 5) {
        const hitRatio = (x - paddleX) / (paddleW / 2);
        vx = hitRatio * 240;
        vy = -Math.max(195, Math.abs(vy));
        combo = 0;
        events.push('blip');
      }

      // Brick collision
      for (const b of bricks) {
        if (b.hp <= 0) continue;
        if (x + 5 >= b.x && x - 5 <= b.x + b.w && y + 5 >= b.y && y - 5 <= b.y + b.h) {
          b.hp = ball.fire ? 0 : b.hp - 1;
          if (!ball.fire) vy = -vy;
          combo += 1;
          score += Math.round((20 + combo * 4) * modeMult);
          if (b.hp <= 0) {
            events.push('coin');
            if (b.explosive) {
              for (const n of bricks) {
                if (n.hp > 0 && Math.hypot(n.x - b.x, n.y - b.y) <= 64) {
                  n.hp = 0;
                  score += Math.round(15 * modeMult);
                }
              }
              events.push('explosion');
            }
            if (state.rng() < 0.2) {
              const r = state.rng();
              drops.push({
                x: b.x + b.w / 2,
                y: b.y + b.h / 2,
                kind: r < 0.4 ? 'multi' : r < 0.75 ? 'wide' : 'fire',
              });
            }
          } else {
            events.push('hit');
          }
          break;
        }
      }

      if (y < state.height + 10) {
        nextBalls.push({ ...ball, x, y, vx, vy });
      }
    }

    // Collect drops
    let nextWideTimer = wideTimer;
    const remainingDrops: Drop[] = [];
    for (const d of drops) {
      if (Math.abs(d.x - paddleX) <= paddleW / 2 + 8 && Math.abs(d.y - (state.height - 28)) <= 16) {
        events.push('powerup');
        if (d.kind === 'wide') {
          nextWideTimer = 10;
        } else if (d.kind === 'multi' && nextBalls.length > 0 && nextBalls.length < 5) {
          const base = nextBalls[0];
          nextBalls.push(
            { ...base, vx: base.vx + 90, vy: -Math.abs(base.vy) },
            { ...base, vx: base.vx - 90, vy: -Math.abs(base.vy) },
          );
        } else if (d.kind === 'fire') {
          for (const nb of nextBalls) nb.fire = true;
        }
      } else {
        remainingDrops.push(d);
      }
    }

    const aliveBricks = bricks.filter((b) => b.hp > 0);
    let lives = state.lives;
    let status: GameStatus = state.status;
    let stage = state.stage;
    let finalBricks = aliveBricks;
    let finalBalls = nextBalls;
    let finalLaunched: boolean = launched;

    if (finalBricks.length === 0) {
      stage += 1;
      score += Math.round(200 * modeMult);
      events.push('levelup');
      finalBricks = loadStage(stage - 1);
      finalBalls = [{ x: paddleX, y: state.height - 42, vx: 165, vy: -230, fire: false }];
      finalLaunched = false;
    } else if (finalBalls.length === 0) {
      lives -= 1;
      combo = 0;
      if (lives <= 0) {
        status = 'gameover';
        events.push('gameover');
      } else {
        events.push('hit');
        finalBalls = [{ x: paddleX, y: state.height - 42, vx: 155, vy: -220, fire: false }];
        finalLaunched = false;
      }
    }

    return {
      state: {
        ...state,
        status,
        stage,
        paddleX,
        paddleW,
        wideTimer: nextWideTimer,
        launched: finalLaunched,
        lives,
        score,
        combo,
        bricks: finalBricks,
        balls: finalBalls,
        drops: remainingDrops,
      },
      events,
    };
  },

  render(ctx: CanvasRenderingContext2D, state: BrickNovaState) {
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#070913';
    ctx.fillRect(0, 0, state.width, state.height);

    // Bricks
    for (const b of state.bricks) {
      ctx.fillStyle = b.color;
      ctx.fillRect(b.x, b.y, b.w, b.h);
      if (b.hp > 1) {
        ctx.strokeStyle = '#F8FAFC';
        ctx.lineWidth = 2;
        ctx.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);
      }
    }

    // Drops
    for (const d of state.drops) {
      ctx.fillStyle = d.kind === 'multi' ? '#10B981' : d.kind === 'wide' ? '#38BDF8' : '#F59E0B';
      ctx.fillRect(Math.floor(d.x - 6), Math.floor(d.y - 6), 12, 12);
    }

    // Paddle
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(Math.floor(state.paddleX - state.paddleW / 2), state.height - 28, state.paddleW, 10);
    ctx.fillStyle = '#FEF3C7';
    ctx.fillRect(Math.floor(state.paddleX - state.paddleW / 2 + 4), state.height - 26, state.paddleW - 8, 3);

    // Balls
    for (const ball of state.balls) {
      ctx.fillStyle = ball.fire ? '#F59E0B' : '#F8FAFC';
      ctx.fillRect(Math.floor(ball.x - 4), Math.floor(ball.y - 4), 8, 8);
    }
  },

  getHud(state: BrickNovaState): HudSnapshot {
    return {
      score: state.score,
      level: state.stage,
      lives: state.lives,
      combo: state.combo,
      status: state.status,
      extraLabel: `Màn ${state.stage}`,
    };
  },
};
