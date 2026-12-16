import type {
  GameEngineAdapter,
  GameInitOptions,
  GameMode,
  GameStatus,
  HudSnapshot,
  InputSnapshot,
  SoundEvent,
} from '@/lib/pixel-engine/types';
import { createSeededRng, randInt, type SeededRng } from '@/lib/pixel-engine/seeded-rng';

interface Point {
  x: number;
  y: number;
}

export interface NeonSerpentState {
  cols: number;
  rows: number;
  mode: GameMode;
  status: GameStatus;
  segments: Point[];
  dir: Point;
  nextDir: Point;
  food: Point & { bonus: boolean };
  walls: Point[];
  portals: [Point, Point] | null;
  score: number;
  level: number;
  combo: number;
  comboTimer: number;
  moveTimer: number;
  eatenCount: number;
  rng: SeededRng;
}

const COLS = 24;
const ROWS = 18;
const CELL = 20;

function pointEquals(a: Point, b: Point) {
  return a.x === b.x && a.y === b.y;
}

function isOccupied(state: Pick<NeonSerpentState, 'segments' | 'walls' | 'portals'>, p: Point): boolean {
  if (state.segments.some((s) => pointEquals(s, p))) return true;
  if (state.walls.some((w) => pointEquals(w, p))) return true;
  if (state.portals && (pointEquals(state.portals[0], p) || pointEquals(state.portals[1], p))) return true;
  return false;
}

function spawnFood(
  state: Pick<NeonSerpentState, 'cols' | 'rows' | 'segments' | 'walls' | 'portals' | 'rng'>,
  bonus: boolean,
): Point & { bonus: boolean } {
  for (let tries = 0; tries < 200; tries++) {
    const x = randInt(state.rng, 1, state.cols - 1);
    const y = randInt(state.rng, 1, state.rows - 1);
    if (!isOccupied(state, { x, y })) {
      return { x, y, bonus };
    }
  }
  return { x: 2, y: 2, bonus };
}

function buildWallsForLevel(level: number, mode: GameMode): Point[] {
  if (mode === 'zen' || level < 3) return [];
  const walls: Point[] = [];
  for (let x = 7; x <= 16; x++) {
    if (x === 11 || x === 12) continue;
    walls.push({ x, y: 5 });
    walls.push({ x, y: 12 });
  }
  if (level >= 5) {
    for (let y = 7; y <= 10; y++) {
      walls.push({ x: 5, y });
      walls.push({ x: 18, y });
    }
  }
  return walls;
}

export const neonSerpentGame: GameEngineAdapter<NeonSerpentState> = {
  id: 'neon-serpent',
  logicalWidth: COLS * CELL,
  logicalHeight: ROWS * CELL,

  createInitialState(options: GameInitOptions): NeonSerpentState {
    const rng = createSeededRng(options.seed);
    const segments: Point[] = [
      { x: 10, y: 9 },
      { x: 9, y: 9 },
      { x: 8, y: 9 },
    ];
    const base: NeonSerpentState = {
      cols: COLS,
      rows: ROWS,
      mode: options.mode,
      status: 'playing',
      segments,
      dir: { x: 1, y: 0 },
      nextDir: { x: 1, y: 0 },
      food: { x: 15, y: 9, bonus: false },
      walls: [],
      portals: null,
      score: 0,
      level: 1,
      combo: 0,
      comboTimer: 0,
      moveTimer: 0,
      eatenCount: 0,
      rng,
    };
    base.food = spawnFood(base, false);
    return base;
  },

  step(state: NeonSerpentState, input: InputSnapshot, dtSec: number) {
    const events: SoundEvent[] = [];
    if (state.status !== 'playing') {
      return { state, events };
    }

    // Queue next direction without allowing instant 180-degree reversal
    let nextDir = state.nextDir;
    if (input.justPressed.up && state.dir.y !== 1) nextDir = { x: 0, y: -1 };
    else if (input.justPressed.down && state.dir.y !== -1) nextDir = { x: 0, y: 1 };
    else if (input.justPressed.left && state.dir.x !== 1) nextDir = { x: -1, y: 0 };
    else if (input.justPressed.right && state.dir.x !== -1) nextDir = { x: 1, y: 0 };

    const comboTimer = Math.max(0, state.comboTimer - dtSec);
    const combo = comboTimer <= 0 ? 0 : state.combo;

    const baseInterval =
      state.mode === 'hard'
        ? Math.max(0.055, 0.115 - (state.level - 1) * 0.008)
        : state.mode === 'zen'
          ? 0.135
          : Math.max(0.068, 0.138 - (state.level - 1) * 0.008);
    const dashMultiplier = input.held.actionA || input.held.actionB ? 0.58 : 1;
    const stepInterval = baseInterval * dashMultiplier;

    const moveTimer = state.moveTimer + dtSec;
    if (moveTimer < stepInterval) {
      return {
        state: { ...state, nextDir, comboTimer, combo, moveTimer },
        events,
      };
    }

    const dir = nextDir;
    const head = state.segments[0];
    let nx = head.x + dir.x;
    let ny = head.y + dir.y;

    if (state.mode === 'zen') {
      nx = (nx + state.cols) % state.cols;
      ny = (ny + state.rows) % state.rows;
    } else if (nx < 0 || nx >= state.cols || ny < 0 || ny >= state.rows) {
      events.push('gameover');
      return { state: { ...state, status: 'gameover', moveTimer: 0 }, events };
    }

    // Portal teleport
    if (state.portals) {
      if (nx === state.portals[0].x && ny === state.portals[0].y) {
        nx = state.portals[1].x + dir.x;
        ny = state.portals[1].y + dir.y;
        events.push('dash');
      } else if (nx === state.portals[1].x && ny === state.portals[1].y) {
        nx = state.portals[0].x + dir.x;
        ny = state.portals[0].y + dir.y;
        events.push('dash');
      }
      nx = (nx + state.cols) % state.cols;
      ny = (ny + state.rows) % state.rows;
    }

    const nextHead = { x: nx, y: ny };
    const hitWall = state.walls.some((w) => pointEquals(w, nextHead));
    const hitSelf = state.segments.slice(0, -1).some((s) => pointEquals(s, nextHead));
    if (hitWall || (hitSelf && state.mode !== 'zen')) {
      events.push('gameover');
      return { state: { ...state, status: 'gameover', moveTimer: 0 }, events };
    }

    const ateFood = pointEquals(nextHead, state.food);
    const newSegments = [nextHead, ...state.segments];
    if (!ateFood) {
      newSegments.pop();
    }

    let score = state.score;
    let level = state.level;
    let eatenCount = state.eatenCount;
    let newCombo = combo;
    let newComboTimer = comboTimer;
    let walls = state.walls;
    let portals = state.portals;
    let food = state.food;

    if (ateFood) {
      eatenCount += 1;
      newCombo = combo + 1;
      newComboTimer = 4.5;
      const modeMult = state.mode === 'hard' ? 1.5 : 1;
      const basePts = state.food.bonus ? 45 : 15;
      score += Math.round((basePts + newCombo * 5) * modeMult);
      events.push(state.food.bonus ? 'powerup' : 'coin');

      const nextLevel = 1 + Math.floor(eatenCount / 5);
      if (nextLevel > level) {
        level = nextLevel;
        events.push('levelup');
        walls = buildWallsForLevel(level, state.mode).filter(
          (w) => !newSegments.some((s) => pointEquals(s, w)),
        );
        if (level >= 2 && !portals) {
          portals = [
            { x: 3, y: 3 },
            { x: state.cols - 4, y: state.rows - 4 },
          ];
        }
      }
      food = spawnFood(
        { cols: state.cols, rows: state.rows, segments: newSegments, walls, portals, rng: state.rng },
        eatenCount % 4 === 0,
      );
    }

    return {
      state: {
        ...state,
        segments: newSegments,
        dir,
        nextDir,
        food,
        walls,
        portals,
        score,
        level,
        combo: newCombo,
        comboTimer: newComboTimer,
        moveTimer: 0,
        eatenCount,
      },
      events,
    };
  },

  render(ctx: CanvasRenderingContext2D, state: NeonSerpentState) {
    const w = state.cols * CELL;
    const h = state.rows * CELL;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#070913';
    ctx.fillRect(0, 0, w, h);

    // Subtle arcade grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= state.cols; x++) {
      ctx.beginPath();
      ctx.moveTo(x * CELL, 0);
      ctx.lineTo(x * CELL, h);
      ctx.stroke();
    }
    for (let y = 0; y <= state.rows; y++) {
      ctx.beginPath();
      ctx.moveTo(0, y * CELL);
      ctx.lineTo(w, y * CELL);
      ctx.stroke();
    }

    // Walls
    for (const wall of state.walls) {
      ctx.fillStyle = '#334155';
      ctx.fillRect(wall.x * CELL + 1, wall.y * CELL + 1, CELL - 2, CELL - 2);
      ctx.fillStyle = '#475569';
      ctx.fillRect(wall.x * CELL + 3, wall.y * CELL + 3, CELL - 6, 4);
    }

    // Portals
    if (state.portals) {
      for (const p of state.portals) {
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(p.x * CELL + 2, p.y * CELL + 2, CELL - 4, CELL - 4);
        ctx.fillStyle = '#070913';
        ctx.fillRect(p.x * CELL + 6, p.y * CELL + 6, CELL - 12, CELL - 12);
      }
    }

    // Food
    ctx.fillStyle = state.food.bonus ? '#F59E0B' : '#F43F5E';
    ctx.fillRect(state.food.x * CELL + 3, state.food.y * CELL + 3, CELL - 6, CELL - 6);
    ctx.fillStyle = '#FEF3C7';
    ctx.fillRect(state.food.x * CELL + 6, state.food.y * CELL + 5, 4, 4);

    // Serpent segments
    state.segments.forEach((seg, idx) => {
      ctx.fillStyle = idx === 0 ? '#34D399' : idx % 2 === 0 ? '#10B981' : '#059669';
      ctx.fillRect(seg.x * CELL + 1, seg.y * CELL + 1, CELL - 2, CELL - 2);
      if (idx === 0) {
        ctx.fillStyle = '#070913';
        ctx.fillRect(seg.x * CELL + 5, seg.y * CELL + 5, 3, 3);
        ctx.fillRect(seg.x * CELL + 12, seg.y * CELL + 5, 3, 3);
      }
    });
  },

  getHud(state: NeonSerpentState): HudSnapshot {
    return {
      score: state.score,
      level: state.level,
      lives: state.status === 'gameover' ? 0 : 1,
      combo: state.combo,
      status: state.status,
      extraLabel: `Dài ${state.segments.length}`,
    };
  },
};
