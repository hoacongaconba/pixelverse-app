export class FixedTimestepStepper {
  private accumulator = 0;

  constructor(
    public readonly stepSec: number = 1 / 60,
    public readonly maxFrameDeltaSec: number = 0.05,
  ) {}

  advance(rawDeltaSec: number, onTick: (dtSec: number) => void): number {
    const safeDelta = Number.isFinite(rawDeltaSec) && rawDeltaSec > 0
      ? Math.min(rawDeltaSec, this.maxFrameDeltaSec)
      : 0;
    this.accumulator += safeDelta;
    let ticks = 0;
    const maxTicksPerFrame = Math.max(1, Math.ceil(this.maxFrameDeltaSec / this.stepSec) + 1);
    while (this.accumulator >= this.stepSec - 1e-9 && ticks < maxTicksPerFrame) {
      onTick(this.stepSec);
      this.accumulator -= this.stepSec;
      ticks += 1;
    }
    return ticks;
  }

  reset() {
    this.accumulator = 0;
  }
}

export interface AnimationLoopHandle {
  start: () => void;
  stop: () => void;
  isRunning: () => boolean;
}

export function createManagedGameLoop(
  onTick: (dtSec: number) => void,
  onRender: (fps: number) => void,
  onAutoPause?: () => void,
): AnimationLoopHandle {
  const stepper = new FixedTimestepStepper(1 / 60, 0.05);
  let rafId: number | null = null;
  let lastTimestamp = 0;
  let running = false;
  let frameCount = 0;
  let fpsTimer = 0;
  let currentFps = 60;

  const handleVisibility = () => {
    if (typeof document !== 'undefined' && document.hidden && running) {
      stepper.reset();
      lastTimestamp = 0;
      onAutoPause?.();
    }
  };

  const loop = (timestamp: number) => {
    if (!running) return;
    if (lastTimestamp === 0) {
      lastTimestamp = timestamp;
    }
    const deltaSec = (timestamp - lastTimestamp) / 1000;
    lastTimestamp = timestamp;

    frameCount += 1;
    fpsTimer += Math.min(Math.max(deltaSec, 0), 0.25);
    if (fpsTimer >= 0.5) {
      currentFps = Math.round(frameCount / fpsTimer);
      frameCount = 0;
      fpsTimer = 0;
    }

    stepper.advance(deltaSec, onTick);
    onRender(currentFps);
    rafId = requestAnimationFrame(loop);
  };

  return {
    start() {
      if (running || typeof requestAnimationFrame === 'undefined') return;
      running = true;
      lastTimestamp = 0;
      stepper.reset();
      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', handleVisibility);
      }
      rafId = requestAnimationFrame(loop);
    },
    stop() {
      running = false;
      if (rafId !== null && typeof cancelAnimationFrame !== 'undefined') {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibility);
      }
      stepper.reset();
      lastTimestamp = 0;
    },
    isRunning() {
      return running;
    },
  };
}
