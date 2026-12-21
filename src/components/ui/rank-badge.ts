export function getRankBadgeClass(rank: number): string {
  if (rank === 1) return 'border-amber-400/45 bg-amber-400/18 text-amber-300';
  if (rank === 2) return 'border-slate-300/35 bg-slate-300/12 text-slate-200';
  if (rank === 3) return 'border-orange-400/35 bg-orange-400/14 text-orange-300';
  return 'border-[var(--pv-border)] bg-[var(--pv-surface-2)] text-[var(--pv-muted)]';
}
