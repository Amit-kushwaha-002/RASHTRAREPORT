export function ArticleCardSkeleton() {
  return (
    <div className="border border-[var(--rr-border)] bg-[var(--rr-surface)] p-4 animate-pulse">
      <div className="aspect-[16/10] w-full bg-[var(--rr-surface-muted)] mb-3" />
      <div className="h-3 w-20 bg-[var(--rr-surface-muted)] mb-2" />
      <div className="h-5 w-full bg-[var(--rr-surface-muted)] mb-2" />
      <div className="h-5 w-3/4 bg-[var(--rr-surface-muted)] mb-3" />
      <div className="h-3 w-1/2 bg-[var(--rr-surface-muted)]" />
    </div>
  );
}

export function HomeSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8 animate-pulse">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 h-[420px] bg-[var(--rr-surface-muted)]" />
        <div className="lg:col-span-4 space-y-4">
          <div className="h-32 bg-[var(--rr-surface-muted)]" />
          <div className="h-32 bg-[var(--rr-surface-muted)]" />
          <div className="h-32 bg-[var(--rr-surface-muted)]" />
        </div>
      </div>
    </div>
  );
}
