export default function Loading() {
  return (
    <div className="space-y-6 py-4" aria-busy="true" aria-label="Đang tải nội dung">
      <div className="pv-surface h-44 animate-pulse rounded-2xl" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div key={idx} className="pv-surface h-72 animate-pulse rounded-xl" />
        ))}
      </div>
    </div>
  );
}
