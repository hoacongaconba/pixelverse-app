'use client';

interface ScoreSparklineSvgProps {
  values: number[];
  label?: string;
}

export function ScoreSparklineSvg({ values, label = 'Biểu đồ tiến trình điểm gần đây' }: ScoreSparklineSvgProps) {
  if (values.length < 2) {
    return (
      <div className="pv-surface-2 flex h-28 items-center justify-center rounded-lg px-4 text-xs text-[var(--pv-muted)]">
        Chơi ít nhất 2 ván để hiển thị biểu đồ tiến trình điểm số.
      </div>
    );
  }

  const ordered = [...values].reverse();
  const width = 360;
  const height = 104;
  const padX = 14;
  const padY = 14;
  const maxVal = Math.max(...ordered, 1);
  const minVal = Math.min(...ordered, 0);
  const range = Math.max(1, maxVal - minVal);

  const points = ordered.map((val, idx) => {
    const x = padX + (idx / (ordered.length - 1)) * (width - padX * 2);
    const y = height - padY - ((val - minVal) / range) * (height - padY * 2);
    return { x, y, val };
  });

  const polyline = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  return (
    <div className="pv-surface-2 rounded-lg p-3">
      <div className="mb-1.5 flex items-center justify-between text-xs text-[var(--pv-muted)]">
        <span>{label}</span>
        <span className="pv-tabular font-semibold text-[var(--pv-accent-text)]">
          Đỉnh {maxVal.toLocaleString('vi-VN')}
        </span>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-24 w-full"
        role="img"
        aria-label={label}
      >
        <line x1={padX} y1={height - padY} x2={width - padX} y2={height - padY} stroke="var(--pv-border)" strokeWidth="1" />
        <polyline
          fill="none"
          stroke="var(--pv-accent)"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={polyline}
        />
        {points.map((p, idx) => (
          <circle key={idx} cx={p.x} cy={p.y} r="3.2" fill="var(--pv-mint)" />
        ))}
      </svg>
    </div>
  );
}
