"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export function useInfiniteScroll(
  totalCount: number,
  pageSize = 10,
  disabled = false
) {
  const [visibleCount, setVisibleCount] = useState(pageSize);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const hasMore = visibleCount < totalCount;

  const loadMore = useCallback(() => {
    setVisibleCount((prev) => prev + pageSize);
  }, [pageSize]);

  useEffect(() => {
    if (!hasMore || disabled) return;
    const el = sentinelRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((prev) => prev + pageSize);
        }
      },
      { rootMargin: "240px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, disabled, pageSize]);

  return { visibleCount, hasMore, loadMore, sentinelRef };
}
