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

export type TetrominoKind = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L';

interface ActivePiece {
  kind: TetrominoKind;
  x: number;
  y: number;
  matrix: number[][];
}

export interface BlockForgeState {
  cols: number;
  rows: number;
  mode: GameMode;
  status: GameStatus;
  board: (string | null)[][];
  active: ActivePiece;
  queue: TetrominoKind[];
  heldKind: TetrominoKind | null;
  canHold: boolean;
  score: number;
  level: number;
  linesCleared: number;
  combo: number;
  fallTimer: number;
  moveRepeatTimer: number;
  rng: SeededRng;
}

const COLS = 10;
const ROWS = 20;
const CELL = 20;
const WIDTH = 340;
const HEIGHT = ROWS * CELL + 20;

const COLORS: Record<TetrominoKind, string> = {
  I: '#38BDF8',
  O: '#FACC15',
  T: '#A855F7',
  S: '#10B981',
  Z: '#EF4444',
  J: '#3B82F6',
  L: '#F59E0B',
};

const SHAPES: Record<TetrominoKind, number[][]> = {
  I: [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
  O: [
    [1, 1],
    [1, 1],
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
    [0, 0, 0],
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
    [0, 0, 0],
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
    [0, 0, 0],
  ],
};

function makeBag(rng: SeededRng): TetrominoKind[] {
  const bag: TetrominoKind[] = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag;
}

function createPiece(kind: TetrominoKind): ActivePiece {
  const matrix = SHAPES[kind].map((row) => [...row]);
  return {
    kind,
    x: Math.floor((COLS - matrix[0].length) / 2),
    y: 0,
    matrix,
  };
}

function rotateCW(matrix: number[][]): number[][] {
  const n = matrix.length;
  return Array.from({ length: n }, (_, r) =>
    Array.from({ length: n }, (_, c) => matrix[n - 1 - c][r]),
  );
}

function collides(board: (string | null)[][], piece: ActivePiece, ox = 0, oy = 0, mat = piece.matrix): boolean {
  for (let r = 0; r < mat.length; r++) {
    for (let c = 0; c < mat[r].length; c++) {
      if (!mat[r][c]) continue;
      const nx = piece.x + c + ox;
      const ny = piece.y + r + oy;
      if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
      if (ny >= 0 && board[ny][nx] !== null) return true;
    }
  }
  return false;
}

function lockAndAdvance(state: BlockForgeState, events: SoundEvent[]): BlockForgeState {
  const board = state.board.map((row) => [...row]);
  const color = COLORS[state.active.kind];
  for (let r = 0; r < state.active.matrix.length; r++) {
    for (let c = 0; c < state.active.matrix[r].length; c++) {
      if (!state.active.matrix[r][c]) continue;
      const ny = state.active.y + r;
      const nx = state.active.x + c;
      if (ny >= 0 && ny < ROWS && nx >= 0 && nx < COLS) {
        board[ny][nx] = color;
      }
    }
  }

  const remainingRows = board.filter((row) => row.some((cell) => cell === null));
  const cleared = ROWS - remainingRows.length;
  while (remainingRows.length < ROWS) {
    remainingRows.unshift(new Array<string | null>(COLS).fill(null));
  }

  let score = state.score;
  let linesCleared = state.linesCleared + cleared;
  let combo = cleared > 0 ? state.combo + 1 : 0;
  let level = 1 + Math.floor(linesCleared / 10);

  if (cleared > 0) {
    const table = [0, 100, 300, 500, 800];
    const modeMult = state.mode === 'hard' ? 1.5 : 1;
    score += Math.round((table[cleared] * level + combo * 50) * modeMult);
    events.push('lineclear');
    if (level > state.level) events.push('levelup');
  } else {
    events.push('blip');
  }

  const queue = [...state.queue];
  if (queue.length < 7) {
    queue.push(...makeBag(state.rng));
  }
  const nextKind = queue.shift() ?? 'T';
  const nextActive = createPiece(nextKind);
  let status: GameStatus = state.status;
  if (collides(remainingRows, nextActive)) {
    status = 'gameover';
    events.push('gameover');
  }

  return {
    ...state,
    board: remainingRows,
    active: nextActive,
    queue,
    canHold: true,
    score,
    level,
    linesCleared,
    combo,
    status,
    fallTimer: 0,
  };
}

export const blockForgeGame: GameEngineAdapter<BlockForgeState> = {
  id: 'block-forge',
  logicalWidth: WIDTH,
  logicalHeight: HEIGHT,

  createInitialState(options: GameInitOptions): BlockForgeState {
    const rng = createSeededRng(options.seed);
    const queue = [...makeBag(rng), ...makeBag(rng)];
    const first = queue.shift() ?? 'I';
    const board = Array.from({ length: ROWS }, () => new Array<string | null>(COLS).fill(null));
    return {
      cols: COLS,
      rows: ROWS,
      mode: options.mode,
      status: 'playing',
      board,
      active: createPiece(first),
      queue,
      heldKind: null,
      canHold: true,
      score: 0,
      level: 1,
      linesCleared: 0,
      combo: 0,
      fallTimer: 0,
      moveRepeatTimer: 0,
      rng,
    };
  },

  step(state: BlockForgeState, input: InputSnapshot, dtSec: number) {
    const events: SoundEvent[] = [];
    if (state.status !== 'playing') return { state, events };

    let nextState = { ...state, active: { ...state.active } };

    // Hold piece (actionB)
    if (input.justPressed.actionB && nextState.canHold) {
      const currentKind = nextState.active.kind;
      const queue = [...nextState.queue];
      if (queue.length < 7) queue.push(...makeBag(nextState.rng));
      const swapKind = nextState.heldKind ?? queue.shift() ?? 'O';
      nextState = {
        ...nextState,
        active: createPiece(swapKind),
        heldKind: currentKind,
        queue,
        canHold: false,
        fallTimer: 0,
      };
      events.push('dash');
      return { state: nextState, events };
    }

    // Horizontal movement
    let moveRepeatTimer = Math.max(0, nextState.moveRepeatTimer - dtSec);
    if (input.justPressed.left || (input.held.left && moveRepeatTimer <= 0)) {
      if (!collides(nextState.board, nextState.active, -1, 0)) {
        nextState.active.x -= 1;
        moveRepeatTimer = input.justPressed.left ? 0.14 : 0.06;
      }
    } else if (input.justPressed.right || (input.held.right && moveRepeatTimer <= 0)) {
      if (!collides(nextState.board, nextState.active, 1, 0)) {
        nextState.active.x += 1;
        moveRepeatTimer = input.justPressed.right ? 0.14 : 0.06;
      }
    }
    nextState.moveRepeatTimer = moveRepeatTimer;

    // Rotate CW (up) with basic wall kicks
    if (input.justPressed.up) {
      const rotated = rotateCW(nextState.active.matrix);
      for (const kick of [0, -1, 1, -2, 2]) {
        if (!collides(nextState.board, nextState.active, kick, 0, rotated)) {
          nextState.active = { ...nextState.active, x: nextState.active.x + kick, matrix: rotated };
          events.push('blip');
          break;
        }
      }
    }

    // Hard drop (actionA)
    if (input.justPressed.actionA) {
      let dropped = 0;
      while (!collides(nextState.board, nextState.active, 0, 1)) {
        nextState.active.y += 1;
        dropped += 1;
      }
      nextState.score += dropped * 2;
      nextState = lockAndAdvance(nextState, events);
      return { state: nextState, events };
    }

    // Gravity / soft drop
    const baseFall =
      nextState.mode === 'hard'
        ? Math.max(0.08, 0.42 - (nextState.level - 1) * 0.04)
        : nextState.mode === 'zen'
          ? 0.65
          : Math.max(0.1, 0.6 - (nextState.level - 1) * 0.045);
    const interval = input.held.down ? Math.min(0.055, baseFall) : baseFall;
    const fallTimer = nextState.fallTimer + dtSec;

    if (fallTimer >= interval) {
      if (!collides(nextState.board, nextState.active, 0, 1)) {
        nextState.active.y += 1;
        if (input.held.down) nextState.score += 1;
        nextState.fallTimer = 0;
      } else {
        nextState = lockAndAdvance(nextState, events);
      }
    } else {
      nextState.fallTimer = fallTimer;
    }

    return { state: nextState, events };
  },

  render(ctx: CanvasRenderingContext2D, state: BlockForgeState) {
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#070913';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const ox = 16;
    const oy = 10;

    // Board frame
    ctx.fillStyle = '#0D1224';
    ctx.fillRect(ox, oy, COLS * CELL, ROWS * CELL);
    ctx.strokeStyle = '#232946';
    ctx.lineWidth = 2;
    ctx.strokeRect(ox - 1, oy - 1, COLS * CELL + 2, ROWS * CELL + 2);

    // Locked blocks
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const col = state.board[r][c];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(ox + c * CELL + 1, oy + r * CELL + 1, CELL - 2, CELL - 2);
      }
    }

    // Ghost piece
    let ghostY = state.active.y;
    while (!collides(state.board, state.active, 0, ghostY - state.active.y + 1)) {
      ghostY += 1;
    }
    ctx.fillStyle = 'rgba(248, 250, 252, 0.16)';
    for (let r = 0; r < state.active.matrix.length; r++) {
      for (let c = 0; c < state.active.matrix[r].length; c++) {
        if (!state.active.matrix[r][c]) continue;
        ctx.fillRect(ox + (state.active.x + c) * CELL + 2, oy + (ghostY + r) * CELL + 2, CELL - 4, CELL - 4);
      }
    }

    // Active piece
    ctx.fillStyle = COLORS[state.active.kind];
    for (let r = 0; r < state.active.matrix.length; r++) {
      for (let c = 0; c < state.active.matrix[r].length; c++) {
        if (!state.active.matrix[r][c]) continue;
        ctx.fillRect(
          ox + (state.active.x + c) * CELL + 1,
          oy + (state.active.y + r) * CELL + 1,
          CELL - 2,
          CELL - 2,
        );
      }
    }

    // Sidebar: HOLD & NEXT 3
    const sideX = ox + COLS * CELL + 18;
    ctx.fillStyle = '#94A3B8';
    ctx.font = 'bold 11px monospace';
    ctx.fillText('GIỮ (SHIFT)', sideX, oy + 14);
    ctx.fillStyle = '#101322';
    ctx.fillRect(sideX, oy + 22, 86, 62);
    if (state.heldKind) {
      drawMiniPiece(ctx, state.heldKind, sideX + 16, oy + 34);
    }

    ctx.fillStyle = '#94A3B8';
    ctx.fillText('TIẾP THEO', sideX, oy + 112);
    ctx.fillStyle = '#101322';
    ctx.fillRect(sideX, oy + 120, 86, 186);
    state.queue.slice(0, 3).forEach((k, idx) => {
      drawMiniPiece(ctx, k, sideX + 16, oy + 132 + idx * 58);
    });
  },

  getHud(state: BlockForgeState): HudSnapshot {
    return {
      score: state.score,
      level: state.level,
      lives: state.status === 'gameover' ? 0 : 1,
      combo: state.combo,
      status: state.status,
      extraLabel: `${state.linesCleared} dòng`,
    };
  },
};

function drawMiniPiece(ctx: CanvasRenderingContext2D, kind: TetrominoKind, x: number, y: number) {
  const mat = SHAPES[kind];
  ctx.fillStyle = COLORS[kind];
  const cell = 13;
  for (let r = 0; r < mat.length; r++) {
    for (let c = 0; c < mat[r].length; c++) {
      if (!mat[r][c]) continue;
      ctx.fillRect(x + c * cell, y + r * cell, cell - 2, cell - 2);
    }
  }
}
