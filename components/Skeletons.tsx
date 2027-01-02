export function PostCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="animate-pulse rounded-2xl border border-slate-200/80 bg-white p-5 space-y-3"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-7 w-7 shrink-0 rounded-full bg-slate-200/80" />
          <div className="h-3 w-28 rounded-full bg-slate-200/80" />
          <div className="h-2.5 w-14 rounded-full bg-slate-100" />
        </div>
        <div className="h-5 w-16 shrink-0 rounded-full bg-slate-100" />
      </div>
      <div className="space-y-2">
        <div className="h-4 w-3/4 rounded-full bg-slate-200/90" />
        <div className="h-3 w-full rounded-full bg-slate-100" />
        <div className="h-3 w-5/6 rounded-full bg-slate-100" />
      </div>
      <div className="flex items-center justify-between pt-1">
        <div className="flex gap-1.5">
          <div className="h-5 w-16 rounded-full bg-slate-100" />
          <div className="h-5 w-20 rounded-full bg-slate-100" />
        </div>
        <div className="h-3 w-24 rounded-full bg-slate-100" />
      </div>
    </div>
  );
}

export function FeedSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading posts">
      {Array.from({ length: count }).map((_, i) => (
        <PostCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function TopicCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="animate-pulse rounded-2xl border border-slate-200/80 bg-white p-4 space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="h-4 w-28 rounded-full bg-slate-200/80" />
        <div className="h-5 w-12 rounded-full bg-slate-100" />
      </div>
      <div className="space-y-1.5">
        <div className="h-3 w-full rounded-full bg-slate-100" />
        <div className="h-3 w-2/3 rounded-full bg-slate-100" />
      </div>
      <div className="flex items-center justify-between pt-1">
        <div className="h-3 w-16 rounded-full bg-slate-100" />
        <div className="h-6 w-16 rounded-full bg-slate-100" />
      </div>
    </div>
  );
}

export function ProfileSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading profile">
      <div className="animate-pulse rounded-2xl border border-slate-200/80 bg-white p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 sm:h-20 sm:w-20 shrink-0 rounded-full bg-slate-200/80" />
            <div className="space-y-2">
              <div className="h-6 w-36 rounded-full bg-slate-200/90" />
              <div className="h-3.5 w-24 rounded-full bg-slate-100" />
              <div className="h-3 w-28 rounded-full bg-slate-100" />
            </div>
          </div>
          <div className="h-8 w-28 rounded-full bg-slate-100" />
        </div>
        <div className="space-y-4 border-t border-slate-100 pt-5">
          <div className="space-y-2">
            <div className="h-3.5 w-14 rounded-full bg-slate-200/80" />
            <div className="h-3.5 w-2/3 rounded-full bg-slate-100" />
          </div>
          <div className="space-y-2">
            <div className="h-3.5 w-14 rounded-full bg-slate-200/80" />
            <div className="flex gap-2">
              <div className="h-6 w-20 rounded-full bg-slate-100" />
              <div className="h-6 w-24 rounded-full bg-slate-100" />
              <div className="h-6 w-16 rounded-full bg-slate-100" />
            </div>
          </div>
        </div>
      </div>

      <div className="animate-pulse rounded-2xl border border-slate-200/80 bg-white p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="h-5 w-20 rounded-full bg-slate-200/80" />
          <div className="h-7 w-48 rounded-full bg-slate-100" />
        </div>
        <div className="space-y-2 rounded-xl border border-slate-100 p-4">
          <div className="h-4 w-2/3 rounded-full bg-slate-200/80" />
          <div className="h-3 w-full rounded-full bg-slate-100" />
        </div>
      </div>
    </div>
  );
}

export function ReplySkeleton() {
  return (
    <div
      aria-hidden="true"
      className="animate-pulse rounded-2xl border border-slate-200/80 bg-white p-5 space-y-3"
    >
      <div className="flex items-center gap-2.5">
        <div className="h-6 w-6 rounded-full bg-slate-200/80" />
        <div className="h-3 w-24 rounded-full bg-slate-200/80" />
        <div className="h-2.5 w-12 rounded-full bg-slate-100" />
      </div>
      <div className="space-y-2">
        <div className="h-3.5 w-full rounded-full bg-slate-100" />
        <div className="h-3.5 w-4/5 rounded-full bg-slate-100" />
      </div>
    </div>
  );
}
