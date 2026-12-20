interface RateLimitOptions {
  maxRequests: number;
  windowMs: number;
  maxBuckets?: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

export class RateLimiter {
  private buckets = new Map<string, number[]>();
  private readonly maxBuckets: number;

  constructor(private readonly options: RateLimitOptions) {
    this.maxBuckets = options.maxBuckets ?? 2000;
  }

  check(key: string): RateLimitResult {
    const now = Date.now();
    const cutoff = now - this.options.windowMs;
    const prev = this.buckets.get(key) ?? [];
    const active = prev.filter((ts) => ts > cutoff);

    if (active.length >= this.options.maxRequests) {
      this.buckets.set(key, active);
      const oldest = active[0] ?? now;
      return {
        allowed: false,
        remaining: 0,
        retryAfterSec: Math.max(1, Math.ceil((oldest + this.options.windowMs - now) / 1000)),
      };
    }

    active.push(now);
    if (!this.buckets.has(key) && this.buckets.size >= this.maxBuckets) {
      const firstKey = this.buckets.keys().next().value;
      if (firstKey !== undefined) this.buckets.delete(firstKey);
    }
    this.buckets.set(key, active);
    return {
      allowed: true,
      remaining: Math.max(0, this.options.maxRequests - active.length),
      retryAfterSec: 0,
    };
  }
}

export const authLimiter = new RateLimiter({ maxRequests: 20, windowMs: 60_000 });
export const scoreLimiter = new RateLimiter({ maxRequests: 30, windowMs: 60_000 });
export const spriteLimiter = new RateLimiter({ maxRequests: 20, windowMs: 60_000 });
export const coachLimiter = new RateLimiter({ maxRequests: 25, windowMs: 60_000 });
export const accountLimiter = new RateLimiter({ maxRequests: 40, windowMs: 60_000 });

export function getClientIp(request: Request): string {
  const xff = request.headers.get('x-forwarded-for');
  if (xff) return xff.split(',')[0]?.trim() || 'unknown';
  return request.headers.get('x-real-ip') || 'local';
}
