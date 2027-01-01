import type { RefObject } from "react";

export function FeedFooter({
  hasMore,
  remaining,
  onLoadMore,
  sentinelRef,
}: {
  hasMore: boolean;
  remaining: number;
  onLoadMore: () => void;
  sentinelRef: RefObject<HTMLDivElement | null>;
}) {
  if (hasMore) {
    return (
      <div ref={sentinelRef} className="flex flex-col items-center gap-2 py-4">
        <button
          type="button"
          onClick={onLoadMore}
          className="rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-medium text-slate-600 hover:border-indigo-200 hover:text-indigo-700 transition cursor-pointer"
        >
          Load more ({remaining} remaining)
        </button>
      </div>
    );
  }

  return (
    <p className="py-4 text-center text-xs text-slate-400">
      You&apos;re all caught up
    </p>
  );
}
