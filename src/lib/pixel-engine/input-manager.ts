import type { InputSnapshot, RawButtons } from './types';

export type { InputSnapshot, RawButtons };

export function createEmptyInput(): RawButtons {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    actionA: false,
    actionB: false,
  };
}

export function computeInputSnapshot(previous: RawButtons, current: RawButtons): InputSnapshot {
  return {
    held: { ...current },
    justPressed: {
      up: current.up && !previous.up,
      down: current.down && !previous.down,
      left: current.left && !previous.left,
      right: current.right && !previous.right,
      actionA: current.actionA && !previous.actionA,
      actionB: current.actionB && !previous.actionB,
    },
  };
}

export function mapKeyToButton(key: string): keyof RawButtons | null {
  switch (key) {
    case 'ArrowUp':
    case 'w':
    case 'W':
      return 'up';
    case 'ArrowDown':
    case 's':
    case 'S':
      return 'down';
    case 'ArrowLeft':
    case 'a':
    case 'A':
      return 'left';
    case 'ArrowRight':
    case 'd':
    case 'D':
      return 'right';
    case ' ':
    case 'Spacebar':
    case 'z':
    case 'Z':
    case 'Enter':
      return 'actionA';
    case 'Shift':
    case 'x':
    case 'X':
    case 'c':
    case 'C':
      return 'actionB';
    default:
      return null;
  }
}

export function pollWebGamepad(): RawButtons {
  const buttons = createEmptyInput();
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
    return buttons;
  }
  const pads = navigator.getGamepads();
  for (const pad of pads) {
    if (!pad || !pad.connected) continue;
    const axX = pad.axes[0] ?? 0;
    const axY = pad.axes[1] ?? 0;
    if (axY < -0.45 || pad.buttons[12]?.pressed) buttons.up = true;
    if (axY > 0.45 || pad.buttons[13]?.pressed) buttons.down = true;
    if (axX < -0.45 || pad.buttons[14]?.pressed) buttons.left = true;
    if (axX > 0.45 || pad.buttons[15]?.pressed) buttons.right = true;
    if (pad.buttons[0]?.pressed) buttons.actionA = true;
    if (pad.buttons[1]?.pressed || pad.buttons[2]?.pressed) buttons.actionB = true;
  }
  return buttons;
}

export function mergeRawButtons(...sources: RawButtons[]): RawButtons {
  const merged = createEmptyInput();
  for (const src of sources) {
    merged.up ||= src.up;
    merged.down ||= src.down;
    merged.left ||= src.left;
    merged.right ||= src.right;
    merged.actionA ||= src.actionA;
    merged.actionB ||= src.actionB;
  }
  return merged;
}
